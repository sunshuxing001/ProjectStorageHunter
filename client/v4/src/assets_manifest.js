/**
 * Storage Hunter: Clean & Flip — V4 2.5D Asset Manifest & Progressive Loader
 *
 * Central registry for all V4 launch images (reused v2/v3 plates + new v4
 * transparent 2.5D character cutouts & props) and acoustic Foley audio clips.
 * Supports progressive Stage-0 priority loading (< 5 MB first paint) as well as
 * CrazyGames single-file inline data-URI injection via window.__SH_INLINE_ASSETS__.
 */

export const V4_RELIC_KEYS = [
  // District 0: Suburban Yard
  'gramophone',
  'mechanic',
  'arcade',
  'pinball_glass',
  'folk_guitar',
  'buried_proto_cart',
  // District 1: Seaport Docks
  'leica',
  'diving',
  'sextant',
  'ship_chronometer',
  'whaler_scrimshaw',
  'sunken_watch_0220',
  // District 2: Noble Armory
  'mansion',
  'collector',
  'sabre',
  'royal_chess_clock',
  'cipher_rotor',
  'trick_padlock_puzzle',
  // District 3: Imperial East
  'ming_vase',
  'jade_seal',
  'bronze_ding',
  'celadon_incense',
  'lacquer_screen',
  'nine_dragon_cup',
  // District 4: Fine Art Vault
  'rembrandt',
  'water_lilies',
  'faberge',
  'cremona_violin',
  'artdeco_tiara',
  'lumiere_cinema_cam',
  // District 5: Explorer Crates
  'benin_mask',
  'aztec_mask',
  'tiki_totem',
  'inca_sun_disk',
  'persian_astrolabe',
  'amber_dino_tail',
  // District 6: Royal Archive
  'scarab_amulet',
  'apollo',
  'genesis_vault',
  'alchemist_codex',
  'lunar_seismometer',
  'antikythera_orrery',
  // District 7: Digital Vault
  'intel_4004',
  'apple_1',
  'euv_wafer',
  'magnetic_core_plane',
  'quantum_cryo_stage',
  'cyber_glove_proto',
  // District 8: Curio Vault
  'illusionist_chest',
  'submini_brass_camera',
  'automaton_bird',
  'emerald_mariner_compass',
  'rosewood_puzzle_sphere',
  'jeweled_kaleidoscope',
  // District 9: Celestial Apex
  'meteorite_star_medallion',
  'lunar_dust_canister',
  'mirror_codex_leaf',
  'peacock_clock_egg',
  'mars_stereo_cam',
  'platonic_orrery'
];

