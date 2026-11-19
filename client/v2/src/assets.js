import { CATALOG_V2 } from './catalog_data.js';

export const ASSET_FILES = {
  emblem: 'assets/resources/items/generated/art_v3_ui_emblem.webp',
  scene_locker: 'assets/resources/items/generated/art_v3_scene_locker.jpg',
  scene_workbench: 'assets/resources/items/generated/art_v3_scene_workbench.jpg',
  scene_counter: 'assets/resources/items/generated/art_v3_scene_counter.jpg',
  scene_gallery: 'assets/resources/items/generated/art_v3_scene_museum.jpg',
  char_auctioneer: 'assets/resources/items/generated/art_v3_character_auctioneer_dan.webp',
  char_player: 'assets/resources/items/generated/art_v3_character_player_dennis.webp',
  rival_joe: 'assets/resources/items/generated/art_v3_character_rival_darrell.webp',
  rival_elena: 'assets/resources/items/generated/art_v3_character_rival_mary.webp',
  rival_tex: 'assets/resources/items/generated/art_v3_character_rival_dave.webp',
  prop_crate: 'assets/resources/items/generated/art_v3_prop_clutter_crate.webp',
  prop_tarp: 'assets/resources/items/generated/art_v3_prop_clutter_tarp.webp',
  prop_case: 'assets/resources/items/generated/art_v3_prop_clutter_case.webp',
  prop_salvage: 'assets/resources/items/generated/art_v3_prop_salvage.webp',
  tool_sponge: 'assets/resources/items/generated/art_v3_tool_sponge.webp',
  tool_brush: 'assets/resources/items/generated/art_v3_tool_wirebrush.webp',
  tool_polish: 'assets/resources/items/generated/art_v3_tool_polish.webp',
  tool_loupe: 'assets/resources/items/generated/art_v3_tool_loupe.webp',
  tool_uv: 'assets/resources/items/generated/art_v3_tool_uv.webp',
  tool_kintsugi: 'assets/resources/items/generated/art_v3_tool_kintsugi.webp',
  tool_air: 'assets/resources/items/generated/art_v3_tool_air.webp'
};

export const AUDIO_FILES = {
  bgm_auction: 'assets/resources/audio/bgm_auction_tension.m4a',
  bgm_workshop: 'assets/resources/audio/bgm_workshop_chill.m4a',
  sfx_gavel: 'assets/resources/audio/sfx_gavel_strike.m4a',
  sfx_crate: 'assets/resources/audio/sfx_crate_crack.m4a',
  sfx_shutter: 'assets/resources/audio/sfx_shutter_roll.m4a',
  sfx_coin: 'assets/resources/audio/sfx_coin_cash.m4a',
  sfx_sponge: 'assets/resources/audio/sfx_scrub_sponge.m4a',
  sfx_brush: 'assets/resources/audio/sfx_scrub_brush.m4a',
  sfx_polish: 'assets/resources/audio/sfx_scrub_polish.m4a'
};

