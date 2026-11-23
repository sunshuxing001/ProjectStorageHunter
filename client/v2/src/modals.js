import { CATALOG_V2 } from './catalog_data.js';
import { getAssetUrlByKey, getRelicImageUrl, isRelicSidewaysFlatlay } from './assets.js';
import { iconSvg } from './icons.js';
import { t, pickText } from './i18n.js';
import { audioEngine } from './audio.js';
import { crazyBridge } from './sdk.js';
import { getAlignmentSummary } from './extensions.js';
import { mountGalleryPromenade, stopGalleryPromenade } from './gallery_visitors.js';
import {
  gameState,
  STATE_TOOL_UPGRADE_COSTS,
  STATE_SHOP_UPGRADE_COSTS,
  getTotalRelicCount,
  getGalleryCount,
  getCompletedWingIds,
  getRelicRoyalty,
  getTotalGalleryRoyaltyPerRound,
  getCheapestUnlockedStartBid,
  toggleShowcaseRelic,
  pruneCuratedShowcase,
  getShowcaseSynergy,
  ensureCommissionsPopulated,
  getContractSwapCost,
  refreshCommissionSlot,
  getCharterCost,
  saveStateNow,
  scheduleSave
} from './state.js';

let modalsHooks = {
  onHudUpdate: () => {},
  onSyncGameplay: () => {},
  onChapterSelect: () => {}
};

export function configureModalHooks(hooks) {
  modalsHooks = { ...modalsHooks, ...hooks };
}

let noticeTimer = null;
export function clearTransientFeedback() {
  if (noticeTimer) {
    clearTimeout(noticeTimer);
    noticeTimer = null;
  }
  const toast = document.getElementById('toast-notice');
  if (toast) {
    toast.classList.remove('show');
    toast.textContent = '';
  }
  const fxLayer = document.getElementById('fx-float-layer');
  if (fxLayer) fxLayer.innerHTML = '';
}

