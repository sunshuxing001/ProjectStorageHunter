import { CATALOG_V2 } from './catalog_data.js';

// 3h+ Expansion Pack Registry & Endgame Charter / Alignment Helpers
export const EXTENSION_REGISTRY = {
  packs: [],
  reservedAdvancedTools: ['core_drill', 'isotope_scanner', 'aging_kiln']
};

export function createDefaultExtensionState() {
  return {
    orthodoxPts: 0,
    syndicatePts: 0,
    prestigeTier: 0,
    ticketBoxCash: 0,
    lastActiveTs: Date.now(),
    dailyBountyDate: '',
    advancedTools: []
  };
}

export function normalizeExtensionState(rawExt) {
  const base = createDefaultExtensionState();
  if (!rawExt || typeof rawExt !== 'object') return base;
  return {
    orthodoxPts: Number.isFinite(rawExt.orthodoxPts) ? Math.max(0, Math.round(rawExt.orthodoxPts)) : 0,
    syndicatePts: Number.isFinite(rawExt.syndicatePts) ? Math.max(0, Math.round(rawExt.syndicatePts)) : 0,
    prestigeTier: Number.isFinite(rawExt.prestigeTier) ? Math.max(0, Math.min(99, Math.round(rawExt.prestigeTier))) : 0,
    ticketBoxCash: Number.isFinite(rawExt.ticketBoxCash) ? Math.max(0, Math.round(rawExt.ticketBoxCash)) : 0,
    lastActiveTs: Number.isFinite(rawExt.lastActiveTs) && rawExt.lastActiveTs > 0 ? Math.round(rawExt.lastActiveTs) : Date.now(),
    dailyBountyDate: typeof rawExt.dailyBountyDate === 'string' ? rawExt.dailyBountyDate.slice(0, 16) : '',
    advancedTools: Array.isArray(rawExt.advancedTools)
      ? rawExt.advancedTools.filter((t) => typeof t === 'string')
      : []
  };
}

export function getPrestigeCharterCost(tier = 0) {
  const safeTier = Math.max(0, Math.min(99, Number(tier) || 0));
  return Math.round((120000 * Math.pow(1.65, safeTier)) / 100) * 100;
}

export function getPrestigeValuationMultiplier(ext) {
  const tier = Math.max(0, Number(ext?.prestigeTier) || 0);
  return 1 + tier * 0.18;
}

export function getAlignmentSummary(ext) {
  const orthodox = Math.max(0, Number(ext?.orthodoxPts) || 0);
  const syndicate = Math.max(0, Number(ext?.syndicatePts) || 0);
  const total = orthodox + syndicate;
  const diff = orthodox - syndicate;
  let stance = 'neutral';
  if (total >= 30) {
    if (diff >= 20) stance = 'orthodox';
    else if (diff <= -20) stance = 'syndicate';
  }
  return {
    orthodox,
    syndicate,
    orthodoxPct: total > 0 ? Math.round((orthodox / total) * 100) : 50,
    syndicatePct: total > 0 ? Math.round((syndicate / total) * 100) : 50,
    stance
  };
}

export function isAdvancedToolUnlocked(ext, toolId) {
  if (!ext || !Array.isArray(ext.advancedTools)) return false;
  return ext.advancedTools.includes(toolId);
}

/**
 * Plug-in API for future Chapters 9-12, Underground Syndicate mechanics,
 * new Provenance Affixes, Auction Mutators, Commission Templates, or Tools.
 */
export function registerExpansionPack(pack) {
  if (!pack || typeof pack !== 'object' || typeof pack.id !== 'string' || !pack.id.trim()) {
    throw new Error('registerExpansionPack requires a pack object with string id');
  }
  const cleanId = pack.id.trim();
  if (EXTENSION_REGISTRY.packs.some((p) => p.id === cleanId)) {
    return EXTENSION_REGISTRY.packs.find((p) => p.id === cleanId);
  }

  let addedDistricts = 0;
  let addedRelics = 0;

  if (Array.isArray(pack.districts)) {
    for (const d of pack.districts) {
      if (!d || !d.id || CATALOG_V2.districts.some((ex) => ex.id === d.id)) continue;
      const copy = {
        ...d,
        chapterIndex: CATALOG_V2.districts.length,
        relicKeys: Array.isArray(d.relicKeys) ? [...d.relicKeys] : []
      };
      CATALOG_V2.districts.push(copy);
      addedDistricts += 1;
    }
  }

  if (pack.relics && typeof pack.relics === 'object') {
    for (const [k, r] of Object.entries(pack.relics)) {
      if (!r || CATALOG_V2.relics[k]) continue;
      CATALOG_V2.relics[k] = {
        ...r,
        key: k,
        chapterIndex: Number.isFinite(r.chapterIndex) ? r.chapterIndex : Math.max(0, CATALOG_V2.districts.length - 1)
      };
      addedRelics += 1;
    }
  }

  if (pack.provenanceAffixes && typeof pack.provenanceAffixes === 'object') {
    CATALOG_V2.provenanceAffixes = {
      ...(CATALOG_V2.provenanceAffixes || {}),
      ...pack.provenanceAffixes
    };
  }

  if (pack.auctionMutators && typeof pack.auctionMutators === 'object') {
    CATALOG_V2.auctionMutators = {
      ...(CATALOG_V2.auctionMutators || {}),
      ...pack.auctionMutators
    };
  }

  if (Array.isArray(pack.commissionTemplates)) {
    CATALOG_V2.commissionTemplates = [
      ...(CATALOG_V2.commissionTemplates || []),
      ...pack.commissionTemplates
    ];
  }

  if (Array.isArray(pack.advancedTools)) {
    for (const toolId of pack.advancedTools) {
      if (typeof toolId === 'string' && !EXTENSION_REGISTRY.reservedAdvancedTools.includes(toolId)) {
        EXTENSION_REGISTRY.reservedAdvancedTools.push(toolId);
      }
    }
  }

  const record = {
    id: cleanId,
    version: pack.version || '1.0.0',
    addedDistricts,
    addedRelics
  };
  EXTENSION_REGISTRY.packs.push(record);
  return record;
}

export function getRegisteredExpansions() {
  return EXTENSION_REGISTRY.packs.map((p) => ({ ...p }));
}