// Optional V2 external art overrides populated by client/tools/integrate_v2_art.py
export const V2_ART_OVERRIDES = {
  "relic_mechanic": "assets/v2/relic_mechanic_clean.webp",
  "relic_arcade": "assets/v2/relic_arcade_clean.webp",
  "relic_gramophone": "assets/v2/relic_gramophone_clean.webp",
  "relic_leica": "assets/v2/relic_leica_clean.webp",
  "relic_diving": "assets/v2/relic_diving_clean.webp",
  "relic_sextant": "assets/v2/relic_sextant_clean.webp",
  "relic_mansion": "assets/v2/relic_mansion_clean.webp",
  "relic_collector": "assets/v2/relic_collector_clean.webp",
  "relic_sabre": "assets/v2/relic_sabre_clean.webp",
  "relic_ming_vase": "assets/v2/relic_ming_vase_clean.webp",
  "relic_jade_seal": "assets/v2/relic_jade_seal_clean.webp",
  "relic_bronze_ding": "assets/v2/relic_bronze_ding_clean.webp",
  "relic_rembrandt": "assets/v2/relic_rembrandt_clean.webp",
  "relic_water_lilies": "assets/v2/relic_water_lilies_clean.webp",
  "relic_faberge": "assets/v2/relic_faberge_clean.webp",
  "relic_benin_mask": "assets/v2/relic_benin_mask_clean.webp",
  "relic_aztec_mask": "assets/v2/relic_aztec_mask_clean.webp",
  "relic_tiki_totem": "assets/v2/relic_tiki_totem_clean.webp",
  "relic_scarab_amulet": "assets/v2/relic_scarab_amulet_clean.webp",
  "relic_apollo": "assets/v2/relic_apollo_clean.webp",
  "relic_genesis_vault": "assets/v2/relic_genesis_vault_clean.webp",
  "relic_intel_4004": "assets/v2/relic_intel_4004_clean.webp",
  "relic_apple_1": "assets/v2/relic_apple_1_clean.webp",
  "relic_euv_wafer": "assets/v2/relic_euv_wafer_clean.webp",
  "tex_grime": "assets/v2/tex_grime_mud.webp",
  "tex_patina": "assets/v2/tex_oxidation_patina.webp",
  "tex_varnish": "assets/v2/tex_aged_varnish.webp",
  "assets/resources/items/generated/art_v3_character_auctioneer_dan.webp": "assets/v2/char_auctioneer_hank.webp",
  "assets/resources/items/generated/art_v3_character_player_dennis.webp": "assets/v2/char_player_master.webp",
  "assets/resources/items/generated/art_v3_character_rival_darrell.webp": "assets/v2/rival_joe.webp",
  "assets/resources/items/generated/art_v3_character_rival_mary.webp": "assets/v2/rival_elena.webp",
  "assets/resources/items/generated/art_v3_character_rival_dave.webp": "assets/v2/rival_tex.webp",
  "buyer_marcus": "assets/v2/buyer_marcus.webp",
  "buyer_victoria": "assets/v2/buyer_victoria.webp",
  "buyer_arthur": "assets/v2/buyer_arthur.webp",
  "buyer_helena": "assets/v2/buyer_helena.webp",
  "assets/resources/items/generated/art_v3_character_vip_collector.webp": "assets/v2/char_vip_patron.webp",
  "assets/resources/items/generated/art_v3_scene_locker.jpg": "assets/v2/scene_locker_bay.jpg",
  "assets/resources/items/generated/art_v3_scene_workbench.jpg": "assets/v2/scene_workbench_topdown.jpg",
  "assets/resources/items/generated/art_v3_scene_counter.jpg": "assets/v2/scene_shop_counter.jpg",
  "assets/resources/items/generated/art_v3_scene_museum.jpg": "assets/v2/scene_gallery_hall.jpg",
  "assets/resources/items/generated/art_v3_tool_sponge.webp": "assets/v2/tool_sponge.webp",
  "assets/resources/items/generated/art_v3_tool_wirebrush.webp": "assets/v2/tool_brass_brush.webp",
  "tool_micro_scalpel": "assets/v2/tool_micro_scalpel.webp",
  "tool_archival_swab": "assets/v2/tool_archival_swab.webp",
  "assets/resources/items/generated/art_v3_tool_polish.webp": "assets/v2/tool_buff_wheel.webp",
  "assets/resources/items/generated/art_v3_tool_kintsugi.webp": "assets/v2/tool_kintsugi_pen.webp",
  "assets/resources/items/generated/art_v3_tool_air.webp": "assets/v2/tool_solder_iron.webp",
  "assets/resources/items/generated/art_v3_tool_loupe.webp": "assets/v2/tool_brass_loupe_uv.webp",
  "relic_pinball_glass": "assets/v2/relic_pinball_glass_clean.webp",
  "relic_folk_guitar": "assets/v2/relic_folk_guitar_clean.webp",
  "relic_ship_chronometer": "assets/v2/relic_ship_chronometer_clean.webp",
  "relic_whaler_scrimshaw": "assets/v2/relic_whaler_scrimshaw_clean.webp",
  "relic_royal_chess_clock": "assets/v2/relic_royal_chess_clock_clean.webp",
  "relic_cipher_rotor": "assets/v2/relic_cipher_rotor_clean.webp",
  "relic_celadon_incense": "assets/v2/relic_celadon_incense_clean.webp",
  "relic_lacquer_screen": "assets/v2/relic_lacquer_screen_clean.webp",
  "relic_cremona_violin": "assets/v2/relic_cremona_violin_clean.webp",
  "relic_artdeco_tiara": "assets/v2/relic_artdeco_tiara_clean.webp",
  "relic_inca_sun_disk": "assets/v2/relic_inca_sun_disk_clean.webp",
  "relic_persian_astrolabe": "assets/v2/relic_persian_astrolabe_clean.webp",
  "relic_alchemist_codex": "assets/v2/relic_alchemist_codex_clean.webp",
  "relic_lunar_seismometer": "assets/v2/relic_lunar_seismometer_clean.webp",
  "relic_magnetic_core_plane": "assets/v2/relic_magnetic_core_plane_clean.webp",
  "relic_quantum_cryo_stage": "assets/v2/relic_quantum_cryo_stage_clean.webp",
  "cache_cipher_ledger": "assets/v2/cache_cipher_ledger.webp",
  "cache_bullion_coin": "assets/v2/cache_bullion_coin.webp",
  "cache_microfilm_capsule": "assets/v2/cache_microfilm_capsule.webp",
  "cache_wax_signet": "assets/v2/cache_wax_signet.webp",
  "char_inspector_lin": "assets/v2/char_inspector_lin.webp",
  "buyer_raven": "assets/v2/buyer_raven.webp",
  "relic_buried_proto_cart": "assets/v2/relic_buried_proto_cart_clean.webp",
  "relic_sunken_watch_0220": "assets/v2/relic_sunken_watch_0220_clean.webp",
  "relic_trick_padlock_puzzle": "assets/v2/relic_trick_padlock_puzzle_clean.webp",
  "relic_nine_dragon_cup": "assets/v2/relic_nine_dragon_cup_clean.webp",
  "relic_lumiere_cinema_cam": "assets/v2/relic_lumiere_cinema_cam_clean.webp",
  "relic_amber_dino_tail": "assets/v2/relic_amber_dino_tail_clean.webp",
  "relic_antikythera_orrery": "assets/v2/relic_antikythera_orrery_clean.webp",
  "relic_cyber_glove_proto": "assets/v2/relic_cyber_glove_proto_clean.webp",
  "relic_illusionist_chest": "assets/v2/relic_illusionist_chest_clean.webp",
  "relic_submini_brass_camera": "assets/v2/relic_submini_brass_camera_clean.webp",
  "relic_automaton_bird": "assets/v2/relic_automaton_bird_clean.webp",
  "relic_emerald_mariner_compass": "assets/v2/relic_emerald_mariner_compass_clean.webp",
  "relic_rosewood_puzzle_sphere": "assets/v2/relic_rosewood_puzzle_sphere_clean.webp",
  "relic_jeweled_kaleidoscope": "assets/v2/relic_jeweled_kaleidoscope_clean.webp",
  "relic_meteorite_star_medallion": "assets/v2/relic_meteorite_star_medallion_clean.webp",
  "relic_lunar_dust_canister": "assets/v2/relic_lunar_dust_canister_clean.webp",
  "relic_mirror_codex_leaf": "assets/v2/relic_mirror_codex_leaf_clean.webp",
  "relic_peacock_clock_egg": "assets/v2/relic_peacock_clock_egg_clean.webp",
  "relic_mars_stereo_cam": "assets/v2/relic_mars_stereo_cam_clean.webp",
  "relic_platonic_orrery": "assets/v2/relic_platonic_orrery_clean.webp",
  "cache_meteor_shard": "assets/v2/cache_meteor_shard.webp",
  "cache_silk_cipher_scroll": "assets/v2/cache_silk_cipher_scroll.webp",
  "decal_wax_seal": "assets/v2/decal_wax_seal.webp",
  "decal_serial_plate": "assets/v2/decal_serial_plate.webp",
  "decal_archive_label": "assets/v2/decal_archive_label.webp",
  "decal_uv_forgery": "assets/v2/decal_uv_forgery.webp",
  "decal_core_sample": "assets/v2/decal_core_sample.webp",
  "decal_secret_seam": "assets/v2/decal_secret_seam.webp"
};