export const V4_IMAGES = {
  // 4 Scene Backgrounds (reused warm painterly V2 plates)
  scene_workbench: 'assets/v2/scene_workbench_topdown.jpg',
  scene_locker: 'assets/v2/scene_locker_bay.jpg',
  scene_counter: 'assets/v2/scene_shop_counter.jpg',
  scene_gallery: 'assets/v2/scene_gallery_hall.jpg',

  // 60 Relics (10 Districts x 6)
  relic_gramophone: 'assets/v2/relic_gramophone_clean.webp',
  relic_mechanic: 'assets/v2/relic_mechanic_clean.webp',
  relic_arcade: 'assets/v2/relic_arcade_clean.webp',
  relic_pinball_glass: 'assets/v2/relic_pinball_glass_clean.webp',
  relic_folk_guitar: 'assets/v2/relic_folk_guitar_clean.webp',
  relic_buried_proto_cart: 'assets/v2/relic_buried_proto_cart_clean.webp',
  relic_leica: 'assets/v2/relic_leica_clean.webp',
  relic_diving: 'assets/v2/relic_diving_clean.webp',
  relic_sextant: 'assets/v2/relic_sextant_clean.webp',
  relic_ship_chronometer: 'assets/v2/relic_ship_chronometer_clean.webp',
  relic_whaler_scrimshaw: 'assets/v2/relic_whaler_scrimshaw_clean.webp',
  relic_sunken_watch_0220: 'assets/v2/relic_sunken_watch_0220_clean.webp',
  relic_mansion: 'assets/v2/relic_mansion_clean.webp',
  relic_collector: 'assets/v2/relic_collector_clean.webp',
  relic_sabre: 'assets/v2/relic_sabre_clean.webp',
  relic_royal_chess_clock: 'assets/v2/relic_royal_chess_clock_clean.webp',
  relic_cipher_rotor: 'assets/v2/relic_cipher_rotor_clean.webp',
  relic_trick_padlock_puzzle: 'assets/v2/relic_trick_padlock_puzzle_clean.webp',
  relic_ming_vase: 'assets/v2/relic_ming_vase_clean.webp',
  relic_jade_seal: 'assets/v2/relic_jade_seal_clean.webp',
  relic_bronze_ding: 'assets/v2/relic_bronze_ding_clean.webp',
  relic_celadon_incense: 'assets/v2/relic_celadon_incense_clean.webp',
  relic_lacquer_screen: 'assets/v2/relic_lacquer_screen_clean.webp',
  relic_nine_dragon_cup: 'assets/v2/relic_nine_dragon_cup_clean.webp',
  relic_rembrandt: 'assets/v2/relic_rembrandt_clean.webp',
  relic_water_lilies: 'assets/v2/relic_water_lilies_clean.webp',
  relic_faberge: 'assets/v2/relic_faberge_clean.webp',
  relic_cremona_violin: 'assets/v2/relic_cremona_violin_clean.webp',
  relic_artdeco_tiara: 'assets/v2/relic_artdeco_tiara_clean.webp',
  relic_lumiere_cinema_cam: 'assets/v2/relic_lumiere_cinema_cam_clean.webp',
  relic_benin_mask: 'assets/v2/relic_benin_mask_clean.webp',
  relic_aztec_mask: 'assets/v2/relic_aztec_mask_clean.webp',
  relic_tiki_totem: 'assets/v2/relic_tiki_totem_clean.webp',
  relic_inca_sun_disk: 'assets/v2/relic_inca_sun_disk_clean.webp',
  relic_persian_astrolabe: 'assets/v2/relic_persian_astrolabe_clean.webp',
  relic_amber_dino_tail: 'assets/v2/relic_amber_dino_tail_clean.webp',
  relic_scarab_amulet: 'assets/v2/relic_scarab_amulet_clean.webp',
  relic_apollo: 'assets/v2/relic_apollo_clean.webp',
  relic_genesis_vault: 'assets/v2/relic_genesis_vault_clean.webp',
  relic_alchemist_codex: 'assets/v2/relic_alchemist_codex_clean.webp',
  relic_lunar_seismometer: 'assets/v2/relic_lunar_seismometer_clean.webp',
  relic_antikythera_orrery: 'assets/v2/relic_antikythera_orrery_clean.webp',
  relic_intel_4004: 'assets/v2/relic_intel_4004_clean.webp',
  relic_apple_1: 'assets/v2/relic_apple_1_clean.webp',
  relic_euv_wafer: 'assets/v2/relic_euv_wafer_clean.webp',
  relic_magnetic_core_plane: 'assets/v2/relic_magnetic_core_plane_clean.webp',
  relic_quantum_cryo_stage: 'assets/v2/relic_quantum_cryo_stage_clean.webp',
  relic_cyber_glove_proto: 'assets/v2/relic_cyber_glove_proto_clean.webp',
  relic_illusionist_chest: 'assets/v2/relic_illusionist_chest_clean.webp',
  relic_submini_brass_camera: 'assets/v2/relic_submini_brass_camera_clean.webp',
  relic_automaton_bird: 'assets/v2/relic_automaton_bird_clean.webp',
  relic_emerald_mariner_compass: 'assets/v2/relic_emerald_mariner_compass_clean.webp',
  relic_rosewood_puzzle_sphere: 'assets/v2/relic_rosewood_puzzle_sphere_clean.webp',
  relic_jeweled_kaleidoscope: 'assets/v2/relic_jeweled_kaleidoscope_clean.webp',
  relic_meteorite_star_medallion: 'assets/v2/relic_meteorite_star_medallion_clean.webp',
  relic_lunar_dust_canister: 'assets/v2/relic_lunar_dust_canister_clean.webp',
  relic_mirror_codex_leaf: 'assets/v2/relic_mirror_codex_leaf_clean.webp',
  relic_peacock_clock_egg: 'assets/v2/relic_peacock_clock_egg_clean.webp',
  relic_mars_stereo_cam: 'assets/v2/relic_mars_stereo_cam_clean.webp',
  relic_platonic_orrery: 'assets/v2/relic_platonic_orrery_clean.webp',

  // 3 Multi-Layer Dirt / Oxidation / Varnish Textures
  tex_grime_mud: 'assets/v2/tex_grime_mud.webp',
  tex_oxidation_patina: 'assets/v2/tex_oxidation_patina.webp',
  tex_aged_varnish: 'assets/v2/tex_aged_varnish.webp',

  // 4 Core Workshop Tools (3 Scrubbers + UV Loupe)
  tool_sponge: 'assets/v2/tool_sponge.webp',
  tool_brass_brush: 'assets/v2/tool_brass_brush.webp',
  tool_buff_wheel: 'assets/v2/tool_buff_wheel.webp',
  tool_uv_loupe: 'assets/v2/tool_brass_loupe_uv.webp',

  // Provenance, Hidden Cache & UV Forgery Decals + Stamps
  decal_uv_forgery: 'assets/v2/decal_uv_forgery.webp',
  decal_wax_seal: 'assets/v2/decal_wax_seal.webp',
  decal_serial_plate: 'assets/v2/decal_serial_plate.webp',
  decal_archive_label: 'assets/v2/decal_archive_label.webp',
  decal_secret_seam: 'assets/v2/decal_secret_seam.webp',
  stamp_seal_genuine: 'assets/v2/stamp_seal_genuine.webp',
  stamp_seal_replica: 'assets/v2/stamp_seal_replica.webp',

  // 6 Hidden Cache Surprise Relics
  cache_cipher_ledger: 'assets/v2/cache_cipher_ledger.webp',
  cache_bullion_coin: 'assets/v2/cache_bullion_coin.webp',
  cache_microfilm_capsule: 'assets/v2/cache_microfilm_capsule.webp',
  cache_wax_signet: 'assets/v2/cache_wax_signet.webp',
  cache_meteor_shard: 'assets/v2/cache_meteor_shard.webp',
  cache_silk_cipher_scroll: 'assets/v2/cache_silk_cipher_scroll.webp',

  // Reused Cutout Setpieces, Clutter Props, FX Sprites & UI Emblem
  setpiece_shutter: 'assets/resources/items/generated/art_v3_setpiece_shutter.webp',
  prop_crate: 'assets/resources/items/generated/art_v3_prop_clutter_crate.webp',
  prop_tarp: 'assets/resources/items/generated/art_v3_prop_clutter_tarp.webp',
  prop_case: 'assets/resources/items/generated/art_v3_prop_clutter_case.webp',
  fx_foam: 'assets/resources/items/generated/art_v3_fx_foam.webp',
  fx_rust_flakes: 'assets/resources/items/generated/art_v3_fx_rust_flakes.webp',
  fx_polish: 'assets/resources/items/generated/art_v3_fx_polish.webp',
  fx_scratch_decals: 'assets/resources/items/generated/art_v3_fx_scratch_decals.webp',
  ui_emblem: 'assets/resources/items/generated/art_v3_ui_emblem.webp',

  // V4 Transparent Cutout 2.5D Characters (NO picture frames!)
  char_hank_neutral: 'assets/v4/char_hank_neutral.webp',
  char_hank_gavel: 'assets/v4/char_hank_gavel.webp',
  rival_joe_neutral: 'assets/v4/rival_joe_neutral.webp',
  rival_joe_bid: 'assets/v4/rival_joe_bid.webp',
  rival_joe_fold: 'assets/v4/rival_joe_fold.webp',
  rival_tex_neutral: 'assets/v4/rival_tex_neutral.webp',
  rival_tex_bid: 'assets/v4/rival_tex_bid.webp',
  rival_tex_fold: 'assets/v4/rival_tex_fold.webp',
  buyer_arthur_neutral: 'assets/v4/buyer_arthur_neutral.webp',
  buyer_arthur_happy: 'assets/v4/buyer_arthur_happy.webp',
  buyer_arthur_annoyed: 'assets/v4/buyer_arthur_annoyed.webp',
  buyer_victoria_neutral: 'assets/v4/buyer_victoria_neutral.webp',
  buyer_victoria_happy: 'assets/v4/buyer_victoria_happy.webp',
  buyer_victoria_annoyed: 'assets/v4/buyer_victoria_annoyed.webp',
  buyer_marcus_neutral: 'assets/v4/buyer_marcus_neutral.webp',
  buyer_marcus_happy: 'assets/v4/buyer_marcus_happy.webp',
  buyer_marcus_annoyed: 'assets/v4/buyer_marcus_annoyed.webp',
  buyer_helena_neutral: 'assets/v4/buyer_helena_neutral.webp',
  buyer_helena_happy: 'assets/v4/buyer_helena_happy.webp',
  buyer_helena_annoyed: 'assets/v4/buyer_helena_annoyed.webp',

  // V4 Transparent Cutout 2.5D Props & Grade Wax Seals
  prop_pedestal: 'assets/v4/prop_pedestal.webp',
  prop_gavel: 'assets/v4/prop_gavel.webp',
  prop_paddle: 'assets/v4/prop_paddle.webp',
  prop_bill: 'assets/v4/prop_bill.webp',
  prop_coin: 'assets/v4/prop_coin.webp',
  prop_hand_sponge: 'assets/v4/prop_hand_sponge.webp',
  stamp_grade_s: 'assets/v4/stamp_grade_s.webp',
  stamp_grade_a: 'assets/v4/stamp_grade_a.webp',
  stamp_grade_b: 'assets/v4/stamp_grade_b.webp',
  stamp_grade_c: 'assets/v4/stamp_grade_c.webp',

  // 2.5D Museum Gallery Animated Visitors (4x2 sprite sheets)
  visitor_ochre_walk: 'assets/resources/items/generated/art_v3_visitor_ochre_walk.webp',
  visitor_teal_walk: 'assets/resources/items/generated/art_v3_visitor_teal_walk.webp',
  visitor_plum_walk: 'assets/resources/items/generated/art_v3_visitor_plum_walk.webp',
  visitor_sand_walk: 'assets/resources/items/generated/art_v3_visitor_sand_walk.webp'
};