export function showNotice(msg, kind = 'info') {
  const el = document.getElementById('toast-notice');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast-notice show kind-${kind}`;
  if (noticeTimer) clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 3000);
}

export function spawnMoneyFloat(delta, anchorEl = null) {
  if (!Number.isFinite(delta) || delta === 0) return;
  const layer = document.getElementById('fx-float-layer');
  if (!layer) return;
  let x = window.innerWidth * 0.5;
  let y = window.innerHeight * 0.45;
  if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
    const r = anchorEl.getBoundingClientRect();
    if (r.width > 0 || r.height > 0) {
      if (anchorEl.id === 'act3-offer-val') {
        x = Math.min(window.innerWidth - 70, r.right + 56);
        y = Math.max(24, r.top + 8);
      } else {
        x = r.left + r.width * 0.5;
        y = Math.max(24, r.top - 22);
      }
    }
  }
  const el = document.createElement('div');
  el.className = `float-money ${delta > 0 ? 'gain' : 'loss'}`;
  el.textContent = `${delta > 0 ? '+' : '-'}$${Math.abs(Math.round(delta)).toLocaleString()}`;
  el.style.left = `${Math.max(50, Math.min(window.innerWidth - 50, x))}px`;
  el.style.top = `${Math.max(40, Math.min(window.innerHeight - 40, y))}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function isAnyModalOpen() {
  return !!(
    document.querySelector('.modal-backdrop.active') ||
    document.getElementById('hud-menu-details')?.hasAttribute('open')
  );
}

function closeHudMenuDropdown() {
  document.getElementById('hud-menu-details')?.removeAttribute('open');
}

export function closeAllModals() {
  stopGalleryPromenade();
  document.querySelectorAll('.modal-backdrop.active').forEach((el) => el.classList.remove('active'));
  closeHudMenuDropdown();
  modalsHooks.onSyncGameplay();
}

export function renderGalleryModal() {
  const modal = document.getElementById('modal-gallery');
  if (!modal) return;
  pruneCuratedShowcase();
  const count = getGalleryCount();
  const maxRelics = getTotalRelicCount();
  const completedWings = new Set(getCompletedWingIds());
  const royaltyPerRound = getTotalGalleryRoyaltyPerRound();
  const synergy = getShowcaseSynergy();

  document.getElementById('gallery-modal-title').textContent = t('modal.gallery_title', { n: count, max: maxRelics });
  document.getElementById('gallery-modal-sub').textContent =
    `${t('modal.gallery_sub')} (+$${royaltyPerRound.toLocaleString()}${t('common.per_lot')})`;

  const showcaseBox = document.getElementById('gallery-showcase-box');
  if (showcaseBox) {
    const galleryBg = getAssetUrlByKey('scene_gallery');
    if (galleryBg) {
      showcaseBox.style.backgroundImage = `linear-gradient(180deg, rgba(16, 11, 8, 0.54), rgba(16, 11, 8, 0.88)), url("${galleryBg}")`;
      showcaseBox.style.backgroundSize = 'cover';
      showcaseBox.style.backgroundPosition = 'center';
    }
    const unfeaturedOwned = Object.keys(gameState.gallery)
      .filter((k) => !gameState.curatedShowcase.includes(k))
      .sort((a, b) => (gameState.gallery[b]?.value || 0) - (gameState.gallery[a]?.value || 0));
    const slots = [0, 1, 2]
      .map((idx) => {
        const rk = gameState.curatedShowcase[idx];
        const relic = rk ? CATALOG_V2.relics[rk] : null;
        if (!relic) {
          return `
            <button type="button" class="showcase-pedestal empty ${unfeaturedOwned.length ? 'can-place' : ''}" data-empty-pedestal="${idx}">
              ${iconSvg('pedestal')}
              <span>${t('modal.showcase_empty')}</span>
              <small class="showcase-ped-hint">${unfeaturedOwned.length ? t('modal.showcase_empty_click') : t('modal.showcase_empty_hint')}</small>
            </button>
          `;
        }
        const rotCls = isRelicSidewaysFlatlay(rk) ? 'relic-upright-rot' : '';
        return `
          <div class="showcase-pedestal filled">
            <img class="${rotCls}" src="${getRelicImageUrl(rk)}" alt="${pickText(relic.titles)}" />
            <div class="showcase-ped-name">${pickText(relic.titles)}</div>
            <button type="button" class="btn-mini-consign" data-feature-key="${rk}">${t('modal.showcase_remove')}</button>
          </div>
        `;
      })
      .join('');
    const synLine =
      synergy.bonusPct > 0
        ? `<div class="showcase-syn-pill">${iconSvg('compass')} ${t('modal.showcase_synergy_active', { desc: `+${synergy.bonusPct}%` })}</div>`
        : '';
    const vaultCash = gameState.ext?.ticketBoxCash || 0;
    const vaultHtml = vaultCash > 0 ? `
      <div class="ticket-vault-banner">
        <span>${iconSvg('coin')} ${t('modal.ticket_vault_label', { amt: vaultCash.toLocaleString() })}</span>
        <div class="ticket-vault-btns">
          <button type="button" id="btn-claim-tickets" class="btn-secondary-slate">${t('modal.ticket_claim_1x', { amt: vaultCash.toLocaleString() })}</button>
          ${!crazyBridge.adsDisabled ? `<button type="button" id="btn-claim-tickets-ad" class="btn-primary-brass">${iconSvg('video')} ${t('modal.ticket_claim_2x_ad', { amt: (vaultCash * 2).toLocaleString() })}</button>` : ''}
        </div>
      </div>
    ` : '';
    showcaseBox.innerHTML = `
      ${vaultHtml}
      <div class="showcase-head">
        <div>
          <strong>${iconSvg('pedestal')} ${t('modal.showcase_title')}</strong>
          <div class="modal-sub">${t('modal.showcase_sub')}</div>
        </div>
        ${synLine}
      </div>
      <div class="showcase-grid">${slots}</div>
      <div class="gallery-promenade" aria-hidden="true">
        <canvas id="gallery-visitors-canvas" class="gallery-visitors-canvas"></canvas>
      </div>
    `;
    document.getElementById('btn-claim-tickets')?.addEventListener('click', () => claimTicketVault(false));
    document.getElementById('btn-claim-tickets-ad')?.addEventListener('click', () => claimTicketVault(true));
    showcaseBox.querySelectorAll('[data-feature-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleShowcaseRelic(btn.getAttribute('data-feature-key'));
        saveStateNow();
        modalsHooks.onHudUpdate();
        renderGalleryModal();
      });
    });
    showcaseBox.querySelectorAll('[data-empty-pedestal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (unfeaturedOwned.length > 0) {
          const rk = unfeaturedOwned[0];
          toggleShowcaseRelic(rk);
          audioEngine.playTone(740, 0.08, 'sine', 0.12);
          saveStateNow();
          modalsHooks.onHudUpdate();
          renderGalleryModal();
          const title = CATALOG_V2.relics[rk] ? pickText(CATALOG_V2.relics[rk].titles) : rk;
          showNotice(t('modal.showcase_placed_toast', { title }), 'success');
        } else {
          showNotice(t('modal.showcase_need_relic_toast'), 'info');
        }
      });
    });
    const promCanvas = document.getElementById('gallery-visitors-canvas');
    if (promCanvas && modal.classList.contains('active')) {
      mountGalleryPromenade(promCanvas);
    }
  }

  const featuredSet = new Set(gameState.curatedShowcase);
  const body = document.getElementById('gallery-wings-list');
  body.innerHTML = CATALOG_V2.districts
    .map((dist) => {
      const wingDone = completedWings.has(dist.id);
      const wingTotal = dist.relicKeys.length || 5;
      const cards = dist.relicKeys
        .map((rk) => {
          const relic = CATALOG_V2.relics[rk];
          if (!relic) return '';
          const owned = gameState.gallery[rk];
          const royalty = owned ? getRelicRoyalty(rk) : 0;
          const sellVal = owned ? Math.max(50, Math.round(owned.value * 0.85)) : 0;
          const isFeat = featuredSet.has(rk);
          const rotCls = isRelicSidewaysFlatlay(rk) ? 'relic-upright-rot' : '';
          return `
            <div class="gallery-slot ${owned ? 'owned' : 'empty'} ${isFeat ? 'featured' : ''}">
              <div class="gallery-slot-thumb">
                <img class="${rotCls}" src="${getRelicImageUrl(rk)}" alt="${pickText(relic.titles)}" />
                ${owned ? `<span class="grade-pill g-${owned.grade.toLowerCase()}">${owned.grade}</span>` : ''}
              </div>
              <div class="gallery-slot-meta">
                <div class="gallery-slot-name">${pickText(relic.titles)}</div>
                ${
                  owned
                    ? `<div class="gallery-slot-stats">+$${royalty.toLocaleString()}${t('common.per_lot')} · $${owned.value.toLocaleString()}</div>
                       <div class="gallery-slot-btns">
                         <button type="button" class="btn-mini-feature ${isFeat ? 'active' : ''}" data-toggle-feature="${rk}">${isFeat ? t('modal.showcase_remove') : t('modal.showcase_add')}</button>
                         <button type="button" class="btn-mini-consign" data-consign-key="${rk}">${t('modal.gallery_sell', { amt: sellVal.toLocaleString() })}</button>
                       </div>`
                    : `<div class="gallery-slot-empty">—</div>`
                }
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <section class="gallery-wing ${wingDone ? 'wing-complete' : ''}">
          <header class="gallery-wing-head">
            <span class="wing-badge" style="color:${dist.accent}">${pickText(dist.wingMeta)}</span>
            <span class="wing-progress">${dist.relicKeys.filter((k) => !!gameState.gallery[k]).length}/${wingTotal} ${wingDone ? t('modal.wing_set_bonus') : ''}</span>
          </header>
          <div class="gallery-wing-grid">${cards}</div>
        </section>
      `;
    })
    .join('');

  body.querySelectorAll('[data-toggle-feature]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleShowcaseRelic(btn.getAttribute('data-toggle-feature'));
      audioEngine.playTone(740, 0.08, 'sine', 0.12);
      saveStateNow();
      modalsHooks.onHudUpdate();
      renderGalleryModal();
    });
  });

  body.querySelectorAll('[data-consign-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-consign-key');
      consignGalleryRelic(key, btn);
    });
  });
}