function makeBuyerSvgUri(cfg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 200">
    <defs>
      <radialGradient id="bg" cx="35%" cy="25%" r="80%">
        <stop offset="0%" stop-color="${cfg.bgTop}"/>
        <stop offset="100%" stop-color="${cfg.bgBot}"/>
      </radialGradient>
      <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${cfg.coat}"/>
        <stop offset="100%" stop-color="#14100d"/>
      </linearGradient>
    </defs>
    <rect width="180" height="200" rx="18" fill="url(#bg)"/>
    <path d="M24 200c4-44 30-62 66-62s62 18 66 62z" fill="url(#coat)"/>
    <path d="M74 138h32v28l-16 14-16-14z" fill="${cfg.shirt}"/>
    <rect x="77" y="114" width="26" height="28" rx="11" fill="${cfg.skinShadow}"/>
    <ellipse cx="90" cy="84" rx="34" ry="40" fill="${cfg.skin}"/>
    <path d="${cfg.hairPath}" fill="${cfg.hair}"/>
    ${cfg.extra}
    <circle cx="77" cy="83" r="3.4" fill="#1e1712"/>
    <circle cx="103" cy="83" r="3.4" fill="#1e1712"/>
    <path d="M68 75c5-4 13-4 17 0M95 75c5-4 13-4 17 0" stroke="${cfg.hair}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M88 84l-2 12 6 2" stroke="${cfg.skinShadow}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="${cfg.mouth}" stroke="#4a2c20" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.replace(/\s+/g, ' '));
}

