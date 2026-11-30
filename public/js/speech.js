export class Speech {
  constructor({result,interim,error,silence,mode,level,voiceMissing}) {
    Object.assign(this,{result,interim,error,silence,mode,level,voiceMissing});
    this.Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
    this.supported=Boolean(this.Recognition);this.token=0;this.active=null;this.speaking=false;this.listenTimer=null;this.audio=null;
  }
  stopListening(){clearTimeout(this.listenTimer);const rec=this.active;this.active=null;if(rec){rec.onend=null;rec.onerror=null;rec.onresult=null;try{rec.abort();}catch{}}this.stopMeter();this.mode('idle');}
  cancel(){this.token++;this.stopListening();this.speaking=false;this.speechResolve?.(false);this.speechResolve=null;globalThis.speechSynthesis?.cancel();this.mode('idle');}
  async say(text){
    this.cancel();const token=this.token;
    if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance){this.voiceMissing();return false;}
    const utterance=new SpeechSynthesisUtterance(text);utterance.lang='hi-IN';utterance.rate=.85;
    const voices=speechSynthesis.getVoices(),hindi=voices.find(v=>v.lang.toLowerCase().startsWith('hi'));
    if(hindi)utterance.voice=hindi;else {if(voices[0])utterance.voice=voices[0];this.voiceMissing();}
    this.speaking=true;this.mode('speaking');
    return new Promise(resolve=>{this.speechResolve=resolve;const finish=success=>{if(token!==this.token)return;this.speaking=false;this.speechResolve=null;this.mode('idle');resolve(success);};utterance.onend=()=>finish(true);utterance.onerror=()=>finish(false);this.utterance=utterance;speechSynthesis.speak(utterance);});
  }
  listen(){
    this.stopListening();if(!this.supported){this.error('unsupported');return;}if(this.speaking)return;
    const rec=new this.Recognition();rec.lang='hi-IN';rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;this.active=rec;
    let finished=false,heard=false;
    const end=()=>{finished=true;this.stopListening();};
    const timeout=()=>{if(this.active!==rec)return;end();this.silence();};
    const arm=()=>{clearTimeout(this.listenTimer);this.listenTimer=setTimeout(timeout,8000);};
    rec.onstart=()=>{if(this.active!==rec)return;this.mode('listening');arm();this.startMeter(rec);};
    rec.onresult=event=>{if(this.active!==rec)return;heard=true;arm();let final='',interim='',confidence=0;for(let i=event.resultIndex;i<event.results.length;i++){const item=event.results[i];if(item.isFinal){final+=item[0].transcript;confidence=item[0].confidence;}else interim+=item[0].transcript;}this.interim(final||interim);if(final){const quiet=this.audio?.samples>20&&this.audio?.peak<.003;end();if(quiet||confidence>0&&confidence<.6)this.error('unclear');else this.result(final);}};
    rec.onerror=event=>{if(finished||this.active!==rec)return;const kind=event.error;end();if(kind==='aborted')return;this.error(kind==='no-speech'?'unclear':kind);};
    rec.onend=()=>{if(finished||this.active!==rec)return;end();if(!heard)this.silence();else this.error('unclear');};
    try{rec.start();arm();}catch{end();this.error('unsupported');}
  }
  async startMeter(rec){
    try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(this.active!==rec){stream.getTracks().forEach(t=>t.stop());return;}const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio){stream.getTracks().forEach(t=>t.stop());return;}const ctx=new Audio(),analyser=ctx.createAnalyser();analyser.fftSize=256;ctx.createMediaStreamSource(stream).connect(analyser);const audio={ctx,stream,analyser,samples:0,peak:0,frame:0};this.audio=audio;const data=new Uint8Array(analyser.fftSize);const draw=()=>{if(this.audio!==audio)return;analyser.getByteTimeDomainData(data);const rms=Math.sqrt(data.reduce((sum,v)=>sum+((v-128)/128)**2,0)/data.length);audio.samples++;audio.peak=Math.max(audio.peak,rms);this.level(Math.min(1,rms*8));audio.frame=requestAnimationFrame(draw);};draw();}catch{/* A failed meter must never prevent recognition. */}
  }
  stopMeter(){const audio=this.audio;this.audio=null;if(audio){cancelAnimationFrame(audio.frame);audio.stream.getTracks().forEach(t=>t.stop());audio.ctx.close().catch(()=>{});}this.level(0);}
}
