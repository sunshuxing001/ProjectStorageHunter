export const RELEASE_MODE = 'basic';
const SDK_FORCE_QA_ADS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ads') === '1';
export const SAVE_STORAGE_KEY = 'storage-hunter.v2.save';

export class CrazyGamesBridge {
  constructor() {
    this.sdk = null;
    this.available = false;
    this.adsDisabled = (RELEASE_MODE === 'basic' && !SDK_FORCE_QA_ADS);
    this.adPending = false;
    this.playing = false;
    this.platformMuted = false;
    this.sdkLocale = null;
    this._lastHappyTs = 0;
    this._onMuteChange = null;
    this._onGameLock = null;
  }

  bindListeners({ onMuteChange, onGameLock }) {
    this._onMuteChange = onMuteChange || null;
    this._onGameLock = onGameLock || null;
  }

  async init() {
    try {
      this.sdk = (typeof window !== 'undefined' && window.CrazyGames && window.CrazyGames.SDK) || null;
      if (!this.sdk) return false;
      await this.sdk.init();
      this.available = true;
      this.sdkLocale = this.sdk?.user?.systemInfo?.locale || null;
      this.sdk.game?.loadingStart?.();

      const applySettings = (settings) => {
        this.platformMuted = !!settings?.muteAudio;
        if (this._onMuteChange) this._onMuteChange(this.isEffectivelyMuted());
      };
      if (this.sdk.game?.settings) applySettings(this.sdk.game.settings);
      this.sdk.game?.addSettingsChangeListener?.(applySettings);

      if (this.sdk.environment === 'disabled') {
        this.adsDisabled = true;
      }
      return true;
    } catch (err) {
      this.available = false;
      return false;
    }
  }

  loadingStop() {
    try {
      this.sdk?.game?.loadingStop?.();
    } catch (_) {}
  }

  isEffectivelyMuted() {
    return !!(this.platformMuted || this.adPending || (typeof document !== 'undefined' && document.hidden));
  }

  gameplayStart() {
    if (this.playing || this.adPending) return;
    this.playing = true;
    try {
      if (this.available) this.sdk.game?.gameplayStart?.();
    } catch (_) {}
  }

  gameplayStop() {
    if (!this.playing) return;
    this.playing = false;
    try {
      if (this.available) this.sdk.game?.gameplayStop?.();
    } catch (_) {}
  }

  happytime() {
    const now = Date.now();
    if (now - this._lastHappyTs < 3000) return;
    this._lastHappyTs = now;
    try {
      if (this.available) this.sdk.game?.happytime?.();
    } catch (_) {}
  }

  saveData(jsonStr) {
    try {
      if (this.available && this.sdk?.data?.setItem) {
        this.sdk.data.setItem(SAVE_STORAGE_KEY, jsonStr);
      }
    } catch (_) {}
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, jsonStr);
    } catch (_) {}
  }

  loadData() {
    try {
      if (this.available && this.sdk?.data?.getItem) {
        const val = this.sdk.data.getItem(SAVE_STORAGE_KEY);
        if (val) return val;
      }
    } catch (_) {}
    try {
      return localStorage.getItem(SAVE_STORAGE_KEY);
    } catch (_) {
      return null;
    }
  }

  requestRewardedAd({ onStarted, onFinished, onError } = {}) {
    if (this.adPending) return Promise.resolve(false);
    if (!this.available || this.adsDisabled) {
      if (onError) onError({ code: 'adsDisabled' });
      return Promise.resolve(false);
    }
    this.adPending = true;
    this.gameplayStop();
    if (this._onGameLock) this._onGameLock(true);
    if (this._onMuteChange) this._onMuteChange(true);

    return new Promise((resolve) => {
      let settled = false;
      const done = (err) => {
        if (settled) return;
        settled = true;
        this.adPending = false;
        if (this._onGameLock) this._onGameLock(false);
        if (this._onMuteChange) this._onMuteChange(this.isEffectivelyMuted());
        if (err) {
          if (err.code === 'adsDisabled') this.adsDisabled = true;
          if (onError) onError(err);
          resolve(false);
        } else {
          if (onFinished) onFinished();
          resolve(true);
        }
      };

      try {
        const res = this.sdk.ad.requestAd('rewarded', {
          adStarted: () => {
            if (onStarted) onStarted();
          },
          adFinished: () => done(null),
          adError: (e) => done(e || { code: 'adError' })
        });
        if (res && typeof res.catch === 'function') res.catch(done);
      } catch (e) {
        done(e);
      }
    });
  }
}

export const crazyBridge = new CrazyGamesBridge();