export const BUYER_PORTRAITS = {
  marcus: makeBuyerSvgUri({
    bgTop: '#4a3525', bgBot: '#1d140d', coat: '#6b4423', shirt: '#d6c3a5',
    skin: '#d9a47f', skinShadow: '#b87f5a', hair: '#3b2b22',
    hairPath: 'M55 78c0-26 16-42 35-42s35 16 35 42c-6-16-18-24-35-24s-29 8-35 24z',
    mouth: 'M78 106c7 4 17 4 24 0',
    extra: '<path d="M62 104c4 14 14 22 28 22s24-8 28-22c-6 6-16 10-28 10s-22-4-28-10z" fill="#3b2b22"/><rect x="64" y="42" width="52" height="10" rx="5" fill="#7c5b3b"/>'
  }),
  victoria: makeBuyerSvgUri({
    bgTop: '#432539', bgBot: '#190e16', coat: '#692241', shirt: '#f4ece1',
    skin: '#e9bda0', skinShadow: '#c79678', hair: '#2a181c',
    hairPath: 'M52 92c0-32 16-54 38-54s38 22 38 54c-4-24-16-36-38-36s-34 12-38 36z',
    mouth: 'M81 106c6 3 12 3 18 0',
    extra: '<circle cx="55" cy="96" r="5" fill="#e0b354"/><circle cx="125" cy="96" r="5" fill="#e0b354"/><rect x="67" y="76" width="20" height="14" rx="4" fill="none" stroke="#e0b354" stroke-width="2.2"/><rect x="93" y="76" width="20" height="14" rx="4" fill="none" stroke="#e0b354" stroke-width="2.2"/><line x1="87" y1="83" x2="93" y2="83" stroke="#e0b354" stroke-width="2.2"/>'
  }),
  arthur: makeBuyerSvgUri({
    bgTop: '#1f3646', bgBot: '#0d171f', coat: '#1e3a52', shirt: '#e2e8f0',
    skin: '#e2b293', skinShadow: '#bd8a6a', hair: '#94a3b8',
    hairPath: 'M56 76c0-25 14-38 34-38s34 13 34 38c-8-14-18-20-34-20s-26 6-34 20z',
    mouth: 'M79 107h22',
    extra: '<path d="M74 142l16 12 16-12" fill="#e0b354"/><circle cx="103" cy="83" r="10" fill="none" stroke="#e0b354" stroke-width="2.2"/><line x1="112" y1="88" x2="118" y2="112" stroke="#e0b354" stroke-width="1.5"/>'
  }),
  helena: makeBuyerSvgUri({
    bgTop: '#243a33', bgBot: '#0e1915', coat: '#1e4b3c', shirt: '#f5ead7',
    skin: '#e7bea1', skinShadow: '#c29779', hair: '#1c1917',
    hairPath: 'M54 84c0-28 14-46 36-46s36 18 36 46c-5-20-16-30-36-30s-31 10-36 30z',
    mouth: 'M80 105c5 4 15 4 20 0',
    extra: '<circle cx="90" cy="34" r="11" fill="#1c1917"/><path d="M68 138c8 12 36 12 44 0" fill="none" stroke="#e0b354" stroke-width="2.6"/>'
  }),
  raven: makeBuyerSvgUri({
    bgTop: '#2b2038', bgBot: '#0e0a14', coat: '#24182e', shirt: '#1a1520',
    skin: '#d9b59e', skinShadow: '#b08b74', hair: '#18181b',
    hairPath: 'M52 84c2-30 16-48 38-48s36 18 38 48c-8-18-20-26-38-26s-30 8-38 26z',
    mouth: 'M79 107c6 2 16 1 22-1',
    extra: '<path d="M58 144l32 14 32-14-8 44H66z" fill="#3a1c28"/><circle cx="77" cy="83" r="9" fill="rgba(168,85,247,0.28)" stroke="#c084fc" stroke-width="2"/><circle cx="103" cy="83" r="9" fill="rgba(168,85,247,0.28)" stroke="#c084fc" stroke-width="2"/><circle cx="72" cy="156" r="5" fill="#e0b354"/>'
  }),
  inspector_lin: makeBuyerSvgUri({
    bgTop: '#1e3240', bgBot: '#0b141b', coat: '#1e3547', shirt: '#f5ead7',
    skin: '#ecc5a7', skinShadow: '#c79b7c', hair: '#1f1b18',
    hairPath: 'M56 76c0-25 14-38 34-38s34 13 34 38c-7-14-18-20-34-20s-27 6-34 20z',
    mouth: 'M79 106c6 3 16 3 22 0',
    extra: '<rect x="65" y="75" width="21" height="14" rx="3" fill="none" stroke="#e0b354" stroke-width="2.2"/><rect x="94" y="75" width="21" height="14" rx="3" fill="none" stroke="#e0b354" stroke-width="2.2"/><line x1="86" y1="82" x2="94" y2="82" stroke="#e0b354" stroke-width="2"/><path d="M84 142l6 10 6-10z" fill="#e0b354"/>'
  })
};

