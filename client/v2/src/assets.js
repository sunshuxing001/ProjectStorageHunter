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
  tool_air: 'assets/resources/items/generated/art_v3_tool_air.webp',
  setpiece_shutter: 'assets/resources/items/generated/art_v3_setpiece_shutter.webp',
  fx_foam: 'assets/resources/items/generated/art_v3_fx_foam.webp',
  fx_rust_flakes: 'assets/resources/items/generated/art_v3_fx_rust_flakes.webp',
  fx_polish: 'assets/resources/items/generated/art_v3_fx_polish.webp',
  fx_scratch: 'assets/resources/items/generated/art_v3_fx_scratch_decals.webp',
  fx_kintsugi: 'assets/resources/items/generated/art_v3_fx_kintsugi.webp',
  fx_reveal: 'assets/resources/items/generated/art_v3_fx_reveal.webp',
  fx_power_contact: 'assets/resources/items/generated/art_v3_fx_power_contact.webp',
  fx_hallmarks: 'assets/resources/items/generated/art_v3_fx_hallmark_decals.webp',
  stamp_seal_genuine: 'assets/v2/stamp_seal_genuine.webp',
  stamp_seal_replica: 'assets/v2/stamp_seal_replica.webp',
  ui_loupe_bezel: 'assets/v2/ui_loupe_bezel.webp',
  ui_loupe_uv_bezel: 'assets/v2/ui_loupe_uv_bezel.webp',
  ui_target_pin: 'assets/v2/ui_target_pin.webp',
  visitor_ochre: 'assets/resources/items/generated/art_v3_visitor_ochre.webp',
  visitor_ochre_walk: 'assets/resources/items/generated/art_v3_visitor_ochre_walk.webp',
  visitor_teal: 'assets/resources/items/generated/art_v3_visitor_teal.webp',
  visitor_teal_walk: 'assets/resources/items/generated/art_v3_visitor_teal_walk.webp',
  visitor_plum: 'assets/resources/items/generated/art_v3_visitor_plum.webp',
  visitor_plum_walk: 'assets/resources/items/generated/art_v3_visitor_plum_walk.webp',
  visitor_sand: 'assets/resources/items/generated/art_v3_visitor_sand.webp',
  visitor_sand_walk: 'assets/resources/items/generated/art_v3_visitor_sand_walk.webp'
};

export const AUDIO_FILES = {
  bgm_auction: 'assets/resources/audio/bgm_auction_tension.m4a',
  bgm_workshop: 'assets/resources/audio/bgm_workshop_chill.m4a',
  bgm_salon: 'assets/resources/audio/bgm_counter_salon.m4a',
  sfx_gavel: 'assets/resources/audio/sfx_gavel_strike.m4a',
  sfx_crate: 'assets/resources/audio/sfx_crate_crack.m4a',
  sfx_shutter: 'assets/resources/audio/sfx_shutter_roll.m4a',
  sfx_coin: 'assets/resources/audio/sfx_coin_cash.m4a',
  sfx_sponge: 'assets/resources/audio/sfx_scrub_sponge.m4a',
  sfx_brush: 'assets/resources/audio/sfx_scrub_brush.m4a',
  sfx_polish: 'assets/resources/audio/sfx_scrub_polish.m4a',
  sfx_stamp: 'assets/resources/audio/sfx_stamp_wax.m4a',
  sfx_loupe: 'assets/resources/audio/sfx_loupe_chime.m4a',
  sfx_surgery: 'assets/resources/audio/sfx_surgery_complete.m4a',
  sfx_chip: 'assets/resources/audio/sfx_chip_slide.m4a',
  sfx_fanfare: 'assets/resources/audio/sfx_fanfare_mythic.m4a'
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
  "rival_baron": "assets/v2/char_vip_patron.webp",
  "rival_viper": "assets/v2/rival_viper.webp",
  "rival_milo": "assets/v2/rival_milo.webp",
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

const LOADED_IMAGES = new Map();

export const SIDEWAYS_FLATLAY_RELICS = new Set(['ming_vase', 'faberge']);

export function isRelicSidewaysFlatlay(relicKey) {
  return SIDEWAYS_FLATLAY_RELICS.has(relicKey);
}

export function getWorkshopToolImageUrl(toolId, family) {
  if (toolId === 'sponge') return getAssetUrlByKey('tool_sponge');
  if (toolId === 'deep') {
    if (family === 'ceramic_jade') return getAssetUrlByKey('tool_micro_scalpel');
    if (family === 'canvas_wood') return getAssetUrlByKey('tool_archival_swab');
    return getAssetUrlByKey('tool_brush');
  }
  if (toolId === 'polish') return getAssetUrlByKey('tool_polish');
  if (toolId === 'surgery') {
    if (family === 'ceramic_jade') return getAssetUrlByKey('tool_kintsugi');
    if (family === 'canvas_wood') return getAssetUrlByKey('tool_archival_swab');
    return getAssetUrlByKey('tool_air');
  }
  return getAssetUrlByKey('tool_loupe');
}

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
  const basePrefix =
    typeof window !== 'undefined' && typeof window.__SH_ASSET_BASE__ === 'string'
      ? window.__SH_ASSET_BASE__
      : '../';
  return basePrefix + overridePath;
}

export function getAssetUrlByKey(key) {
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
  const priorityUrls = [];
  const secondaryUrls = [];
  const seen = new Set();

  const addUrl = (u, isPriority = true) => {
    if (!u || seen.has(u)) return;
    seen.add(u);
    (isPriority ? priorityUrls : secondaryUrls).push(u);
  };

  for (const [k, rel] of Object.entries(ASSET_FILES)) {
    addUrl(resolveAssetUrl(rel), !k.startsWith('visitor_'));
  }
  const ch0Keys = new Set(CATALOG_V2.districts?.[0]?.relicKeys || []);
  for (const k of Object.keys(V2_ART_OVERRIDES)) {
    const rel = V2_ART_OVERRIDES[k];
    if (typeof rel !== 'string') continue;
    const isRelic = k.startsWith('relic_');
    const rk = isRelic ? k.slice(6) : '';
    addUrl(resolveAssetUrl(rel), !isRelic || ch0Keys.has(rk));
  }
  for (const relicKey of Object.keys(CATALOG_V2.relics)) {
    addUrl(getRelicImageUrl(relicKey), ch0Keys.has(relicKey));
  }
  for (const cacheId of Object.keys(CATALOG_V2.hiddenCaches || {})) {
    addUrl(getCacheImageUrl(cacheId), false);
  }

  const priorityTotal = Math.max(1, priorityUrls.length);
  let done = 0;
  const BATCH_SIZE = 24;

  for (let i = 0; i < priorityUrls.length; i += BATCH_SIZE) {
    const batch = priorityUrls.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (u) => {
        await loadImage(u);
        done += 1;
        if (onProgress) onProgress(done / priorityTotal);
      })
    );
    if (i + BATCH_SIZE < priorityUrls.length && typeof requestAnimationFrame === 'function' && !document.hidden) {
      await new Promise((r) => requestAnimationFrame(r));
    }
  }

  if (secondaryUrls.length > 0) {
    void (async () => {
      const BG_BATCH = 12;
      for (let i = 0; i < secondaryUrls.length; i += BG_BATCH) {
        const batch = secondaryUrls.slice(i, i + BG_BATCH);
        await Promise.all(batch.map((u) => loadImage(u)));
        await new Promise((r) => setTimeout(r, 0));
      }
    })();
  }
}