export const V4_AUDIO = {
  // 3 BGM Tracks (reused from assets/resources/audio/)
  bgm_workshop: 'assets/resources/audio/bgm_workshop_chill.m4a',
  bgm_auction: 'assets/resources/audio/bgm_auction_tension.m4a',
  bgm_salon: 'assets/resources/audio/bgm_counter_salon.m4a',

  // 12 Reused Foley SFX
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
  sfx_fanfare: 'assets/resources/audio/sfx_fanfare_mythic.m4a',

  // 13 New V4 Acoustic Foley SFX (zero oscillators / zero harsh beeps)
  sfx_ui_click_1: 'assets/v4/audio/sfx_ui_click_1.m4a',
  sfx_ui_click_2: 'assets/v4/audio/sfx_ui_click_2.m4a',
  sfx_ui_click_3: 'assets/v4/audio/sfx_ui_click_3.m4a',
  sfx_ui_hover: 'assets/v4/audio/sfx_ui_hover.m4a',
  sfx_door_bell: 'assets/v4/audio/sfx_door_bell.m4a',
  sfx_paddle_raise: 'assets/v4/audio/sfx_paddle_raise.m4a',
  sfx_heartbeat: 'assets/v4/audio/sfx_heartbeat.m4a',
  sfx_layer_clear: 'assets/v4/audio/sfx_layer_clear.m4a',
  sfx_quarter_ding: 'assets/v4/audio/sfx_quarter_ding.m4a',
  sfx_buyer_happy: 'assets/v4/audio/sfx_buyer_happy.m4a',
  sfx_buyer_annoyed: 'assets/v4/audio/sfx_buyer_annoyed.m4a',
  sfx_scratch_grit: 'assets/v4/audio/sfx_scratch_grit.m4a',
  sfx_coin_tick: 'assets/v4/audio/sfx_coin_tick.m4a'
};

