export const RELEASE_MODE = 'basic';
export const PLATFORM_TARGET = 'crazygames';
const SDK_FORCE_QA_ADS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ads') === '1';
export const SAVE_STORAGE_KEY = 'sh_v4_save_v1';

export class CrazyGamesBridge {
  constructor() {
    this.sdk = null;
    this.available = false;
    this.isReddit = (typeof window !== 'undefined' && window.__SH_PLATFORM__ === 'reddit');
    this.redditUser = null;
    this._remoteSaveCache = null;
    this._remoteHydrateFailed = false;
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
    this.stats = {
      loadingStart: 0,
      loadingStop: 0,
      gameplayStart: 0,
      gameplayStop: 0,
      happytime: 0,
      adRequests: 0
    };
  }

  bindListeners({ onMuteChange, onGameLock } = {}) {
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
    if (PLATFORM_TARGET === 'gamedistribution') {
      this._gdPendingRewardResolve = null;
      this._gdPendingPauseResolve = null;
      if (typeof window !== 'undefined') {
        window.__SH_GD_EVENT__ = (ev) => {
          const name = ev?.name;
          if (name === 'SDK_GAME_PAUSE') {
            this.platformMuted = true;
            this.gameplayStop();
            if (this._onGameLock) this._onGameLock(true);
            if (this._onMuteChange) this._onMuteChange(true);
          } else if (name === 'SDK_GAME_START') {
            this.platformMuted = false;
            if (this._onGameLock) this._onGameLock(false);
            if (this._onMuteChange) this._onMuteChange(this.isEffectivelyMuted());
            if (this._gdPendingPauseResolve) {
              const r = this._gdPendingPauseResolve;
              this._gdPendingPauseResolve = null;
              r(true);
            }
          } else if (name === 'SDK_REWARDED_WATCH_COMPLETE') {
            if (this._gdPendingRewardResolve) {
              const r = this._gdPendingRewardResolve;
              this._gdPendingRewardResolve = null;
              r(true);
            }
          }
        };
      }
      this.sdk = (typeof window !== 'undefined' && window.gdsdk) || null;
      this.available = Boolean(this.sdk);
      return this.available;
    }
    if (PLATFORM_TARGET === 'gamepix') {
      this.sdk = (typeof window !== 'undefined' && window.GamePix) || null;
      this.available = Boolean(this.sdk);
      try {
        this.sdk?.events?.on?.('pause', () => {
          this.platformMuted = true;
          this.gameplayStop();
          if (this._onGameLock) this._onGameLock(true);
          if (this._onMuteChange) this._onMuteChange(true);
        });
        this.sdk?.events?.on?.('resume', () => {
          this.platformMuted = false;
          if (this._onGameLock) this._onGameLock(false);
          if (this._onMuteChange) this._onMuteChange(this.isEffectivelyMuted());
        });
        this.sdkLocale = this.sdk?.lang?.() || null;
      } catch (_) {}
      return this.available;
    }
    if (PLATFORM_TARGET === 'gamemonetize') {
      this._gmPendingResolve = null;
      if (typeof window !== 'undefined') {
        window.__SH_GM_EVENT__ = (ev) => {
          const name = ev?.name;
          if (name === 'SDK_GAME_PAUSE') {
            this.platformMuted = true;
            this.gameplayStop();
            if (this._onGameLock) this._onGameLock(true);
            if (this._onMuteChange) this._onMuteChange(true);
          } else if (name === 'SDK_GAME_START') {
            this.platformMuted = false;
            if (this._onGameLock) this._onGameLock(false);
            if (this._onMuteChange) this._onMuteChange(this.isEffectivelyMuted());
            if (this._gmPendingResolve) {
              const r = this._gmPendingResolve;
              this._gmPendingResolve = null;
              r(true);
            }
          } else if (name === 'SDK_READY') {
            this.sdk = (typeof window !== 'undefined' && window.sdk) || this.sdk;
            this.available = Boolean(this.sdk);
          }
        };
      }
      this.midgameCooldownMs = 45000;
      this.minEpisodesForMidgame = 1;
      this.sdk = (typeof window !== 'undefined' && window.sdk) || null;
      this.available = Boolean(this.sdk);
      return this.available;
    }
    try {
      this.sdk = (typeof window !== 'undefined' && window.CrazyGames && window.CrazyGames.SDK) || null;
      if (!this.sdk) return false;
      await this.sdk.init();
      this.available = true;
      this.sdkLocale = this.sdk?.user?.systemInfo?.locale || null;
      this.loadingStart();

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
    } catch (_) {
      this.available = false;
      return false;
    }
  }

  loadingStart() {
    this.stats.loadingStart += 1;
    try {
      this.sdk?.game?.loadingStart?.();
    } catch (_) {}
  }