const LOADED_IMAGES = new Map();

export function resolveAssetUrl(relPath) {
  const overridePath = V2_ART_OVERRIDES[relPath] || relPath;
  if (typeof window !== 'undefined' && window.__SH_INLINE_ASSETS__) {
    if (window.__SH_INLINE_ASSETS__[overridePath]) return window.__SH_INLINE_ASSETS__[overridePath];
    if (overridePath.startsWith('assets/v2/')) {
      const v2Sub = 'v2/' + overridePath.slice('assets/v2/'.length);
      if (window.__SH_INLINE_ASSETS__[v2Sub]) return window.__SH_INLINE_ASSETS__[v2Sub];
    }
    const base = overridePath.split('/').pop();
    if (window.__SH_INLINE_ASSETS__[base]) return window.__SH_INLINE_ASSETS__[base];
  }
  return '../' + overridePath;
}

export function getAssetUrlByKey(key) {
  if (key.startsWith('buyer_')) {
    const bKey = key.replace('buyer_', '');
    const customRel = V2_ART_OVERRIDES[key];
    if (customRel) return resolveAssetUrl(customRel);
    return BUYER_PORTRAITS[bKey] || BUYER_PORTRAITS.marcus;
  }
  if (key === 'char_inspector_lin') {
    const customRel = V2_ART_OVERRIDES[key];
    if (customRel) return resolveAssetUrl(customRel);
    return BUYER_PORTRAITS.inspector_lin;
  }
  if (V2_ART_OVERRIDES[key]) {
    return resolveAssetUrl(V2_ART_OVERRIDES[key]);
  }
  const rel = ASSET_FILES[key];
  return rel ? resolveAssetUrl(rel) : '';
}

export function getRelicImageUrl(relicKey) {
  const custom = V2_ART_OVERRIDES[`relic_${relicKey}`];
  if (custom) return resolveAssetUrl(custom);
  const relic = CATALOG_V2.relics[relicKey];
  return relic ? resolveAssetUrl(relic.texture) : '';
}

export function getCacheImageUrl(cacheId) {
  if (!cacheId) return '';
  const custom = V2_ART_OVERRIDES[`cache_${cacheId}`];
  if (custom) return resolveAssetUrl(custom);
  const cacheObj = CATALOG_V2.hiddenCaches?.[cacheId];
  return cacheObj ? resolveAssetUrl(cacheObj.texture) : '';
}

export function getLoadedImage(url) {
  return LOADED_IMAGES.get(url) || null;
}

export function loadImage(url) {
  if (!url) return Promise.resolve(null);
  if (LOADED_IMAGES.has(url)) return Promise.resolve(LOADED_IMAGES.get(url));
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      LOADED_IMAGES.set(url, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function preloadBootAssets(onProgress) {
  const urls = new Set();
  for (const rel of Object.values(ASSET_FILES)) {
    urls.add(resolveAssetUrl(rel));
  }
  for (const rel of Object.values(V2_ART_OVERRIDES)) {
    if (typeof rel === 'string') urls.add(resolveAssetUrl(rel));
  }
  for (const relicKey of Object.keys(CATALOG_V2.relics)) {
    urls.add(getRelicImageUrl(relicKey));
  }
  for (const cacheId of Object.keys(CATALOG_V2.hiddenCaches || {})) {
    const u = getCacheImageUrl(cacheId);
    if (u) urls.add(u);
  }
  const list = [...urls];
  let done = 0;
  await Promise.all(
    list.map(async (u) => {
      await loadImage(u);
      done += 1;
      if (onProgress) onProgress(done / Math.max(1, list.length));
    })
  );
}