// Stage-0 First-Paint Priority Images (< 5 MB total download budget!)
export const V4_PRIORITY_IMAGES = [
  'scene_workbench',
  'relic_gramophone',
  'tex_grime_mud',
  'tex_oxidation_patina',
  'tex_aged_varnish',
  'tool_sponge',
  'tool_brass_brush',
  'tool_buff_wheel',
  'prop_hand_sponge',
  'stamp_grade_s',
  'stamp_grade_a',
  'stamp_grade_b',
  'stamp_grade_c',
  'fx_foam',
  'fx_rust_flakes',
  'fx_polish',
  'fx_scratch_decals',
  'ui_emblem'
];

const LOADED_IMAGES = new Map();
const INFLIGHT_IMAGES = new Map();
const RELIC_IMAGE_LRU = [];
const MAX_RESIDENT_RELIC_IMAGES = 20;

function trackRelicLru(key, url) {
  if (!key || !key.startsWith('relic_') || key === 'relic_gramophone') return;
  const existingIdx = RELIC_IMAGE_LRU.findIndex((x) => x.key === key);
  if (existingIdx >= 0) RELIC_IMAGE_LRU.splice(existingIdx, 1);
  RELIC_IMAGE_LRU.push({ key, url });
  while (RELIC_IMAGE_LRU.length > MAX_RESIDENT_RELIC_IMAGES) {
    const evicted = RELIC_IMAGE_LRU.shift();
    if (!evicted) break;
    LOADED_IMAGES.delete(evicted.key);
    if (evicted.url) LOADED_IMAGES.delete(evicted.url);
  }
}

