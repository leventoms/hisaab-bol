import {latinSpeechText} from './names.js';
import {replyVoices, spokenNumbers} from './voice-text.js';

export class Speech {
  constructor(callbacks) {
    Object.assign(this, callbacks);
    globalThis.speechSynthesis?.getVoices();
    this.replyLanguage = 'hi';
    this.Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
    this.supported = Boolean(this.Recognition);
    this.lastOutputEnd = null;
  }

  stopListening() {
    clearTimeout(this.listenTimer);
    const rec = this.active;
    this.active = null;
    if (rec) {
      rec.onstart = rec.onend = rec.onerror = rec.onresult = rec.onspeechstart = rec.onspeechend = null;
      try { rec.abort(); } catch {}
    }
    this.stopMeter();
  }

  cancel() {
    this.stopListening();
    this.finishSpeech?.(false);
    globalThis.speechSynthesis?.cancel();
    this.mode('idle');
  }

  async say(text, englishText, hinglishText) {
    this.cancel();
    const synth = globalThis.speechSynthesis;
    if (!synth || !globalThis.SpeechSynthesisUtterance) {
      this.trace?.({playback:'Speech synthesis unavailable'});
      this.voiceMissing();
      return false;
    }
    const installed = synth.getVoices();
    const voices = replyVoices(installed);
    const target = this.replyLanguage === 'hi' ? 'hi' : 'en';
    const matching = voices.filter(v => v.lang.toLowerCase().startsWith(target));
    if (!this.speaker && !this.defaultVoiceLang && voices.length) {
      this.speaker = voices.find(v => v.voiceURI === this.voiceURI) || matching[0] || voices[0];
    }
    const voice = this.speaker;
    if (installed.length && !voice && !this.defaultVoiceLang) {
      this.trace?.({playback:'No Hindi or English voice available'});
      this.voiceMissing();
      return false;
    }
    if (!voice) this.defaultVoiceLang ??= target === 'hi' ? 'hi-IN' : 'en-IN';
    const lang = voice?.lang || this.defaultVoiceLang;
    const englishVoice = /^en/i.test(lang);
    const reply = this.replyLanguage === 'en' ? englishText :
      this.replyLanguage === 'hi-Latn' ? hinglishText : text;
    const numbered = spokenNumbers(reply || text, this.replyLanguage);
    const line = englishVoice ? latinSpeechText(numbered) : numbered;
    const parts = line.split(/(?<=[।!?;])\s*|(?<=\.)\s+(?!\d)/u).map(s => s.trim()).filter(Boolean);
    if (!parts.length) return false;
    this.voiceLanguage?.(englishVoice ? 'en' : 'hi');
    this.trace?.({voice:voice?.name || 'Browser default (name unavailable)', voiceLanguage:lang, playback:'Queued'});
    this.speaking = true;
    this.mode('speaking');
    return new Promise(resolve => {
      let index = 0, timer, utterance;
      const finish = success => {
        if (this.finishSpeech !== finish) return;
        clearTimeout(timer);
        if (utterance) utterance.onstart = utterance.onend = utterance.onerror = null;
        this.finishSpeech = null;
        this.utterance = null;
        this.speaking = false;
        this.lastOutputEnd = performance.now();
        this.mode('idle');
        resolve(success);
      };
      this.finishSpeech = finish;
      const next = () => {
        utterance = new SpeechSynthesisUtterance(parts[index++]);
        this.utterance = utterance;
        utterance.lang = lang;
        if (voice) utterance.voice = voice;
        utterance.rate = 0.87;
        const current = utterance;
        const active = () => this.finishSpeech === finish && this.utterance === current;
        const fail = reason => {
          if (!active()) return;
          this.trace?.({playback:reason});
          this.voiceMissing();
          finish(false);
          synth.cancel();
        };
        timer = setTimeout(() => fail('Playback timed out'), Math.max(8000, current.text.length * 190));
        current.onstart = () => { if (active()) this.trace?.({playback:'Speaking'}); };
        current.onerror = event => fail(event?.error || 'Playback failed');
        current.onend = () => {
          if (!active()) return;
          clearTimeout(timer);
          if (index < parts.length) next();
          else { this.trace?.({playback:'Ended'}); finish(true); }
        };
        try { synth.speak(current); } catch { fail('Playback failed'); }
      };
      next();
    });
  }

  listen(minDelay = 0) {
    if (this.speaking) return;
    this.stopListening();
    this.beginTrace?.();
    if (!this.supported) { this.error('unsupported'); return; }
    const remaining = this.lastOutputEnd === null ? 0 : 450 - (performance.now() - this.lastOutputEnd);
    const delay = Math.max(minDelay, remaining);
    if (delay > 0) this.listenTimer = setTimeout(() => this.startRecognition(), delay);
    else this.startRecognition();
  }