export function claimTicketVault(useAd = false) {
  const raw = gameState.ext?.ticketBoxCash || 0;
  if (raw <= 0) return;
  const applyClaim = (mult) => {
    const gain = Math.round(raw * mult);
    gameState.ext.ticketBoxCash = 0;
    gameState.cash += gain;
    audioEngine.playCoin();
    spawnMoneyFloat(gain, document.getElementById('hud-cash-pill'));
    saveStateNow();
    modalsHooks.onHudUpdate();
    renderGalleryModal();
  };
  if (useAd && !crazyBridge.adsDisabled) {
    crazyBridge.requestRewardedAd({ onFinished: () => applyClaim(2) });
  } else {
    applyClaim(1);
  }
}

export function openGalleryModal() {
  clearTransientFeedback();
  closeHudMenuDropdown();
  document.getElementById('modal-gallery')?.classList.add('active');
  renderGalleryModal();
  modalsHooks.onSyncGameplay();
}

function consignGalleryRelic(key, anchorEl) {
  const owned = gameState.gallery[key];
  if (!owned) return;
  const sellVal = Math.max(50, Math.round(owned.value * 0.85));
  delete gameState.gallery[key];
  pruneCuratedShowcase();
  gameState.cash += sellVal;
  audioEngine.playCoin();
  spawnMoneyFloat(sellVal, anchorEl);
  saveStateNow();
  modalsHooks.onHudUpdate();
  renderGalleryModal();
}

