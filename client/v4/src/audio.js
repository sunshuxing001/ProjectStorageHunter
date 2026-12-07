import { V4_AUDIO, resolveAssetUrl } from './assets_manifest.js';

const STORAGE_MUTE_KEY = 'sh_v4_muted';
const STORAGE_BGM_KEY = 'sh_v4_bgm';
const STORAGE_SFX_KEY = 'sh_v4_sfx';

// Target mix levels per Spec Section 9 & audio-design skill:
// BGM ~ -18 LUFS (~0.16 linear bus gain), SFX peak <= -6 dBFS (0.50 bus gain cap)
const BGM_BUS_GAIN = 0.16;
const SFX_BUS_GAIN = 0.50;
const MAX_CONCURRENT_PER_SFX = 3;

const KEY_ALIASES = {
  bgm_workshop: ['bgm_workshop', 'bgm_workshop_chill'],
  bgm_counter: ['bgm_counter', 'bgm_salon', 'bgm_counter_salon'],
  bgm_auction: ['bgm_auction', 'bgm_auction_tension'],
  sfx_scrub_sponge: ['sfx_sponge', 'sfx_scrub_sponge', 'scrub_sponge'],
  sfx_scrub_brush: ['sfx_brush', 'sfx_scrub_brush', 'scrub_brush'],
  sfx_scrub_polish: ['sfx_polish', 'sfx_scrub_polish', 'scrub_polish'],
  sfx_ui_click_1: ['sfx_ui_click_1', 'sfx_chip', 'sfx_chip_slide'],
  sfx_ui_click_2: ['sfx_ui_click_2', 'sfx_ui_click_1', 'sfx_chip', 'sfx_chip_slide'],
  sfx_ui_click_3: ['sfx_ui_click_3', 'sfx_ui_click_1', 'sfx_chip', 'sfx_chip_slide'],
  sfx_ui_hover: ['sfx_ui_hover', 'sfx_ui_click_1', 'sfx_chip', 'sfx_chip_slide'],
  sfx_door_bell: ['sfx_door_bell', 'sfx_loupe', 'sfx_loupe_chime'],
  sfx_paddle_raise: ['sfx_paddle_raise', 'sfx_chip', 'sfx_chip_slide'],
  sfx_heartbeat: ['sfx_heartbeat', 'sfx_gavel', 'sfx_gavel_strike'],
  sfx_layer_clear: ['sfx_layer_clear', 'sfx_surgery', 'sfx_surgery_complete'],
  sfx_quarter_ding: ['sfx_quarter_ding', 'sfx_loupe', 'sfx_loupe_chime'],
  sfx_gavel: ['sfx_gavel', 'sfx_gavel_strike'],
  sfx_shutter: ['sfx_shutter', 'sfx_shutter_roll'],
  sfx_stamp: ['sfx_stamp', 'sfx_stamp_wax'],
  sfx_coin_tick: ['sfx_coin_tick', 'sfx_coin', 'sfx_coin_cash'],
  sfx_coin: ['sfx_coin', 'sfx_coin_cash'],
  sfx_buyer_happy: ['sfx_buyer_happy', 'sfx_loupe', 'sfx_loupe_chime'],
  sfx_buyer_annoyed: ['sfx_buyer_annoyed', 'sfx_crate', 'sfx_crate_crack'],
  sfx_scratch_grit: ['sfx_scratch_grit', 'sfx_crate', 'sfx_crate_crack'],
  sfx_fanfare: ['sfx_fanfare', 'sfx_fanfare_mythic'],
  sfx_crate: ['sfx_crate', 'sfx_crate_crack']
};