  startRecognition() {
    const rec = new this.Recognition();
    this.active = rec;
    rec.lang = this.replyLanguage === 'en' ? 'en-IN' : 'hi-IN';
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 3;
    let segments = [], carried = [], stopping = false, resumed = false, lastResultAt = null;
    const arm = (fn, delay) => {
      clearTimeout(this.listenTimer);
      this.listenTimer = setTimeout(() => { if (this.active === rec) fn(); }, delay);
    };
    const release = () => { this.stopListening(); this.mode('idle'); };
    const finish = () => {
      if (this.active !== rec) return;
      release();
      if (!segments.length) { this.trace?.({recognition:'No speech'}); this.silence(); return; }
      if (segments.some(s => !s.final || !s.alternatives.length)) {
        this.trace?.({recognition:'No final transcript for the full turn'});
        this.error('unclear');
        return;
      }
      const guesses = segments.map(s => s.alternatives);
      const first = guesses.map(choices => choices[0].transcript.trim()).join(' ');
      const selected = this.choose?.(guesses) || {text:first, confidence:guesses[0][0].confidence};
      this.trace?.({selected:selected.text, parsed:selected.parsed, recognition:'Final'});
      if (selected.confidence > 0 && selected.confidence < .6) {
        this.trace?.({recognition:'Low confidence; retry'});
        this.error('unclear');
      } else this.result(selected.text);
    };
    const stop = () => {
      stopping = true;
      // Let Chrome flush its last final result before handing the turn to the flow.
      arm(finish, 4000);
      try { rec.stop(); } catch { finish(); }
    };
    const afterPause = () => {
      const sound = this.audio?.lastSound;
      if (lastResultAt !== null && performance.now() - lastResultAt < 8000 && sound != null && performance.now() - sound < 1500) {
        arm(afterPause, Math.ceil(1500 - (performance.now() - sound)));
      } else stop();
    };
    rec.onstart = () => {
      if (this.active !== rec) return;
      if (resumed) { arm(afterPause, Math.max(0, 1500 - (performance.now() - lastResultAt))); return; }
      this.trace?.({recognition:'Listening', recognitionLanguage:rec.lang,
        playbackEndToListenMs:this.lastOutputEnd === null ? null : Math.round(performance.now() - this.lastOutputEnd)});
      this.lastOutputEnd = null;
      this.mode('listening');
      if (this.keepListening?.()) clearTimeout(this.listenTimer);
      else arm(finish, 8000);
      this.startMeter(rec);
    };
    rec.onspeechstart = () => { if (!stopping) arm(stop, 30000); };
    rec.onspeechend = () => { if (!stopping) arm(afterPause, 1500); };
    rec.onresult = event => {
      if (this.active !== rec) return;
      lastResultAt = performance.now();
      segments = carried.concat(Array.from(event.results, result => ({
        final:result.isFinal,
        alternatives:Array.from(result).slice(0, 3).map(({transcript, confidence}) =>
          ({transcript, confidence:Number.isFinite(confidence) ? confidence : null}))
      })));
      const raw = segments.map(s => s.alternatives[0]?.transcript.trim()).filter(Boolean).join(' ');
      this.interim(raw);
      this.trace?.({raw, segments});
      if (!stopping) arm(afterPause, 1500);
    };
    rec.onerror = event => {
      if (this.active !== rec) return;
      if (event.error === 'no-speech' && segments.length) return finish();
      release();
      this.trace?.({recognition:event.error});
      if (event.error === 'no-speech' || event.error === 'aborted') this.silence();
      else this.error(event.error);
    };
    rec.onend = () => {
      if (!stopping && !resumed && segments.length && segments.every(s => s.final) &&
          performance.now() - lastResultAt < 1500) {
        carried = segments;
        resumed = true;
        try { rec.start(); return; } catch {}
      }
      finish();
    };
    try { arm(finish, this.keepListening?.() ? 30000 : 8000); rec.start(); }
    catch { release(); this.trace?.({recognition:'Start failed'}); this.error('unsupported'); }
  }
  async startMeter(rec){
    try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(this.active!==rec){stream.getTracks().forEach(t=>t.stop());return;}const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio){stream.getTracks().forEach(t=>t.stop());return;}const ctx=new Audio(),analyser=ctx.createAnalyser();analyser.fftSize=256;ctx.createMediaStreamSource(stream).connect(analyser);const audio={ctx,stream,analyser,lastSound:null,frame:0};this.audio=audio;const data=new Uint8Array(analyser.fftSize);const draw=()=>{if(this.audio!==audio)return;analyser.getByteTimeDomainData(data);const rms=Math.sqrt(data.reduce((sum,v)=>sum+((v-128)/128)**2,0)/data.length);if(ctx.state==='running'){if(rms>.025)audio.lastSound=performance.now();}this.level(Math.min(1,rms*8));audio.frame=requestAnimationFrame(draw);};draw();}catch{/* A failed meter must never prevent recognition. */}
  }
  stopMeter(){const audio=this.audio;this.audio=null;if(audio){cancelAnimationFrame(audio.frame);audio.stream.getTracks().forEach(t=>t.stop());audio.ctx.close().catch(()=>{});}this.level(0);}
}