export function renderContractsModal() {
  const modal = document.getElementById('modal-contracts');
  if (!modal) return;
  ensureCommissionsPopulated();

  const img = document.getElementById('contracts-inspector-img');
  if (img && !img.src) img.src = getAssetUrlByKey('char_inspector_lin');
  document.getElementById('contracts-modal-title').textContent = t('modal.contracts_title');
  document.getElementById('contracts-inspector-sub').textContent = t('modal.contracts_inspector');
  document.getElementById('contracts-seals-pill').textContent = t('modal.contracts_seals', {
    n: gameState.guildSeals || 0
  });

  const byId = Object.fromEntries((CATALOG_V2.commissionTemplates || []).map((tpl) => [tpl.id, tpl]));
  const swapCost = getContractSwapCost();
  const listEl = document.getElementById('contracts-list');
  if (listEl) {
    listEl.innerHTML = gameState.commissions
      .map((c, idx) => {
        const tpl = byId[c.templateId];
        if (!tpl) return '';
        const pct = Math.min(100, Math.round((c.progress / Math.max(1, c.targetCount)) * 100));
        return `
          <div class="contract-card">
            <div class="contract-meta">
              <div class="contract-title">${iconSvg('scroll')} ${c.isDaily ? `<span class="daily-bounty-pill">${t('act1.daily_tag')}</span>` : ''}${pickText(tpl.title)} <strong>(${c.progress}/${c.targetCount})</strong></div>
              <div class="contract-desc">${pickText(tpl.desc)}</div>
              <div class="meter-bar"><div class="fill polish" style="width:${pct}%"></div></div>
            </div>
            <div class="contract-actions">
              <div class="contract-reward">${t('modal.contract_reward', { cash: (c.rewardCash || 0).toLocaleString(), seals: c.rewardSeals || 1 })}</div>
              <button type="button" class="btn-secondary-slate btn-mini-swap" data-swap-contract="${idx}" ${gameState.cash < swapCost ? 'disabled' : ''}>
                ${t('modal.contract_refresh', { cost: swapCost.toLocaleString() })}
              </button>
              ${!crazyBridge.adsDisabled ? `<button type="button" class="btn-primary-indigo btn-mini-swap" data-swap-contract-ad="${idx}">${iconSvg('video')} ${t('modal.contract_refresh_ad')}</button>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-swap-contract]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const idx = Number(btn.getAttribute('data-swap-contract'));
        const cost = getContractSwapCost();
        if (gameState.cash < cost) return;
        if (refreshCommissionSlot(idx)) {
          gameState.cash -= cost;
          audioEngine.playTone(620, 0.08, 'triangle', 0.12);
          spawnMoneyFloat(-cost, e.currentTarget);
          saveStateNow();
          modalsHooks.onHudUpdate();
          renderContractsModal();
        }
      });
    });

    listEl.querySelectorAll('[data-swap-contract-ad]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-swap-contract-ad'));
        crazyBridge.requestRewardedAd({
          onFinished: () => {
            if (refreshCommissionSlot(idx)) {
              audioEngine.playTone(620, 0.08, 'triangle', 0.12);
              saveStateNow();
              modalsHooks.onHudUpdate();
              renderContractsModal();
            }
          }
        });
      });
    });
  }

  const alignEl = document.getElementById('contracts-alignment-box');
  if (alignEl) {
    const al = getAlignmentSummary(gameState.ext);
    alignEl.innerHTML = `
      <div class="align-head">${t('modal.alignment_title')}</div>
      <div class="align-labels">
        <span class="pos">${t('modal.alignment_orthodox', { n: al.orthodox })}</span>
        <span class="neg">${t('modal.alignment_syndicate', { n: al.syndicate })}</span>
      </div>
      <div class="align-bar">
        <div class="align-orth" style="width:${al.orthodoxPct}%"></div>
        <div class="align-synd" style="width:${al.syndicatePct}%"></div>
      </div>
    `;
  }

  const prestigeEl = document.getElementById('contracts-prestige-box');
  if (prestigeEl) {
    const tier = gameState.ext?.prestigeTier || 0;
    const cost = getCharterCost();
    prestigeEl.innerHTML = `
      <div class="upgrade-card">
        <div class="upgrade-ico">${iconSvg('flame')}</div>
        <div class="upgrade-info">
          <h4>${t('modal.prestige_title', { tier })}</h4>
          <p>${t('modal.prestige_desc')}</p>
        </div>
        <button type="button" id="btn-buy-prestige-charter" class="btn-primary-brass" ${gameState.cash < cost ? 'disabled' : ''}>
          ${t('modal.prestige_btn', { cost: cost.toLocaleString() })}
        </button>
      </div>
    `;
    document.getElementById('btn-buy-prestige-charter')?.addEventListener('click', (e) => {
      const charterCost = getCharterCost();
      if (gameState.cash < charterCost) return;
      gameState.cash -= charterCost;
      gameState.ext.prestigeTier = (gameState.ext?.prestigeTier || 0) + 1;
      audioEngine.playFanfare();
      spawnMoneyFloat(-charterCost, e.currentTarget);
      saveStateNow();
      modalsHooks.onHudUpdate();
      renderContractsModal();
    });
  }
}

