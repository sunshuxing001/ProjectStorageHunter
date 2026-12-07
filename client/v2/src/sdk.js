export const RELEASE_MODE = 'basic';
const SDK_FORCE_QA_ADS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ads') === '1';
export const SAVE_STORAGE_KEY = 'storage-hunter.v2.save';

export class CrazyGamesBridge {
  constructor() {
    this.sdk = null;
    this.available = false;
    this.isReddit = (typeof window !== 'undefined' && window.__SH_PLATFORM__ === 'reddit');
    this.redditUser = null;
    this._remoteSaveCache = null;
    this._remoteOpChain = Promise.resolve();
    this._pendingSavePayload = null;
    this._remoteFlushScheduled = false;
    this.adsDisabled = (RELEASE_MODE === 'basic' && !SDK_FORCE_QA_ADS);
    this.adPending = false;
    this.playing = false;
    this.platformMuted = false;
    this.sdkLocale = null;
    this._lastHappyTs = 0;
    this._lastStartTs = 0;
    this._lastStopTs = 0;
    this._sdkLastSent = null;
    this._resyncTimer = null;
    this._onMuteChange = null;
    this._onGameLock = null;
    this._lastMidgameTs = Date.now();
    this._episodesSinceMidgame = 0;
    this.midgameCooldownMs = 180000;
    this.minEpisodesForMidgame = 3;
  }

  bindListeners({ onMuteChange, onGameLock }) {
    this._onMuteChange = onMuteChange || null;
    this._onGameLock = onGameLock || null;
  }

  async init() {
    if (this.isReddit) {
      this.adsDisabled = true;
      this.available = false;
      await this._hydrateRemoteSave();
      return true;
    }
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

  _scheduleThrottleResync(waitMs = 1040) {
    if (this._resyncTimer) clearTimeout(this._resyncTimer);
    this._resyncTimer = setTimeout(() => {
      this._resyncTimer = null;
      if (!this.available || !this.sdk?.game) return;
      const now = Date.now();
      try {
        if (this.playing && !this.adPending) {
          if (now - this._lastStartTs < 1020) {
            this._scheduleThrottleResync(1040 - (now - this._lastStartTs));
            return;
          }
          if (this._sdkLastSent !== true) {
            this._lastStartTs = now;
            this._sdkLastSent = true;
            this.sdk.game.gameplayStart?.();
          }
        } else {
          if (now - this._lastStopTs < 1020) {
            this._scheduleThrottleResync(1040 - (now - this._lastStopTs));
            return;
          }
          if (this._sdkLastSent !== false) {
            this._lastStopTs = now;
            this._sdkLastSent = false;
            this.sdk.game.gameplayStop?.();
          }
        }
      } catch (_) {}
    }, Math.max(20, waitMs));
  }

  gameplayStart() {
    if (this.playing || this.adPending) return;
    this.playing = true;
    if (!this.available) return;
    const now = Date.now();
    const wait = 1030 - (now - this._lastStartTs);
    if (wait > 0) {
      this._scheduleThrottleResync(wait);
      return;
    }
    this._lastStartTs = now;
    this._sdkLastSent = true;
    try {
      this.sdk.game?.gameplayStart?.();
    } catch (_) {}
  }

  gameplayStop() {
    if (!this.playing) return;
    this.playing = false;
    if (!this.available) return;
    const now = Date.now();
    const wait = 1030 - (now - this._lastStopTs);
    if (wait > 0) {
      this._scheduleThrottleResync(wait);
      return;
    }
    this._lastStopTs = now;
    this._sdkLastSent = false;
    try {
      this.sdk.game?.gameplayStop?.();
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

  async _hydrateRemoteSave() {
    if (typeof fetch !== 'function') return false;
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
    try {
      const res = await fetch('/api/state', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (data && data.authenticated) {
        this.redditUser = {
          userId: data.userId || null,
          username: data.username || null
        };
        if (typeof data.state === 'string' && data.state.length > 0) {
          this._remoteSaveCache = data.state;
          try {
            localStorage.setItem(SAVE_STORAGE_KEY, data.state);
          } catch (_) {}
        } else {
          try {
            const localRaw = localStorage.getItem(SAVE_STORAGE_KEY);
            if (typeof localRaw === 'string' && localRaw.length > 0) {
              this._remoteSaveCache = localRaw;
              this._enqueueRemoteSave(localRaw);
            }
          } catch (_) {}
        }
      } else {
        this.redditUser = null;
      }
      return true;
    } catch (_) {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  _enqueueRemoteSave(jsonStr) {
    if (!this.isReddit || typeof fetch !== 'function') return;
    this._pendingSavePayload = String(jsonStr);
    if (this._remoteFlushScheduled) return;
    this._remoteFlushScheduled = true;
    this._remoteOpChain = this._remoteOpChain.then(async () => {
      while (this._pendingSavePayload !== null) {
        const payload = this._pendingSavePayload;
        this._pendingSavePayload = null;
        try {
          await fetch('/api/state', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state: payload }),
            keepalive: true
          });
        } catch (_) {}
      }
      this._remoteFlushScheduled = false;
    }).catch(() => {
      this._remoteFlushScheduled = false;
    });
  }

  _enqueueRemoteDelete() {
    this._remoteSaveCache = null;
    this._pendingSavePayload = null;
    if (!this.isReddit || typeof fetch !== 'function') return;
    this._remoteOpChain = this._remoteOpChain.then(async () => {
      try {
        await fetch('/api/state', {
          method: 'DELETE',
          credentials: 'same-origin',
          keepalive: true
        });
      } catch (_) {}
    }).catch(() => {});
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
    if (this.isReddit) {
      this._remoteSaveCache = jsonStr;
      this._enqueueRemoteSave(jsonStr);
    }
  }

  loadData() {
    if (this.isReddit && this._remoteSaveCache) {
      return this._remoteSaveCache;
    }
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

  removeData() {
    try {
      if (this.available && this.sdk?.data?.removeItem) {
        this.sdk.data.removeItem(SAVE_STORAGE_KEY);
      }
    } catch (_) {}
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch (_) {}
    if (this.isReddit) {
      this._enqueueRemoteDelete();
    }
  }

  notifyEpisodeCompleted() {
    this._episodesSinceMidgame += 1;
  }

  canShowMidgameAd(totalEpisodes = 0) {
    if (!this.available || this.adsDisabled || this.adPending) return false;
    if (totalEpisodes < 2) return false;
    if (this._episodesSinceMidgame < this.minEpisodesForMidgame) return false;
    if (Date.now() - this._lastMidgameTs < this.midgameCooldownMs) return false;
    return true;
  }

  requestMidgameAd({ onStarted, onFinished } = {}) {
    if (this.adPending || !this.available || this.adsDisabled) {
      if (onFinished) onFinished();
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
        this._lastMidgameTs = Date.now();
        this._episodesSinceMidgame = 0;
        if (this._onGameLock) this._onGameLock(false);
        if (this._onMuteChange) this._onMuteChange(this.isEffectivelyMuted());
        if (err && err.code === 'adsDisabled') this.adsDisabled = true;
        if (onFinished) onFinished();
        resolve(!err);
      };

      try {
        const res = this.sdk.ad.requestAd('midgame', {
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
          this._lastMidgameTs = Date.now();
          this._episodesSinceMidgame = 0;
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