/**
 * Resolve a manifest key or relative asset path into a runtime URL (or inlined data URI).
 * Supports window.__SH_INLINE_ASSETS__ (CrazyGames single-file build) and
 * window.__SH_ASSET_BASE__ (default '../' when served from /v4/index.html).
 */
export function resolveAssetUrl(relPathOrKey) {
  if (!relPathOrKey) return '';
  if (
    relPathOrKey.startsWith('data:') ||
    relPathOrKey.startsWith('blob:') ||
    relPathOrKey.startsWith('http://') ||
    relPathOrKey.startsWith('https://')
  ) {
    return relPathOrKey;
  }

  const relPath = V4_IMAGES[relPathOrKey] || V4_AUDIO[relPathOrKey] || relPathOrKey;

  if (typeof window !== 'undefined' && window.__SH_INLINE_ASSETS__) {
    const inlineMap = window.__SH_INLINE_ASSETS__;
    if (inlineMap[relPath]) return inlineMap[relPath];
    if (inlineMap[relPathOrKey]) return inlineMap[relPathOrKey];
    if (relPath.startsWith('assets/')) {
      const sub = relPath.slice('assets/'.length);
      if (inlineMap[sub]) return inlineMap[sub];
    }
    const base = relPath.split('/').pop();
    if (base && inlineMap[base]) return inlineMap[base];
  }

  const basePrefix =
    typeof window !== 'undefined' && typeof window.__SH_ASSET_BASE__ === 'string'
      ? window.__SH_ASSET_BASE__
      : '../';
  return basePrefix + relPath;
}

export function getImageUrl(key) {
  return V4_IMAGES[key] ? resolveAssetUrl(V4_IMAGES[key]) : '';
}

