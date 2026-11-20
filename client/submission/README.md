# Storage Hunter: Clean & Flip — Basic Launch (2.0.0-basic)

## Upload files

- Game: `../crazygames_build/index.html` — 14,805,308 bytes (14.81 MB / 14.12 MiB), one standalone HTML file (Basic Launch). Run `python3 client/tools/build_crazygames.py --full` to generate `../crazygames_build/index_full_ads.html` (and `../storage_hunter_crazygames_v2.0.0-full-ads.zip`) for Full Launch commercial IAA builds (rewarded + midgame interstitials enabled). Only the official CrazyGames SDK v3 loads externally.
- Backup archive: `../storage_hunter_crazygames_v1.1.0-basic.zip` — 10,690,122 bytes (10.19 MiB). The portal HTML5 upload field takes `index.html`, not the ZIP.
- Covers: `cover_landscape_1920x1080.png`, `cover_800x450.png`, `cover_portrait_800x1200.png`, `cover_square_800x800.png`.
- Landscape video: `preview_landscape_1920x1080.mp4` — 1920×1080, 17.162 seconds, 4,445,645 bytes.
- Portrait video: `preview_portrait_1080x1620.mp4` — 1080×1620, 17.196 seconds, 9,096,537 bytes.

Build outputs (`crazygames_build/`, `.zip`, `build-manifest.json`) are ignored by git. Run `python3 client/tools/build_crazygames.py` to regenerate the Basic standalone HTML, ZIP and authoritative `build-manifest.json` (SHA256 `787f605425504e3ebc8d8218fcb5f3d75e817477a01eb493c64d84ce8a87c185`), or pass `--full` for the Full Ads commercial build. Submit as HTML5 / Canvas 2D.

`RELEASE_MODE = 'basic'` disables ad requests by default (`?ads=1` enables QA simulation for SDK integration checks; `--full` builds `RELEASE_MODE = 'full'`). Optional X-Ray probes, empty-locker 80% insurance, workshop scratch repair, buyer walkout rescue, fraud fine waiver, 2x gallery ticket vault claims, free contract swaps, VIP bailout backing, counter curator boosts, and capped midgame interstitials (3-round / 180s cooldown, reset on rewarded ad completion) power pure-IAA monetization with zero real-money purchases. Starting cash is $1,200. Platform mute, document visibility and ad mute share one audio pipeline, and SDK `gameplayStart`/`gameplayStop` transitions respect CrazyGames's 1-second throttle window with trailing state synchronization.

## Suggested portal metadata

**Title:** Storage Hunter: Clean & Flip

**Short description:** Sweep your flashlight into abandoned lockers, outbid rival hunters, restore 60 relics by hand, and haggle for top dollar at the counter.

**Description:** Hunt down 60 vintage, maritime, fine-art, and high-tech relics across 10 storage yards and vaults. Shine your flashlight into dark units to spot physical clues, adapt to auction twists like Blackout Vaults and Blitz Gavels, and read three rival bidders—Scrapper Joe, Curator Elena, and Wildcard Tex. Spot a bad unit in time and pass to trap a rival into overpaying for a smart-fold bounty.

Win the unit, clear all three containers to cash out side finds, and haul the main piece to your workshop bench. Scrub off mud, rust, and old varnish without scratching the finish, buff it to a shine, and finish four material-specific repairs: oiling seized mechanisms, gold Kintsugi seam work, solvent varnish cleaning, and circuit soldering with a live power test. Some pieces even hide secret compartments inside.

Inspect cleaned hallmarks under a 2.5x Loupe or UV lamp, stamp Genuine or Replica yourself, and bring the item to your shop counter. Play earned Bargaining Chips to push five distinct buyers higher, sell for cash to upgrade your tools and storefront, or display genuine pieces in your 60-slot Private Gallery for steady ticket income and showcase bonuses.

**Controls:**

- **Act 1 — Blind Locker Auction:** Move mouse or drag inside the locker viewport to sweep your flashlight and hold 0.9s over markers to reveal clues. Bid with buttons or `Space` / `1` (Open/Bid), `2` (Jump Bid), `B` (Instant Buyout), `P` (Pass / Bluff-Trap).
- **Act 2 — Top-Down Restoration Workshop:** Drag across the relic to scrub grime (`1` Wet Sponge), clear patina (`2` Deep Brush/Scalpel/Swab), buff polish (`3`), perform material Micro-Surgery (`4`), and hover 2.5x Loupe (`5`) or UV Lamp (`6`) over cleaned marks. Toggle Field Guide (`F`), stamp Genuine (`G`) or Replica (`R`), and carry to counter (`Space` / `Enter`).
- **Act 3 — Front Shop Counter & Gallery:** Select from 5 buyers, play Strategic Bargaining Chips (`1`–`4`), negotiate with Steady Ask (`Q`) or Bold Push (`E`), Accept & Sell (`S`), or Display in Gallery (`K`).

**Category:** Casual / Simulation

**Features:** 60 transparent 640px illustrated relics, 10 unlockable chapters, 12 provenance affixes, 6 hidden cache artifacts, 5 auction mutators, 4 material micro-surgeries, VIP guild contracts, 3-pedestal curated gallery synergies, English / Spanish / Simplified Chinese localization, WebAudio tactile scrub & wax-stamp audio with music tracks, SDK cloud/local persistence, and zero-scroll desktop & responsive mobile portrait/landscape layouts.

## Verification

Run from project root:

```sh
python3 client/tools/build_crazygames.py
python3 client/tools/check_js.py
python3 client/tools/record_previews.py
python3 client/tests/test_crazygames.py
```

`test_crazygames.py` runs headless Chromium checks covering:
1. Basic SDK compliance, `loadingStop`, `gameplayStart`/`Stop` modal pause sync, platform mute, and clean unbundled native ES module execution (`/v2/index.html`) with zero console errors or HTTP errors.
2. Act 1 flashlight dwell clue discovery, zero-spoiler wording, Bluff-Trap bonus, and tarp reveal transition.
3. Act 2 exterior zero-progress masking, multi-layer raster grime/patina pixel scrubbing, 95% auto-finish sweep, all 4 material surgeries, Loupe mark inspection, and manual wax stamping.
4. Act 3 buyer chip haggling, anti-softlock fallback, gallery enshrinement, tool upgrades, reload persistence, and `?ads=1` rewarded flow.
5. Seven CrazyGames viewports (`1920×1080`, `1280×720`, `907×510`, `800×450`, `844×390`, `390×844`, `360×540`) across EN / ES / ZH (+ Contracts & Gallery modals), verifying zero horizontal overflow, above-the-fold desktop/embed auction controls (`907×510`, `1280×720`), single-screen `360×540` Act 2 controls including `Take to Front Counter`, and zero untranslated CJK leaks.
6. All 10 chapters, 60 relics, `99/99` V2 art assets & decals, provenance affixes, hidden caches, commissions, showcase synergy, mutators, and 3h+ expansion/charter hooks.
