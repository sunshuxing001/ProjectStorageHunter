import { AUDIO_FILES, resolveAssetUrl } from './assets.js';

export class TactileAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.buffers = {};
    this.decodedPromise = null;
    this.userMuted = false;
    this.externalMuted = false;
    this.bgmEnabled = true;
    this.currentMood = 'auction';
    this.playingClipKey = null;
    this.bgmSource = null;

    // Velocity-modulated scrub state
    this.scrubGain = null;
    this.scrubFilter = null;
    this.scrubSource = null;
    this.scrubKind = null;
    this.noiseBuffer = null;

    try {
      const m = localStorage.getItem('storage-hunter.v2.muted');
      if (m === '1') this.userMuted = true;
      const b = localStorage.getItem('storage-hunter.v2.bgm');
      if (b === '0') this.bgmEnabled = false;
    } catch (_) {}
  }

  get isMuted() {
    return this.userMuted || this.externalMuted;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this._syncMasterGain();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 1;
    this.masterGain.connect(this.ctx.destination);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = this.bgmEnabled && !this.isMuted ? 0.16 : 0;
    this.bgmGain.connect(this.masterGain);

    // Fallback tactile pink/brown noise buffer for scrub
    const len = this.ctx.sampleRate * 2;
    const nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = nb.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.06;
      b1 = 0.96 * b1 + w * 0.18;
      b2 = 0.65 * b2 + w * 0.35;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 0.45));
    }
    this.noiseBuffer = nb;

    this._decodeAllClips();
  }

  _decodeAllClips() {
    if (this.decodedPromise || !this.ctx) return;
    this.decodedPromise = Promise.all(
      Object.entries(AUDIO_FILES).map(async ([key, relPath]) => {
        try {
          const res = await fetch(resolveAssetUrl(relPath));
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          this.buffers[key] = await this.ctx.decodeAudioData(arr);
        } catch (_) {}
      })
    ).then(() => {
      if (this.bgmEnabled && !this.isMuted && !this.bgmSource) {
        this.startBgm(this.currentMood);
      }
    });
  }

  _syncMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 1, now, 0.02);
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(this.bgmEnabled && !this.isMuted ? 0.16 : 0, now, 0.05);
    }
  }

  setExternalMuted(flag) {
    this.externalMuted = !!flag;
    if (this.externalMuted) this.stopScrub();
    this._syncMasterGain();
  }

  toggleUserMute() {
    this.init();
    this.userMuted = !this.userMuted;
    try {
      localStorage.setItem('storage-hunter.v2.muted', this.userMuted ? '1' : '0');
    } catch (_) {}
    if (this.userMuted) this.stopScrub();
    this._syncMasterGain();
    return this.userMuted;
  }

  toggleBgm() {
    this.init();
    this.bgmEnabled = !this.bgmEnabled;
    try {
      localStorage.setItem('storage-hunter.v2.bgm', this.bgmEnabled ? '1' : '0');
    } catch (_) {}
    if (!this.bgmEnabled) {
      this.stopBgm();
    } else {
      this.startBgm(this.currentMood);
    }
    this._syncMasterGain();
    return this.bgmEnabled;
  }

  startBgm(mood = 'auction') {
    this.currentMood = mood;
    if (!this.ctx || !this.bgmEnabled || this.isMuted) return;
    const clipKey = mood === 'salon' ? 'bgm_salon' : (mood === 'workshop' ? 'bgm_workshop' : 'bgm_auction');
    if (this.bgmSource && this.playingClipKey === clipKey) return;
    const buf = this.buffers[clipKey];
    if (!buf) return;
    this.stopBgm();
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(this.bgmGain);
      src.start(0);
      this.bgmSource = src;
      this.playingClipKey = clipKey;
    } catch (_) {}
  }

  stopBgm() {
    this.playingClipKey = null;
    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
        this.bgmSource.disconnect();
      } catch (_) {}
      this.bgmSource = null;
    }
  }

  _playBuffer(key, gainVal = 0.55, rate = 1.0) {
    if (!this.ctx || this.isMuted) return false;
    const buf = this.buffers[key];
    if (!buf) return false;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = gainVal;
      src.connect(g);
      g.connect(this.masterGain);
      src.start(0);
      return true;
    } catch (_) {
      return false;
    }
  }

  playTone(freq, dur = 0.12, type = 'sine', vol = 0.16, endFreq = null) {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (_) {}
  }

  playBidTick(isPlayer = true) {
    this.init();
    if (!this._playBuffer('sfx_chip', isPlayer ? 0.52 : 0.4, isPlayer ? 1.24 : 0.88)) {
      this.playTone(isPlayer ? 760 : 510, 0.08, 'triangle', 0.15, isPlayer ? 920 : 470);
    }
  }

  playProgressDing(step = 1) {
    this.init();
    if (!this._playBuffer('sfx_loupe', 0.38, Math.min(1.45, 0.88 + step * 0.13))) {
      this.playTone(660 + step * 110, 0.12, 'sine', 0.12);
    }
  }

  playGavel() {
    this.init();
    if (!this._playBuffer('sfx_gavel', 0.65)) {
      this.playTone(180, 0.18, 'triangle', 0.3, 75);
    }
  }

  playShutter() {
    this.init();
    this._playBuffer('sfx_shutter', 0.45);
  }

  playTarpOpen() {
    this.init();
    if (!this._playBuffer('sfx_crate', 0.5)) {
      this.playTone(320, 0.18, 'sawtooth', 0.12, 140);
    }
  }

  playCoin() {
    this.init();
    if (!this._playBuffer('sfx_coin', 0.55)) {
      this.playTone(987, 0.1, 'sine', 0.18);
      setTimeout(() => this.playTone(1318, 0.16, 'sine', 0.18), 70);
    }
  }

  playScratchWarn() {
    this.init();
    this.playTone(235, 0.16, 'triangle', 0.16, 125);
    if (!this.ctx || this.isMuted || !this.noiseBuffer) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      bp.Q.value = 1.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.15);
    } catch (_) {}
  }

  playStamp() {
    this.init();
    if (this._playBuffer('sfx_stamp', 0.68)) return;
    this.playTone(128, 0.18, 'sine', 0.3, 42);
    setTimeout(() => this.playTone(520, 0.07, 'triangle', 0.12, 260), 45);
    if (!this.ctx || this.isMuted || !this.noiseBuffer) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(380, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.1);
    } catch (_) {}
  }

  playLoupeReveal(rate = 1.0) {
    this.init();
    if (!this._playBuffer('sfx_loupe', 0.58, rate)) {
      this.playTone(1046, 0.14, 'sine', 0.14);
    }
  }

  playChipSlide(rate = 1.0) {
    this.init();
    if (!this._playBuffer('sfx_chip', 0.58, rate)) {
      this.playTone(760, 0.09, 'triangle', 0.14);
    }
  }

  playFanfare() {
    this.init();
    if (!this._playBuffer('sfx_fanfare', 0.62)) {
      this.playAutoFinishSweep();
    }
  }

  playAutoFinishSweep() {
    this.init();
    if (this._playBuffer('sfx_surgery', 0.56, 1.06)) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.22, 'sine', 0.14), idx * 55);
    });
  }

  playSurgeryCue(family, isFinal = false) {
    this.init();
    if (isFinal) {
      const rate = family === 'ceramic_jade' ? 1.08 : family === 'electronics' ? 0.96 : 1.0;
      if (this._playBuffer('sfx_surgery', 0.62, rate)) return;
    } else if (this._playBuffer('sfx_chip', 0.36, family === 'ceramic_jade' ? 1.18 : 1.04)) {
      return;
    }
    if (family === 'mechanical') {
      if (isFinal) {
        for (let i = 0; i < 4; i++) {
          setTimeout(() => this.playTone(960 + (i % 2) * 220, 0.05, 'triangle', 0.11), i * 110);
        }
      } else {
        this.playTone(640, 0.07, 'triangle', 0.14, 420);
      }
    } else if (family === 'ceramic_jade') {
      this.playTone(isFinal ? 1320 : 880, isFinal ? 0.35 : 0.12, 'sine', 0.15);
    } else if (family === 'canvas_wood') {
      this.playTone(isFinal ? 740 : 480, 0.16, 'sine', 0.12, 620);
    } else if (family === 'electronics') {
      if (isFinal) {
        [261.63, 329.63, 392.0, 523.25].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 0.35, 'triangle', 0.15), idx * 45);
        });
      } else {
        this.playTone(1040, 0.08, 'triangle', 0.1, 680);
      }
    }
  }

  updateScrubMotion(speedPxPerSec, toolKind) {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const clipKind = toolKind === 'polish' ? 'sfx_polish' : (toolKind === 'deep' ? 'sfx_brush' : 'sfx_sponge');
    if (this.scrubKind !== clipKind || !this.scrubSource) {
      this.stopScrub();
      this.scrubKind = clipKind;
      const buf = this.buffers[clipKind] || this.noiseBuffer;
      if (!buf) return;
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = toolKind === 'deep' ? 1.5 : 0.9;
        filter.frequency.value = toolKind === 'polish' ? 2100 : toolKind === 'deep' ? 1350 : 850;

        const g = this.ctx.createGain();
        g.gain.value = 0.0001;

        src.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain);
        src.start(0);

        this.scrubSource = src;
        this.scrubFilter = filter;
        this.scrubGain = g;
      } catch (_) {
        return;
      }
    }

    const now = this.ctx.currentTime;
    const norm = Math.min(1, Math.max(0, speedPxPerSec / 650));
    const targetGain = speedPxPerSec < 18 ? 0.0001 : 0.06 + norm * 0.24;
    const baseFreq = toolKind === 'polish' ? 1600 : toolKind === 'deep' ? 1100 : 620;
    const targetFreq = baseFreq + norm * 1400;
    const targetRate = 0.78 + norm * 0.62;

    try {
      this.scrubGain.gain.setTargetAtTime(targetGain, now, 0.03);
      this.scrubFilter.frequency.setTargetAtTime(targetFreq, now, 0.03);
      this.scrubSource.playbackRate.setTargetAtTime(targetRate, now, 0.04);
    } catch (_) {}
  }

  stopScrub() {
    if (this.scrubGain && this.ctx) {
      try {
        this.scrubGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.025);
      } catch (_) {}
    }
    if (this.scrubSource) {
      const src = this.scrubSource;
      this.scrubSource = null;
      this.scrubKind = null;
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch (_) {}
      }, 60);
    }
  }
}

export const audioEngine = new TactileAudioEngine();
