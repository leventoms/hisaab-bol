export class Speech {
  constructor({result,interim,error,silence,mode,level,voiceMissing,voiceLanguage}) {
    Object.assign(this,{result,interim,error,silence,mode,level,voiceMissing,voiceLanguage});
    globalThis.speechSynthesis?.getVoices();
    this.locale='hi-IN';
    this.Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
    this.supported=Boolean(this.Recognition);this.token=0;this.active=null;this.speaking=false;this.listenTimer=null;this.audio=null;
  }
  stopListening(){clearTimeout(this.listenTimer);const rec=this.active;this.active=null;if(rec){rec.onend=null;rec.onerror=null;rec.onresult=null;try{rec.abort();}catch{}}this.stopMeter();this.mode('idle');}
  cancel(){this.token++;this.stopListening();this.speaking=false;this.speechResolve?.(false);this.speechResolve=null;globalThis.speechSynthesis?.cancel();this.mode('idle');}
  async say(text,englishText,hinglishText){
    this.cancel();
    const synth=globalThis.speechSynthesis;
    if(!synth||!globalThis.SpeechSynthesisUtterance){this.voiceMissing();return false;}
    const voices=synth.getVoices();
    const hindi=voices.find(v=>/^hi(?:[-_]|$)/i.test(v.lang));
    const english=voices.find(v=>/^en[-_]IN$/i.test(v.lang))||voices.find(v=>/^en(?:[-_]|$)/i.test(v.lang));
    const mixed=this.locale==='en-IN'&&Boolean(hinglishText);
    const voice=mixed?(english||hindi):(hindi||(englishText&&english));
    // An empty list is common on the first tap. Let the browser try hi-IN.
    if(voices.length&&!voice){this.voiceMissing();return false;}
    const useEnglish=voice?voice===english:mixed;
    const utterance=new SpeechSynthesisUtterance(useEnglish?(mixed?hinglishText:englishText):text);
    utterance.lang=voice?.lang??this.locale;
    if(voice)utterance.voice=voice;
    utterance.rate=.85;
    this.voiceLanguage?.(useEnglish?'en':'hi');
    this.speaking=true;
    this.mode('speaking');
    return new Promise(resolve=>{
      const finish=success=>{
        if(this.speechResolve!==finish)return;
        clearTimeout(timer);
        utterance.onend=null;
        utterance.onerror=null;
        this.speechResolve=null;
        this.speaking=false;
        this.mode('idle');
        resolve(success);
      };
      const failed=()=>{
        if(this.speechResolve!==finish)return;
        this.voiceMissing();
        finish(false);
        synth.cancel();
      };
      const timer=setTimeout(failed,Math.max(7000,utterance.text.length*170));
      this.speechResolve=finish;
      utterance.onend=()=>finish(true);
      utterance.onerror=failed;
      this.utterance=utterance;
      try{synth.speak(utterance);}catch{failed();}
    });
  }
  listen(){
    this.stopListening();if(!this.supported){this.error('unsupported');return;}if(this.speaking)return;
    const rec=new this.Recognition();rec.lang=this.locale;rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;this.active=rec;
    let finished=false,heard=false;
    const end=()=>{finished=true;this.stopListening();};
    const timeout=()=>{if(this.active!==rec)return;end();this.silence();};
    const arm=()=>{clearTimeout(this.listenTimer);this.listenTimer=setTimeout(timeout,8000);};
    rec.onstart=()=>{if(this.active!==rec)return;this.mode('listening');arm();this.startMeter(rec);};
    rec.onresult=event=>{if(this.active!==rec)return;heard=true;arm();let final='',interim='',confidence=0;for(let i=event.resultIndex;i<event.results.length;i++){const item=event.results[i];if(item.isFinal){final+=item[0].transcript;confidence=item[0].confidence;}else interim+=item[0].transcript;}this.interim(final||interim);if(final){const quiet=this.audio?.samples>20&&this.audio?.peak<.003;end();if(quiet||confidence>0&&confidence<.6)this.error('unclear');else this.result(final);}};
    rec.onerror=event=>{if(finished||this.active!==rec)return;const kind=event.error;end();if(kind==='aborted')return;if(kind==='no-speech')this.silence();else this.error(kind);};
    rec.onend=()=>{if(finished||this.active!==rec)return;end();if(!heard)this.silence();else this.error('unclear');};
    try{rec.start();arm();}catch{end();this.error('unsupported');}
  }
  async startMeter(rec){
    try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(this.active!==rec){stream.getTracks().forEach(t=>t.stop());return;}const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio){stream.getTracks().forEach(t=>t.stop());return;}const ctx=new Audio(),analyser=ctx.createAnalyser();analyser.fftSize=256;ctx.createMediaStreamSource(stream).connect(analyser);const audio={ctx,stream,analyser,samples:0,peak:0,frame:0};this.audio=audio;const data=new Uint8Array(analyser.fftSize);const draw=()=>{if(this.audio!==audio)return;analyser.getByteTimeDomainData(data);const rms=Math.sqrt(data.reduce((sum,v)=>sum+((v-128)/128)**2,0)/data.length);if(ctx.state==='running'){audio.samples++;audio.peak=Math.max(audio.peak,rms);}this.level(Math.min(1,rms*8));audio.frame=requestAnimationFrame(draw);};draw();}catch{/* A failed meter must never prevent recognition. */}
  }
  stopMeter(){const audio=this.audio;this.audio=null;if(audio){cancelAnimationFrame(audio.frame);audio.stream.getTracks().forEach(t=>t.stop());audio.ctx.close().catch(()=>{});}this.level(0);}
}