export class V4AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.limiter = null;
    this.bgmGain = null;
    this.bgmDuckGain = null;
    this.sfxGain = null;

    this.buffers = Object.create(null);
    this._inflightAudio = new Map();
    this.decodedPromise = null;

    this.userMuted = false;
    this.externalMuted = false;
    this.bgmEnabled = true;
    this.sfxEnabled = true;

    this.currentMood = 'workshop';
    this.playingClipKey = null;
    this.bgmSource = null;

    // Sample-only continuous scrub loop state
    this._scrubSource = null;
    this._scrubGain = null;
    this._scrubFilter = null;
    this._scrubTool = null;
    this._scrubActive = false;

    // Concurrency limiter (max 3 simultaneous voices per SFX key)
    this._activeVoices = new Map();
    this._lastClickVariant = -1;

    try {
      if (localStorage.getItem(STORAGE_MUTE_KEY) === '1') this.userMuted = true;
      if (localStorage.getItem(STORAGE_BGM_KEY) === '0') this.bgmEnabled = false;
      if (localStorage.getItem(STORAGE_SFX_KEY) === '0') this.sfxEnabled = false;
    } catch (_) {}
  }

  get isMuted() {
    return this.userMuted || this.externalMuted;
  }

  getState() {
    return {
      userMuted: this.userMuted,
      externalMuted: this.externalMuted,
      isMuted: this.isMuted,
      bgmEnabled: this.bgmEnabled,
      sfxEnabled: this.sfxEnabled,
      currentMood: this.currentMood
    };
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this._syncBusGains();
      return;
    }
    const Ctx = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
    if (!Ctx) return;

    try {
      this.ctx = new Ctx();
    } catch (_) {
      return;
    }

    // Master bus -> safety limiter (-1 dBTP) -> destination
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 1;

    if (typeof this.ctx.createDynamicsCompressor === 'function') {
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -2;
      this.limiter.knee.value = 4;
      this.limiter.ratio.value = 12;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.12;
      this.masterGain.connect(this.limiter);
      this.limiter.connect(this.ctx.destination);
    } else {
      this.masterGain.connect(this.ctx.destination);
    }

    // BGM bus -> Duck bus -> Master
    this.bgmDuckGain = this.ctx.createGain();
    this.bgmDuckGain.gain.value = 1.0;
    this.bgmDuckGain.connect(this.masterGain);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = (this.bgmEnabled && !this.isMuted) ? BGM_BUS_GAIN : 0;
    this.bgmGain.connect(this.bgmDuckGain);

    // SFX bus -> Master (hard ceiling <= -6 dBFS)
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = (this.sfxEnabled && !this.isMuted) ? SFX_BUS_GAIN : 0;
    this.sfxGain.connect(this.masterGain);

    this._decodeAllClips();
  }

  _decodeClipKey(key) {
    if (!this.ctx || !key || !V4_AUDIO?.[key]) return Promise.resolve(null);
    if (this.buffers[key]) return Promise.resolve(this.buffers[key]);
    if (this._inflightAudio.has(key)) return this._inflightAudio.get(key);

    const p = (async () => {
      try {
        const url = resolveAssetUrl(V4_AUDIO[key]);
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const buf = await this.ctx.decodeAudioData(arr);
        this.buffers[key] = buf;
        return buf;
      } catch (_) {
        return null;
      } finally {
        this._inflightAudio.delete(key);
      }
    })();
    this._inflightAudio.set(key, p);
    return p;
  }

  _bgmClipForMood(mood) {
    return mood === 'counter' || mood === 'salon'
      ? 'bgm_counter'
      : (mood === 'auction' ? 'bgm_auction' : 'bgm_workshop');
  }

  _decodeAllClips() {
    if (this.decodedPromise || !this.ctx) return;
    const activeBgm = this._bgmClipForMood(this.currentMood);
    const activeBgmAliases = new Set([activeBgm, ...(KEY_ALIASES[activeBgm] || [])]);
    // Decode SFX + current scene BGM first; defer non-active BGMs until scene switch
    const initialKeys = Object.keys(V4_AUDIO || {}).filter(
      (k) => !k.startsWith('bgm_') || activeBgmAliases.has(k)
    );
    this.decodedPromise = Promise.all(
      initialKeys.map((k) => this._decodeClipKey(k))
    ).then(() => {
      if (this.bgmEnabled && !this.isMuted && !this.bgmSource) {
        this.startBgm(this.currentMood);
      }
    });
  }

  _resolveBuffer(primaryKey) {
    if (this.buffers[primaryKey]) return { key: primaryKey, buffer: this.buffers[primaryKey] };
    const aliases = KEY_ALIASES[primaryKey];
    if (aliases) {
      for (const k of aliases) {
        if (this.buffers[k]) return { key: k, buffer: this.buffers[k] };
      }
    }
    return null;
  }

  _syncBusGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 1, now, 0.02);
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(
        (this.bgmEnabled && !this.isMuted) ? BGM_BUS_GAIN : 0,
        now,
        0.05
      );
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(
        (this.sfxEnabled && !this.isMuted) ? SFX_BUS_GAIN : 0,
        now,
        0.02
      );
    }
  }

  setExternalMuted(flag) {
    this.externalMuted = !!flag;
    if (this.externalMuted) this.stopScrub();
    this._syncBusGains();
  }

  toggleUserMute() {
    this.init();
    this.userMuted = !this.userMuted;
    try {
      localStorage.setItem(STORAGE_MUTE_KEY, this.userMuted ? '1' : '0');
    } catch (_) {}
    if (this.userMuted) {
      this.stopScrub();
    } else if (this.bgmEnabled && !this.bgmSource) {
      this.startBgm(this.currentMood);
    }
    this._syncBusGains();
    return this.userMuted;
  }

  toggleBgm() {
    this.init();
    this.bgmEnabled = !this.bgmEnabled;
    try {
      localStorage.setItem(STORAGE_BGM_KEY, this.bgmEnabled ? '1' : '0');
    } catch (_) {}
    if (!this.bgmEnabled) {
      this.stopBgm();
    } else {
      this.startBgm(this.currentMood);
    }
    this._syncBusGains();
    return this.bgmEnabled;
  }

  toggleSfx() {
    this.init();
    this.sfxEnabled = !this.sfxEnabled;
    try {
      localStorage.setItem(STORAGE_SFX_KEY, this.sfxEnabled ? '1' : '0');
    } catch (_) {}
    if (!this.sfxEnabled) this.stopScrub();
    this._syncBusGains();
    return this.sfxEnabled;
  }

  duckBgm(active, durationSec = 0.25) {
    if (!this.ctx || !this.bgmDuckGain) return;
    const now = this.ctx.currentTime;
    const target = active ? 0.35 : 1.0;
    this.bgmDuckGain.gain.cancelScheduledValues(now);
    this.bgmDuckGain.gain.setTargetAtTime(target, now, Math.max(0.03, durationSec * 0.35));
  }

  startBgm(mood = 'workshop') {
    this.currentMood = mood;
    if (!this.ctx || !this.bgmEnabled || this.isMuted) return;
    const desired = this._bgmClipForMood(mood);
    const resolved = this._resolveBuffer(desired);
    if (!resolved) {
      const candidates = [desired, ...(KEY_ALIASES[desired] || [])].filter((k) => Boolean(V4_AUDIO?.[k]));
      if (candidates.length > 0) {
        Promise.all(candidates.map((k) => this._decodeClipKey(k))).then(() => {
          if (this.currentMood === mood && this.bgmEnabled && !this.isMuted) {
            this.startBgm(mood);
          }
        });
      }
      return;
    }
    if (this.bgmSource && this.playingClipKey === resolved.key) return;
    this.stopBgm();
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = resolved.buffer;
      src.loop = true;
      src.connect(this.bgmGain);
      src.start(0);
      this.bgmSource = src;
      this.playingClipKey = resolved.key;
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

  _playSample(primaryKey, { gain = 0.85, rate = 1.0, jitter = 0.05 } = {}) {
    if (!this.ctx || this.isMuted || !this.sfxEnabled || !this.sfxGain) return false;
    const resolved = this._resolveBuffer(primaryKey);
    if (!resolved) return false;

    const bucketKey = primaryKey;
    let list = this._activeVoices.get(bucketKey);
    if (!list) {
      list = [];
      this._activeVoices.set(bucketKey, list);
    }

    // Enforce max 3 concurrent instances per SFX
    while (list.length >= MAX_CONCURRENT_PER_SFX) {
      const oldest = list.shift();
      try {
        oldest.stop();
        oldest.disconnect();
      } catch (_) {}
    }

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = resolved.buffer;
      const pitchJitter = jitter > 0 ? (1 + (Math.random() * 2 - 1) * jitter) : 1.0;
      src.playbackRate.value = Math.max(0.5, Math.min(2.0, rate * pitchJitter));

      const voiceGain = this.ctx.createGain();
      // Keep individual voice <= 1.0 into SFX bus (already <= -6 dBFS)
      voiceGain.gain.value = Math.max(0.01, Math.min(1.0, gain));

      src.connect(voiceGain);
      voiceGain.connect(this.sfxGain);

      list.push(src);
      src.onended = () => {
        const arr = this._activeVoices.get(bucketKey);
        if (!arr) return;
        const idx = arr.indexOf(src);
        if (idx >= 0) arr.splice(idx, 1);
        try {
          src.disconnect();
          voiceGain.disconnect();
        } catch (_) {}
      };

      src.start(0);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Continuous velocity-reactive scrub loop using acoustic sample buffers
  updateScrub(tool = 'sponge', speed01 = 0) {
    if (!this.ctx) this.init();
    if (!this.ctx || this.isMuted || !this.sfxEnabled || !this.sfxGain) {
      this.stopScrub();
      return;
    }

    const clampedSpeed = Math.max(0, Math.min(1, Number(speed01) || 0));
    if (clampedSpeed <= 0.02) {
      this.stopScrub();
      return;
    }

    const sampleKey = tool === 'brush'
      ? 'sfx_scrub_brush'
      : (tool === 'polish' ? 'sfx_scrub_polish' : 'sfx_scrub_sponge');

    if (!this._scrubSource || this._scrubTool !== tool) {
      this._startScrubLoop(tool, sampleKey);
    }

    if (!this._scrubSource || !this._scrubGain) return;

    const now = this.ctx.currentTime;
    const targetGain = 0.22 + clampedSpeed * 0.62;
    const baseRate = tool === 'polish' ? 0.96 : (tool === 'brush' ? 0.92 : 0.90);
    const targetRate = baseRate + clampedSpeed * 0.28;

    this._scrubGain.gain.cancelScheduledValues(now);
    this._scrubGain.gain.setTargetAtTime(targetGain, now, 0.035);
    this._scrubSource.playbackRate.setTargetAtTime(targetRate, now, 0.045);

    if (this._scrubFilter) {
      const freq = tool === 'brush'
        ? 1400 + clampedSpeed * 2200
        : (tool === 'polish' ? 1800 + clampedSpeed * 2600 : 900 + clampedSpeed * 1500);
      this._scrubFilter.frequency.setTargetAtTime(freq, now, 0.04);
    }
    this._scrubActive = true;
  }

  _startScrubLoop(tool, sampleKey) {
    this._teardownScrubNodes();
    const resolved = this._resolveBuffer(sampleKey);
    if (!resolved || !this.ctx || !this.sfxGain) return;

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = resolved.buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(0, Math.random() * Math.max(0.05, resolved.buffer.duration * 0.4));

      this._scrubSource = src;
      this._scrubFilter = filter;
      this._scrubGain = gain;
      this._scrubTool = tool;
    } catch (_) {
      this._teardownScrubNodes();
    }
  }

  // Smooth 0.1s fade-out when stopping scrub or leaving relic area
  stopScrub() {
    if (!this._scrubActive && !this._scrubSource) return;
    this._scrubActive = false;
    if (!this.ctx || !this._scrubGain) {
      this._teardownScrubNodes();
      return;
    }
    const now = this.ctx.currentTime;
    const gainNode = this._scrubGain;
    const srcNode = this._scrubSource;
    const filterNode = this._scrubFilter;
    this._scrubSource = null;
    this._scrubGain = null;
    this._scrubFilter = null;
    this._scrubTool = null;

    try {
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now);
      gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.1);
      srcNode?.stop(now + 0.115);
      setTimeout(() => {
        try {
          srcNode?.disconnect();
          filterNode?.disconnect();
          gainNode?.disconnect();
        } catch (_) {}
      }, 140);
    } catch (_) {
      try {
        srcNode?.stop();
        srcNode?.disconnect();
        filterNode?.disconnect();
        gainNode?.disconnect();
      } catch (__) {}
    }
  }

  _teardownScrubNodes() {
    try {
      this._scrubSource?.stop();
      this._scrubSource?.disconnect();
      this._scrubFilter?.disconnect();
      this._scrubGain?.disconnect();
    } catch (_) {}
    this._scrubSource = null;
    this._scrubFilter = null;
    this._scrubGain = null;
    this._scrubTool = null;
    this._scrubActive = false;
  }

  // Named Foley triggers (100% sample-driven)
  playDoorBell() {
    this.init();
    this._playSample('sfx_door_bell', { gain: 0.78, rate: 1.0, jitter: 0.03 });
  }

  playPaddleRaise() {
    this.init();
    this._playSample('sfx_paddle_raise', { gain: 0.75, rate: 1.0, jitter: 0.05 });
  }

  playHeartbeat() {
    this.init();
    this._playSample('sfx_heartbeat', { gain: 0.82, rate: 1.0, jitter: 0.02 });
  }

  playLayerClear() {
    this.init();
    this._playSample('sfx_layer_clear', { gain: 0.88, rate: 1.0, jitter: 0.03 });
  }

  playQuarterDing(step = 1) {
    this.init();
    const s = Math.max(1, Math.min(4, Number(step) || 1));
    const rate = 0.92 + (s - 1) * 0.09;
    this._playSample('sfx_quarter_ding', { gain: 0.68, rate, jitter: 0.025 });
  }

  playGavel() {
    this.init();
    this._playSample('sfx_gavel', { gain: 0.95, rate: 1.0, jitter: 0.03 });
  }

  playShutter() {
    this.init();
    this._playSample('sfx_shutter', { gain: 0.75, rate: 1.0, jitter: 0.03 });
  }

  playStamp() {
    this.init();
    this._playSample('sfx_stamp', { gain: 0.92, rate: 1.0, jitter: 0.03 });
  }

  playLoupeReveal(pitch = 1.0) {
    this.init();
    const rate = Math.max(0.75, Math.min(1.5, Number(pitch) || 1.0));
    this._playSample('sfx_loupe', { gain: 0.82, rate, jitter: 0.03 });
  }

  playCoinTick(pitch = 1.0) {
    this.init();
    const rate = Math.max(0.75, Math.min(1.65, Number(pitch) || 1.0));
    this._playSample('sfx_coin_tick', { gain: 0.56, rate, jitter: 0.05 });
  }

  playCashRegister() {
    this.init();
    this._playSample('sfx_coin', { gain: 0.90, rate: 1.0, jitter: 0.03 });
  }

  playBuyerReaction(happy = true) {
    this.init();
    if (happy) {
      this._playSample('sfx_buyer_happy', { gain: 0.80, rate: 1.0, jitter: 0.04 });
    } else {
      this._playSample('sfx_buyer_annoyed', { gain: 0.80, rate: 1.0, jitter: 0.04 });
    }
  }

  playScratchGrit() {
    this.init();
    this._playSample('sfx_scratch_grit', { gain: 0.72, rate: 1.0, jitter: 0.05 });
  }

  playFanfare() {
    this.init();
    this._playSample('sfx_fanfare', { gain: 0.86, rate: 1.0, jitter: 0.02 });
  }

  playTarpOpen() {
    this.init();
    this._playSample('sfx_crate', { gain: 0.82, rate: 1.0, jitter: 0.04 });
  }

  playUiClick() {
    this.init();
    const variants = ['sfx_ui_click_1', 'sfx_ui_click_2', 'sfx_ui_click_3'];
    let idx = Math.floor(Math.random() * variants.length);
    if (idx === this._lastClickVariant) idx = (idx + 1) % variants.length;
    this._lastClickVariant = idx;
    this._playSample(variants[idx], { gain: 0.65, rate: 1.0, jitter: 0.05 });
  }

  playUiHover() {
    this.init();
    this._playSample('sfx_ui_hover', { gain: 0.24, rate: 1.0, jitter: 0.05 });
  }
}

export { V4AudioEngine as AudioEngine };
export const audioEngine = new V4AudioEngine();