export function openContractsModal() {
  clearTransientFeedback();
  closeHudMenuDropdown();
  renderContractsModal();
  document.getElementById('modal-contracts')?.classList.add('active');
  modalsHooks.onSyncGameplay();
}

export function renderShopModal() {
  const modal = document.getElementById('modal-shop');
  if (!modal) return;
  document.getElementById('shop-modal-title').textContent = t('modal.shop_title');

  const toolCost = STATE_TOOL_UPGRADE_COSTS[gameState.toolTier];
  const shopCost = STATE_SHOP_UPGRADE_COSTS[gameState.shopTier];
  const showCharter = gameState.toolTier >= 4 || gameState.shopTier >= 4 || gameState.cash >= 60000;
  const pTier = gameState.ext?.prestigeTier || 0;
  const pCost = getCharterCost();

  const list = document.getElementById('shop-upgrades-list');
  list.innerHTML = `
    <div class="upgrade-card">
      <div class="upgrade-ico">${iconSvg('brush')}</div>
      <div class="upgrade-info">
        <h4>${t('modal.tool_tier', { lv: gameState.toolTier })}</h4>
        <p>${t('modal.tool_desc')}</p>
      </div>
      <button type="button" id="btn-upgrade-tool" class="btn-primary-brass" ${!toolCost || gameState.cash < toolCost ? 'disabled' : ''}>
        ${toolCost ? t('modal.upgrade_btn', { cost: toolCost.toLocaleString() }) : t('modal.maxed')}
      </button>
    </div>
    <div class="upgrade-card">
      <div class="upgrade-ico">${iconSvg('shop')}</div>
      <div class="upgrade-info">
        <h4>${t('modal.shop_tier', { lv: gameState.shopTier })}</h4>
        <p>${t('modal.shop_desc')}</p>
      </div>
      <button type="button" id="btn-upgrade-shop" class="btn-primary-brass" ${!shopCost || gameState.cash < shopCost ? 'disabled' : ''}>
        ${shopCost ? t('modal.upgrade_btn', { cost: shopCost.toLocaleString() }) : t('modal.maxed')}
      </button>
    </div>
    ${showCharter ? `
    <div class="upgrade-card">
      <div class="upgrade-ico">${iconSvg('flame')}</div>
      <div class="upgrade-info">
        <h4>${t('modal.prestige_title', { tier: pTier })}</h4>
        <p>${t('modal.prestige_desc')}</p>
      </div>
      <button type="button" id="btn-shop-buy-charter" class="btn-primary-brass" ${gameState.cash < pCost ? 'disabled' : ''}>
        ${t('modal.prestige_btn', { cost: pCost.toLocaleString() })}
      </button>
    </div>` : ''}
  `;

  document.getElementById('btn-shop-buy-charter')?.addEventListener('click', (e) => {
    const charterCost = getCharterCost();
    if (gameState.cash < charterCost) return;
    gameState.cash -= charterCost;
    gameState.ext.prestigeTier = (gameState.ext?.prestigeTier || 0) + 1;
    audioEngine.playFanfare();
    spawnMoneyFloat(-charterCost, e.currentTarget);
    saveStateNow();
    modalsHooks.onHudUpdate();
    renderShopModal();
  });

  document.getElementById('btn-upgrade-tool')?.addEventListener('click', (e) => {
    const cost = STATE_TOOL_UPGRADE_COSTS[gameState.toolTier];
    if (!cost || gameState.cash < cost) return;
    gameState.cash -= cost;
    gameState.toolTier += 1;
    audioEngine.playCoin();
    spawnMoneyFloat(-cost, e.currentTarget);
    saveStateNow();
    modalsHooks.onHudUpdate();
    renderShopModal();
  });

  document.getElementById('btn-upgrade-shop')?.addEventListener('click', (e) => {
    const cost = STATE_SHOP_UPGRADE_COSTS[gameState.shopTier];
    if (!cost || gameState.cash < cost) return;
    gameState.cash -= cost;
    gameState.shopTier += 1;
    audioEngine.playCoin();
    spawnMoneyFloat(-cost, e.currentTarget);
    saveStateNow();
    modalsHooks.onHudUpdate();
    renderShopModal();
  });
}