  loadingStop() {
    this.stats.loadingStop += 1;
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
            this.stats.gameplayStart += 1;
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
            this.stats.gameplayStop += 1;
            this.sdk.game.gameplayStop?.();
          }
        }
      } catch (_) {}
    }, Math.max(20, waitMs));
  }

  gameplayStart() {
    if (this.playing || this.adPending) return;
    this.playing = true;
    if (!this.available) {
      this.stats.gameplayStart += 1;
      return;
    }
    const now = Date.now();
    const wait = 1030 - (now - this._lastStartTs);
    if (wait > 0) {
      this._scheduleThrottleResync(wait);
      return;
    }
    this._lastStartTs = now;
    this._sdkLastSent = true;
    this.stats.gameplayStart += 1;
    try {
      this.sdk.game?.gameplayStart?.();
    } catch (_) {}
  }

  gameplayStop() {
    if (!this.playing) return;
    this.playing = false;
    if (!this.available) {
      this.stats.gameplayStop += 1;
      return;
    }
    const now = Date.now();
    const wait = 1030 - (now - this._lastStopTs);
    if (wait > 0) {
      this._scheduleThrottleResync(wait);
      return;
    }
    this._lastStopTs = now;
    this._sdkLastSent = false;
    this.stats.gameplayStop += 1;
    try {
      this.sdk.game?.gameplayStop?.();
    } catch (_) {}
  }

  happytime() {
    const now = Date.now();
    if (now - this._lastHappyTs < 3000) return;
    this._lastHappyTs = now;
    this.stats.happytime += 1;
    try {
      if (this.available) this.sdk.game?.happytime?.();
    } catch (_) {}
  }

  _computeSaveProgressRank(rawJson) {
    try {
      const obj = JSON.parse(rawJson);
      if (!obj || typeof obj !== 'object') return 0;
      const prestige = Math.max(0, Number(obj.prestigeTier) || 0);
      const gal = obj.gallery && typeof obj.gallery === 'object' ? Object.keys(obj.gallery).length : 0;
      const eps = Math.max(0, Number(obj.episodesCompleted) || 0);
      const upgSum = obj.upgrades && typeof obj.upgrades === 'object'
        ? Object.values(obj.upgrades).reduce((a, v) => a + Math.max(0, (Number(v) || 1) - 1), 0)
        : 0;
      return prestige * 1000000 + gal * 10000 + eps * 100 + upgSum * 10 + (Number(obj.cash) !== 600 ? 1 : 0);
    } catch (_) {
      return 0;
    }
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
      if (!res.ok) {
        this._remoteHydrateFailed = true;
        return false;
      }
      const data = await res.json();
      this._remoteHydrateFailed = false;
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
      this._remoteHydrateFailed = true;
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
          // Guard against overwriting an existing veteran Redis save after an initial GET timeout/5xx
          if (this._remoteHydrateFailed) {
            const checkRes = await fetch('/api/state', {
              method: 'GET',
              credentials: 'same-origin',
              cache: 'no-store'
            });
            if (!checkRes.ok) {
              continue;
            }
            const checkData = await checkRes.json();
            this._remoteHydrateFailed = false;
            if (checkData?.authenticated && typeof checkData.state === 'string' && checkData.state.length > 0) {
              const remoteRank = this._computeSaveProgressRank(checkData.state);
              const localRank = this._computeSaveProgressRank(payload);
              if (remoteRank > localRank) {
                this._remoteSaveCache = checkData.state;
                try { localStorage.setItem(SAVE_STORAGE_KEY, checkData.state); } catch (_) {}
                continue;
              }
            }
          }

          const bodyStr = JSON.stringify({ state: payload });
          // Browser Fetch spec rejects keepalive bodies >= 64 KiB; disable keepalive above 48 KB
          const useKeepalive = bodyStr.length < 49152;
          await fetch('/api/state', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: bodyStr,
            keepalive: useKeepalive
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
    this._remoteHydrateFailed = false;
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

  saveData(jsonStr, key = SAVE_STORAGE_KEY) {
    try {
      if (this.available && this.sdk?.data?.setItem) {
        this.sdk.data.setItem(key, jsonStr);
      }
    } catch (_) {}
    try {
      localStorage.setItem(key, jsonStr);
    } catch (_) {}
    if (this.isReddit && key === SAVE_STORAGE_KEY) {
      this._remoteSaveCache = jsonStr;
      this._enqueueRemoteSave(jsonStr);
    }
  }

  loadData(key = SAVE_STORAGE_KEY) {
    if (this.isReddit && key === SAVE_STORAGE_KEY && this._remoteSaveCache) {
      return this._remoteSaveCache;
    }
    try {
      if (this.available && this.sdk?.data?.getItem) {
        const val = this.sdk.data.getItem(key);
        if (val) return val;
      }
    } catch (_) {}
    try {
      return localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  removeData(key = SAVE_STORAGE_KEY) {
    try {
      if (this.available && this.sdk?.data?.removeItem) {
        this.sdk.data.removeItem(key);
      }
    } catch (_) {}
    try {
      localStorage.removeItem(key);
    } catch (_) {}
    if (this.isReddit && key === SAVE_STORAGE_KEY) {
      this._enqueueRemoteDelete();
    }
  }

  notifyEpisodeCompleted() {
    this._episodesSinceMidgame += 1;
  }

  _refreshPlatformSdkAvailability() {
    if (this.isReddit || typeof window === 'undefined') return this.available;
    if (PLATFORM_TARGET === 'gamedistribution') {
      this.sdk = window.gdsdk || this.sdk;
      this.available = Boolean(this.sdk);
    } else if (PLATFORM_TARGET === 'gamepix') {
      this.sdk = window.GamePix || this.sdk;
      this.available = Boolean(this.sdk);
    } else if (PLATFORM_TARGET === 'gamemonetize') {
      this.sdk = window.sdk || this.sdk;
      this.available = Boolean(this.sdk);
    }
    return this.available;
  }

  canShowMidgameAd(totalEpisodes = 0) {
    this._refreshPlatformSdkAvailability();
    if (!this.available || this.adsDisabled || this.adPending) return false;
    const minTotal = PLATFORM_TARGET === 'gamemonetize' ? 1 : 2;
    if (totalEpisodes < minTotal) return false;
    if (this._episodesSinceMidgame < this.minEpisodesForMidgame) return false;
    if (Date.now() - this._lastMidgameTs < this.midgameCooldownMs) return false;
    return true;
  }

  requestMidgameAd({ onStarted, onFinished } = {}) {
    this._refreshPlatformSdkAvailability();
    if (this.adPending || !this.available || this.adsDisabled) {
      if (onFinished) onFinished();
      return Promise.resolve(false);
    }
    this.adPending = true;
    this.stats.adRequests += 1;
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
        if (PLATFORM_TARGET === 'gamedistribution') {
          const gd = (typeof window !== 'undefined' && window.gdsdk) || this.sdk;
          if (!gd?.showAd) { done({ code: 'sdkMissing' }); return; }
          if (onStarted) onStarted();
          const p = gd.showAd('interstitial');
          if (p && typeof p.then === 'function') {
            p.then(() => done(null)).catch((e) => done(e || { code: 'adError' }));
          } else {
            done(null);
          }
          return;
        }
        if (PLATFORM_TARGET === 'gamepix') {
          const gpx = (typeof window !== 'undefined' && window.GamePix) || this.sdk;
          if (!gpx?.interstitialAd) { done({ code: 'sdkMissing' }); return; }
          if (onStarted) onStarted();
          gpx.interstitialAd().then(() => done(null)).catch((e) => done(e || { code: 'adError' }));
          return;
        }
        if (PLATFORM_TARGET === 'gamemonetize') {
          const gm = (typeof window !== 'undefined' && window.sdk) || this.sdk;
          if (!gm?.showBanner) { done({ code: 'sdkMissing' }); return; }
          if (onStarted) onStarted();
          let safety = setTimeout(() => {
            this._gmPendingResolve = null;
            done(null);
          }, 12000);
          this._gmPendingResolve = () => {
            clearTimeout(safety);
            done(null);
          };
          gm.showBanner();
          return;
        }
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
    this._refreshPlatformSdkAvailability();
    if (this.adPending) return Promise.resolve(false);
    if (!this.available || this.adsDisabled) {
      if (onError) onError({ code: 'adsDisabled' });
      return Promise.resolve(false);
    }
    this.adPending = true;
    this.stats.adRequests += 1;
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
        if (PLATFORM_TARGET === 'gamedistribution') {
          const gd = (typeof window !== 'undefined' && window.gdsdk) || this.sdk;
          if (!gd?.showAd) { done({ code: 'sdkMissing' }); return; }
          if (onStarted) onStarted();
          let rewardEarned = false;
          this._gdPendingRewardResolve = () => { rewardEarned = true; };
          const pre = typeof gd.preloadAd === 'function' ? gd.preloadAd('rewarded') : Promise.resolve();
          Promise.resolve(pre)
            .then(() => gd.showAd('rewarded'))
            .then(() => {
              this._gdPendingRewardResolve = null;
              done(rewardEarned ? null : { code: 'skipped' });
            })
            .catch((e) => {
              this._gdPendingRewardResolve = null;
              done(e || { code: 'adError' });
            });
          return;
        }
        if (PLATFORM_TARGET === 'gamepix') {
          const gpx = (typeof window !== 'undefined' && window.GamePix) || this.sdk;
          if (!gpx?.rewardAd) { done({ code: 'sdkMissing' }); return; }
          if (onStarted) onStarted();
          gpx.rewardAd()
            .then((res) => done(res && res.success ? null : { code: 'skipped' }))
            .catch((e) => done(e || { code: 'adError' }));
          return;
        }
        if (PLATFORM_TARGET === 'gamemonetize') {
          const gm = (typeof window !== 'undefined' && window.sdk) || this.sdk;
          if (!gm?.showBanner) { done({ code: 'sdkMissing' }); return; }
          if (onStarted) onStarted();
          let safety = setTimeout(() => {
            this._gmPendingResolve = null;
            done(null);
          }, 15000);
          this._gmPendingResolve = () => {
            clearTimeout(safety);
            done(null);
          };
          gm.showBanner();
          return;
        }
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