export function getAudioUrl(key) {
  return V4_AUDIO[key] ? resolveAssetUrl(V4_AUDIO[key]) : '';
}

export function getRelicImageKey(relicKey) {
  return `relic_${relicKey}`;
}

/**
 * Synchronously fetch an already-loaded HTMLImageElement by manifest key or URL.
 */
export function getLoadedImage(keyOrUrl) {
  if (!keyOrUrl) return null;
  if (LOADED_IMAGES.has(keyOrUrl)) return LOADED_IMAGES.get(keyOrUrl);
  const resolved = resolveAssetUrl(keyOrUrl);
  if (resolved && LOADED_IMAGES.has(resolved)) return LOADED_IMAGES.get(resolved);
  return null;
}

/**
 * Load and cache an HTMLImageElement by manifest key or URL.
 */
export function loadImage(keyOrUrl) {
  if (!keyOrUrl) return Promise.resolve(null);
  const existing = getLoadedImage(keyOrUrl);
  if (existing) return Promise.resolve(existing);

  const isKey = Object.prototype.hasOwnProperty.call(V4_IMAGES, keyOrUrl);
  const url = resolveAssetUrl(keyOrUrl);
  if (!url) return Promise.resolve(null);

  if (INFLIGHT_IMAGES.has(url)) {
    return INFLIGHT_IMAGES.get(url).then((img) => {
      if (img && isKey) LOADED_IMAGES.set(keyOrUrl, img);
      return img;
    });
  }

  const promise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      LOADED_IMAGES.set(url, img);
      if (isKey) {
        LOADED_IMAGES.set(keyOrUrl, img);
        trackRelicLru(keyOrUrl, url);
      }
      INFLIGHT_IMAGES.delete(url);
      resolve(img);
    };
    img.onerror = () => {
      INFLIGHT_IMAGES.delete(url);
      resolve(null);
    };
    img.src = url;
  });

  INFLIGHT_IMAGES.set(url, promise);
  return promise;
}

/**
 * Preload Stage-0 priority assets needed for immediate Workshop first paint (< 5 MB).
 */
export async function preloadPriorityAssets(onProgress) {
  const keys = V4_PRIORITY_IMAGES.filter((k) => Boolean(V4_IMAGES[k]));
  const total = Math.max(1, keys.length);
  let done = 0;

  await Promise.all(
    keys.map(async (key) => {
      await loadImage(key);
      done += 1;
      if (typeof onProgress === 'function') {
        onProgress(done / total, key);
      }
    })
  );
  return done;
}

/**
 * Background-preload all remaining V4 images (Auction, Counter, remaining 11 relics)
 * in gentle batches so Stage-0 frame pacing stays locked at 60 fps.
 */
export async function preloadSecondaryAssets(onProgress) {
  const prioritySet = new Set(V4_PRIORITY_IMAGES);
  const starterDistrictRelics = new Set([
    'relic_gramophone',
    'relic_mechanic',
    'relic_arcade',
    'relic_pinball_glass',
    'relic_folk_guitar',
    'relic_buried_proto_cart'
  ]);
  // Avoid OOM on mobile WebViews: preload shared UI/characters/scenes/props + District 0 relics;
  // stream the remaining 54 district relics on-demand with LRU eviction!
  const keys = Object.keys(V4_IMAGES).filter(
    (k) => !prioritySet.has(k) && (!k.startsWith('relic_') || starterDistrictRelics.has(k))
  );
  const total = Math.max(1, keys.length);
  let done = 0;
  const BATCH_SIZE = 8;

  for (let i = 0; i < keys.length; i += BATCH_SIZE) {
    const batch = keys.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (key) => {
        await loadImage(key);
        done += 1;
        if (typeof onProgress === 'function') {
          onProgress(done / total, key);
        }
      })
    );
    if (i + BATCH_SIZE < keys.length) {
      await new Promise((r) => setTimeout(r, 16));
    }
  }
  return done;
}
