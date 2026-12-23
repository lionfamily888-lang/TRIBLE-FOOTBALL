// Realistic Stadium Acoustics (Crowd Roar, Ultras Drums, Applause, Leather Kick, Pea-Trill Whistle)
// + Real Arabic Commentator Voice via server-side Gemini 3.8 TTS (/api/commentary-tts) with Web Speech fallback

class EfootballAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private crowdFilter: BiquadFilterNode | null = null;
  private crowdLowGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private crowdLowSource: AudioBufferSourceNode | null = null;
  private drumTimer: number | null = null;
  private drumStep = 0;

  private muted = false;
  private voiceEnabled = true;
  private lastSpeechTime = 0;
  private activeAudioEl: HTMLAudioElement | null = null;
  private ttsCache = new Map<string, string>(); // text -> Blob URL
  private inFlight = false;
  private baseCrowdLevel = 0.22;
  private ducked = false;

  public unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      // Rich stereo-like pink/brown stadium noise bed (5s loop)
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 5;
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        data[i] = (b0 + b1 + b2 + b3 + w * 0.18) * 0.14;
      }
      this.startCrowdBed();
      this.startUltrasDrums();
    } catch {
      // ignore audio block
    }
  }

  private startCrowdBed() {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.crowdSource) return;

    // Mid-band crowd murmur / chants
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 620;
    filter.Q.value = 0.42;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.18;
    src.connect(filter).connect(gain).connect(this.masterGain);
    src.start();

    // Low-end stadium rumble / bowl resonance
    const lowSrc = this.ctx.createBufferSource();
    lowSrc.buffer = this.noiseBuffer;
    lowSrc.loop = true;
    lowSrc.playbackRate.value = 0.65;

    const lowFilt = this.ctx.createBiquadFilter();
    lowFilt.type = 'lowpass';
    lowFilt.frequency.value = 240;

    const lowGain = this.ctx.createGain();
    lowGain.gain.value = 0.24;
    lowSrc.connect(lowFilt).connect(lowGain).connect(this.masterGain);
    lowSrc.start();

    this.crowdSource = src;
    this.crowdFilter = filter;
    this.crowdGain = gain;
    this.crowdLowSource = lowSrc;
    this.crowdLowGain = lowGain;
  }

  private startUltrasDrums() {
    if (this.drumTimer !== null) return;
    // Rhythmic European stadium chant drum pattern: Boom - Boom - BoomBoom - Clap
    const pattern = [1, 0, 0.7, 0, 0.9, 0.6, 0, 0];
    this.drumTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.muted) return;
      if (this.baseCrowdLevel < 0.16) return;
      const hit = pattern[this.drumStep % pattern.length];
      this.drumStep++;
      if (hit <= 0) return;

      const t = this.ctx.currentTime;
      const volScale = (this.ducked ? 0.35 : 0.85) * Math.min(1, this.baseCrowdLevel * 1.45) * hit;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
      g.gain.setValueAtTime(0.095 * volScale, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.17);
    }, 340);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
    if (muted) this.cancelSpeech();
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled) this.cancelSpeech();
  }

  public cancelSpeech() {
    if (this.activeAudioEl) {
      try {
        this.activeAudioEl.pause();
        this.activeAudioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeAudioEl = null;
    }
    this.ducked = false;
    this.updateCrowdGain();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  private updateCrowdGain() {
    if (!this.ctx || !this.crowdGain || !this.crowdFilter || !this.crowdLowGain) return;
    const t = this.ctx.currentTime;
    const duckMult = this.ducked ? 0.52 : 1.0;
    const lvl = this.baseCrowdLevel;
    this.crowdGain.gain.setTargetAtTime((0.14 + lvl * 0.44) * duckMult, t, 0.22);
    this.crowdLowGain.gain.setTargetAtTime((0.2 + lvl * 0.28) * duckMult, t, 0.22);
    this.crowdFilter.frequency.setTargetAtTime(520 + lvl * 880, t, 0.22);
  }

  public setCrowdExcitement(level: number) {
    this.baseCrowdLevel = Math.max(0, Math.min(1, level));
    this.updateCrowdGain();
  }

  // Authentic multi-layer leather football kick (deep body thud + crisp air pop)
  public playKick(power = 0.65) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const p = Math.max(0.25, Math.min(1, power));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145 + p * 65, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.13);
    gain.gain.setValueAtTime(0.4 + p * 0.36, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.16);

    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100 + p * 1200;
      bp.Q.value = 0.9;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.32 * p, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      n.connect(bp).connect(ng).connect(this.masterGain);
      n.start(t, Math.random() * 2, 0.07);
    }
  }

  public playThrowIn() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(420, t);
    f.frequency.exponentialRampToValueAtTime(1450, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    n.connect(f).connect(g).connect(this.masterGain);
    n.start(t, Math.random() * 2, 0.18);
  }

  public playNetSwish() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2200, t);
    f.frequency.exponentialRampToValueAtTime(480, t + 0.34);
    f.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    n.connect(f).connect(g).connect(this.masterGain);
    n.start(t, Math.random() * 2, 0.38);
  }

  public playTackle() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(920, t);
    f.frequency.exponentialRampToValueAtTime(140, t + 0.28);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.36, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    n.connect(f).connect(g).connect(this.masterGain);
    n.start(t, Math.random() * 2, 0.32);
  }

  public playPostClang() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const o3 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o1.type = 'triangle';
    o2.type = 'sine';
    o3.type = 'sine';
    o1.frequency.setValueAtTime(420, t);
    o2.frequency.setValueAtTime(1060, t);
    o3.frequency.setValueAtTime(1680, t);
    g.gain.setValueAtTime(0.36, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    o1.connect(g);
    o2.connect(g);
    o3.connect(g);
    g.connect(this.masterGain);
    o1.start(t); o2.start(t); o3.start(t);
    o1.stop(t + 0.68); o2.stop(t + 0.68); o3.stop(t + 0.68);
  }

  public playCrowdGasp() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(380, t);
    f.frequency.linearRampToValueAtTime(980, t + 0.25);
    f.frequency.exponentialRampToValueAtTime(320, t + 1.1);
    f.Q.value = 0.55;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.45, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.01, t + 1.15);
    n.connect(f).connect(g).connect(this.masterGain);
    n.start(t, Math.random(), 1.2);
  }

  public playApplause(duration = 1.6) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.005, t + duration);
    n.connect(f).connect(g).connect(this.masterGain);
    n.start(t, Math.random(), duration + 0.1);
  }

  // Realistic Fox-40 pea-ball referee whistle with dual-tone harmonic trill
  public playWhistle(kind: 'short' | 'double' | 'foul' | 'fulltime' = 'short') {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const burst = (offset: number, dur: number, sharp = false) => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime + offset;
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      o1.type = 'sine';
      o2.type = 'triangle';
      const baseF = sharp ? 2980 : 2840;
      o1.frequency.setValueAtTime(baseF, t);
      o2.frequency.setValueAtTime(baseF * 1.11, t);

      lfo.frequency.value = sharp ? 46 : 38;
      lfoGain.gain.value = 125;
      lfo.connect(lfoGain);
      lfoGain.connect(o1.frequency);
      lfoGain.connect(o2.frequency);

      const g2 = this.ctx.createGain();
      g2.gain.value = 0.2;

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(sharp ? 0.24 : 0.18, t + 0.018);
      gain.gain.setValueAtTime(sharp ? 0.22 : 0.16, t + dur - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      o1.connect(gain);
      o2.connect(g2).connect(gain);
      gain.connect(this.masterGain);

      o1.start(t); o2.start(t); lfo.start(t);
      o1.stop(t + dur + 0.015); o2.stop(t + dur + 0.015); lfo.stop(t + dur + 0.015);
    };

    if (kind === 'short') burst(0, 0.26, false);
    else if (kind === 'foul') burst(0, 0.42, true);
    else if (kind === 'double') {
      burst(0, 0.18, false);
      burst(0.25, 0.3, false);
    } else {
      burst(0, 0.19, false);
      burst(0.27, 0.19, false);
      burst(0.54, 0.62, true);
    }
  }

  public playGoalRoar() {
    this.playNetSwish();
    this.playApplause(2.8);
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.setCrowdExcitement(1.0);
    setTimeout(() => this.setCrowdExcitement(0.28), 3200);
    if (this.noiseBuffer) {
      const t = this.ctx.currentTime;
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(420, t);
      f.frequency.linearRampToValueAtTime(1450, t + 0.5);
      f.frequency.linearRampToValueAtTime(620, t + 3.0);
      f.Q.value = 0.42;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, t);
      g.gain.linearRampToValueAtTime(0.68, t + 0.22);
      g.gain.exponentialRampToValueAtTime(0.01, t + 3.2);
      n.connect(f).connect(g).connect(this.masterGain);
      n.start(t, 0, 3.3);
    }
  }

  public playUiTick() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.045);
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  // Real Arabic football commentator voice via Gemini 3.8 TTS backend (/api/commentary-tts)
  // Auto-ducks crowd audio while speaking, caches WAV blobs locally, gracefully falls back if offline.
  public speakFaresAwad(text: string, priority: 'high' | 'normal' = 'normal') {
    if (this.muted || !this.voiceEnabled) return;
    const clean = text.replace(/^فارس عوض:\s*/, '').trim();
    if (!clean) return;

    const now = performance.now();
    if (priority === 'normal' && (now - this.lastSpeechTime < 3400 || this.activeAudioEl || this.inFlight)) {
      return;
    }
    this.lastSpeechTime = now;

    if (priority === 'high') {
      this.cancelSpeech();
    }

    const cachedUrl = this.ttsCache.get(clean);
    if (cachedUrl) {
      this.playWavUrl(cachedUrl);
      return;
    }

    this.inFlight = true;
    fetch('/api/commentary-tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, priority }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('tts unavailable');
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) throw new Error('empty tts');
        const bin = atob(data.audioBase64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        this.ttsCache.set(clean, url);
        if (!this.muted && this.voiceEnabled) {
          this.playWavUrl(url);
        }
      })
      .catch(() => {
        // Fallback to browser Arabic speech synthesis if offline or TTS unavailable
        this.speakFallbackWebSpeech(clean, priority);
      })
      .finally(() => {
        this.inFlight = false;
      });
  }

  private playWavUrl(url: string) {
    try {
      if (this.activeAudioEl) {
        this.activeAudioEl.pause();
        this.activeAudioEl = null;
      }
      const el = new Audio(url);
      el.volume = 1.0;
      this.activeAudioEl = el;
      this.ducked = true;
      this.updateCrowdGain();
      const finish = () => {
        if (this.activeAudioEl === el) {
          this.activeAudioEl = null;
          this.ducked = false;
          this.updateCrowdGain();
        }
      };
      el.onended = finish;
      el.onerror = finish;
      el.play().catch(finish);
    } catch {
      this.ducked = false;
      this.updateCrowdGain();
    }
  }

  private speakFallbackWebSpeech(text: string, priority: 'high' | 'normal') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (priority === 'high') synth.cancel();
      else if (synth.speaking) return;

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ar-AE';
      const voices = synth.getVoices();
      const arVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('ar-ae')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ar-sa')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ar-eg')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
      if (arVoice) {
        utter.voice = arVoice;
        utter.lang = arVoice.lang;
      }
      utter.rate = priority === 'high' ? 1.15 : 1.08;
      utter.pitch = priority === 'high' ? 1.18 : 1.05;
      utter.volume = 1;
      synth.speak(utter);
    } catch {
      // ignore
    }
  }

  public dispose() {
    if (this.drumTimer !== null) {
      window.clearInterval(this.drumTimer);
      this.drumTimer = null;
    }
    this.cancelSpeech();
    this.ttsCache.forEach((url) => URL.revokeObjectURL(url));
    this.ttsCache.clear();
  }
}

export const efootballAudio = new EfootballAudioEngine();