export function openShopModal() {
  clearTransientFeedback();
  closeHudMenuDropdown();
  renderShopModal();
  document.getElementById('modal-shop')?.classList.add('active');
  modalsHooks.onSyncGameplay();
}

export function checkAndShowBailout() {
  if (gameState.act !== 'act1') return false;
  if (gameState.episode && gameState.episode.winningCost > 0) return false;
  const minBid = getCheapestUnlockedStartBid();
  if (gameState.cash >= minBid) return false;
  if (getGalleryCount() > 0) {
    openGalleryModal();
    return true;
  }
  const modal = document.getElementById('modal-bailout');
  if (!modal) return false;
  closeHudMenuDropdown();
  document.getElementById('bailout-title').textContent = t('bailout.title');
  document.getElementById('bailout-body').textContent = t('bailout.body');
  document.getElementById('btn-claim-bailout').textContent = t('bailout.btn');
  const adBtn = document.getElementById('btn-claim-bailout-ad');
  if (adBtn) {
    adBtn.hidden = crazyBridge.adsDisabled;
    adBtn.innerHTML = `${iconSvg('video')} ${t('bailout.btn_ad')}`;
  }
  modal.classList.add('active');
  modalsHooks.onSyncGameplay();
  return true;
}

export function claimBailout() {
  gameState.cash += 450;
  audioEngine.playCoin();
  spawnMoneyFloat(450, document.getElementById('hud-cash-pill'));
  document.getElementById('modal-bailout')?.classList.remove('active');
  scheduleSave();
  modalsHooks.onHudUpdate();
  modalsHooks.onSyncGameplay();
}

export function claimBailoutAd() {
  if (crazyBridge.adsDisabled) return;
  crazyBridge.requestRewardedAd({
    onFinished: () => {
      gameState.cash += 1600;
      audioEngine.playCoin();
      spawnMoneyFloat(1600, document.getElementById('hud-cash-pill'));
      document.getElementById('modal-bailout')?.classList.remove('active');
      scheduleSave();
      modalsHooks.onHudUpdate();
      modalsHooks.onSyncGameplay();
    }
  });
}

export function syncCoachDock() {
  const dock = document.getElementById('coach-dock');
  if (!dock) return;
  if (gameState.tutorialDone || gameState.totalEpisodes > 0) {
    dock.hidden = true;
    return;
  }
  const stepMap = { act1: 1, act2: 2, act3: 3 };
  const step = stepMap[gameState.act] || 1;
  gameState.tutorialStep = step;
  dock.hidden = false;
  document.getElementById('coach-text').textContent = t(`coach.${step}`);
  document.getElementById('btn-coach-skip').textContent = t('coach.skip');
}
