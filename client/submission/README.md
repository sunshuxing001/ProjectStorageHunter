# Storage Hunter: Clean & Flip — Basic Launch (v1.1.0-basic)

## Upload files

- Game: `../crazygames_build/index.html` — 13,809,870 bytes (13.81 MB / 13.17 MiB), one standalone HTML file. Only the official CrazyGames SDK v3 loads externally.
- Backup: `../storage_hunter_crazygames_v1.1.0-basic.zip` — 9,697,876 bytes. The portal's HTML upload field takes `index.html`, not the ZIP.
- Covers: `cover_landscape_1920x1080.png`, `cover_800x450.png`, `cover_portrait_800x1200.png`, `cover_square_800x800.png`.
- Landscape video: `preview_landscape_1920x1080.mp4` — 1920×1080, 17.567 seconds, 8,283,587 bytes.
- Portrait video: `preview_portrait_1080x1620.mp4` — 1080×1620, 17.569 seconds, 9,120,134 bytes.

Build outputs are ignored by git. Run the build command to regenerate the entry, ZIP and `build-manifest.json`; that manifest is authoritative for current sizes and SHA256. Submit as HTML5 / Canvas 2D. The abandoned Cocos project has been removed.

`RELEASE_MODE = 'basic'` disables ad requests by default. The six Full Launch ad hooks remain available through `?ads=1` for SDK QA. Optional services use earned game cash; there are no real-money purchases. Initial funds are $1,250. Platform mute and ad mute share the audio integration.

## Suggested portal metadata

**Title:** Storage Hunter: Clean & Flip

**Short description:** Bid on abandoned storage lockers, restore 24 hidden treasures, and build a museum across eight global districts.

**Description:** Sweep a flashlight through cluttered storage lockers, study physical clues, and outbid three rival collectors. Clear stacked debris, choose a sealed chest, and crack the safe with a crowbar timing challenge. Bring your find to a warm wooden workbench: foam away mud, brush off rust, pulse-clean crevices, and polish the actual object. Inspect exposed marks with a loupe or UV lamp to authenticate your discovery. Later districts add seized screws, gold crack repair, and air cleaning with a power test. Negotiate a price at the collector counter or display your treasures in a museum with walking visitors, featured exhibits, ticket revenue and +$200 district set bonuses.

**Controls:**

- Move the mouse or drag to aim the flashlight. Bid with buttons or Space / 1 (+$30), 2 (+$60), B (buyout), P (pass). Hotkeys pause while a modal, menu or editable control is active; browser modifier shortcuts and held-key repeats cannot bid or pass.
- Click or tap physical debris and chests. Strike the safe's green torque zone with Space or the touch button.
- Select a tool, then hold and drag on the object. Sponge foam removes mud after 300ms; brushing thick mud causes damage. Ultrasonic cleaning unlocks at Toolbox Lv.2. Turbo increases manual polishing for six seconds after 75% cleaning; it does not complete restoration automatically.
- Hold a loupe or UV lamp over a cleaned mark for 500ms. Use the repair pen along the lit crack, tap screws, or blow three dusty contacts and press the power test, as appropriate to the district.
- Choose a buyer using their displayed preference and target range, adjust the 85–135% offer slider, watch patience, and sell or keep the item. Pawn favors uncertified practical finds, Gallery favors art/craft, and VIP favors certified A/S collections. Closing or reloading preserves negotiations; further repair only refreshes quotes before the first negotiation attempt. The counter includes the final ledger and one claim action. Replicas can go to the mistake shelf.
- Scroll the museum corridor horizontally to explore eight wings. Click an exhibit to feature it; expand the inventory to feature any owned relic or sell it. Ticket bubbles and the ticket button collect the same earned revenue once.

**Category:** Casual / Simulation, using the available portal options.

**Features:** 24 transparent relics, eight districts, three additional district repair processes, Toolbox Lv.1–5, eight ranks with concrete perks, dynamic museum visitors, continuous price negotiation, English/Spanish/Simplified Chinese, nine embedded AAC audio tracks, SDK cloud/local progress. No multiplayer or external login.

First-time players enter live auction gameplay immediately, with a non-blocking three-step contextual guide. Returning players enter the locker lobby and can continue a suspended episode. The existing `storage-hunter.progress.v1` save key is retained, including migration of old 8×8 condition grids and defaults for new fields.

## Verification and media

Run from the project root:

```sh
python3 client/tools/pack_generated_art.py
python3 client/tools/check_js.py
python3 client/tools/build_crazygames.py
python3 client/tools/create_covers.py
python3 client/tools/record_previews.py
python3 client/tests/test_crazygames.py
python3 client/tests/review_fix_checks.py
python3 client/tools/check_museum_walk.py
python3 client/tools/inspect_overhaul.py --media-check --built --out docs/overhaul/review-fixes-2026-11-18/media-review
python3 client/tools/inspect_review_fixes.py
```

Check 1–23 use isolated Chrome contexts and an SDK stub. They cover Basic mode with no ad requests, all six Full hooks, callback/mute behavior, exact accounting and duplicate protection, refresh/resume, all 143 generated assets (including 24 relic triplets) and atlas dimensions, real pointer cleaning and surface persistence, manual district processes, alpha-exterior zero progress, legacy saves, upgrades, visitor animation, featured exhibits, and seven viewports: 1280×720, 1920×1080, 907×510, 800×450, 390×844, 844×390, 360×540. Check 23 covers browser shortcut protection, menu pause, localized buyer/premium feedback, accepted-deal locks and restore, real pointer sample invariance, safe areas and readable action targets. Build validation enforces native-emoji/IP/translation rules, one external SDK script, and an entry below 18 MiB.

The independent-review regression additionally checks exact buyout display/charges across languages, rival price updates and insufficient funds, closed-counter persistence after failure/acceptance, repair/reappraisal rules, contextual buyer selection, interactive-counter SDK events, focus handling, lazy surface eviction and real hit targets on short screens. Seven viewport/three language checks verify condition-meter text is not clipped. Results are in `../../docs/overhaul/review-fixes-2026-11-18/README.md`.

Workshop visuals use the reviewed generated relics, registered mud/corrosion layers, tools and raster effect atlases. The same pipeline supplies all scenes, portraits, props, UI icon cells, museum visitors and exhibit layers. Source masters and the original delivery report remain untouched. `pack_generated_art.py` creates the runtime derivatives and records hashes in `../../docs/overhaul/generated-art/runtime-assets.json`; the builder embeds each image once through a shared table. Geometry controls clipping, tool physics, placement and playback. Old v1 saves retain their condition grids while outdated surface snapshots migrate to the new generated layers. Run `python3 client/tools/inspect_overhaul.py --visual-check --out docs/overhaul/generated-art/integration-review` to inspect all 24 bundled highlight masks and capture dirty/clean checkpoints. Integration evidence is in `../../docs/overhaul/generated-art/integration-review/REVIEW.md`.

The videos begin with the corresponding cover for 0.8 seconds, then show scripted interactions on the actual bundled UI. Cleaning uses real pointer strokes without changing condition grids or granting a seal; the displayed grade is the grade achieved. Videos are silent, remuxed standard MP4s with nonempty sample tables and no `moof` fragments. Dimensions, durations and bytes are recorded in `../../docs/overhaul/media-validation.json`.

Toolbox Lv.4 collects the final 3% of residual dirt; Lv.5 expands tool coverage and speed. Rank 5 adds buyer patience, Rank 6 marks the UV inspection region, Rank 7 discounts reserves by 8%, and Rank 8 improves the VIP offer ceiling and featured-gallery attendance. Museum ticket production remains tied to earned round/disposition revenue; visitors visualize that same ledger.

The 2026-11-17 quality revision puts secondary navigation and language/music settings in Menu, fixes actual-buyer transaction feedback, and resamples pointer strokes by distance. See `../../docs/overhaul/quality-fixes/README.md` for verification and the six-image external art handoff and completed integration. The deposits for the boombox, diving helmet and porcelain vase preserve the clean master geometry and carry sRGB profiles.

The 2026-11-18 review fixes keep the workpiece, primary tools and appraisal action visible together at 360×540; secondary tools/upgrades expand from More tools & upgrades. Auction coaching sits below the observation area, museum wing buttons scroll horizontally, and primary trade actions use at least 14px text and 44px height. Buyout buttons display the exact charge. Negotiation and museum management count as gameplay; menus and final settlement stop gameplay, while browser focus only controls local pause/mute. Startup now explicitly preloads 97 images, with other mud/corrosion layers decoded on demand and old layer references released. Surface derivatives are 512×512 and old snapshots migrate through the existing condition grids. The single HTML still downloads all encoded assets; physical low-memory-device testing and real Portal integration remain pending.

The locker props now share a bounded floor plane, use contact shadows aligned to each raster’s visible lower edge, and match the warehouse lighting. Narrow screens scroll to keep the safe and workshop controls reachable. Eight viewport checks (including 2560×1440) exercise all four debris center clicks and entering the workshop. See `../../docs/overhaul/unboxing-grounding/README.md` for screenshots and final verification.

The subsequent shadow revision projects the existing prop alpha silhouettes onto a shared floor layer, away from the upper-left scene light. Cast shadows remain below props and UI, resize with the scene, and disappear with cleared debris. Eight viewport comparisons verify that enabling shadows actually darkens visible floor pixels. See `../../docs/overhaul/locker-shadows/README.md`.

The museum uses a continuous raster floor, cabinet bases and alpha-derived foot pivots. All four visitors now use the delivered eight-frame walk-only sheets, with original idle/photo art retained. Idle/photo sheets receive one uniform scale per character to match the upright walk reference; natural pose changes remain. Routes accelerate and brake to zero, fit half-strides to the destination, and briefly settle in passing pose 2 or 6 before standing. Cruise speed and stride now yield approximately eight pose changes per second rather than four. Facing and contact shadows remain stable, and menu/ad pauses freeze route time as well as position and pose. New PNG masters and runtime WebPs are included in Git. Current verification and actual walking/start-stop recordings are in `../../docs/overhaul/museum-walk-fixes/README.md`; earlier grounding and gait reviews describe superseded builds.

## Account binding and submission status

Publisher ownership comes from the Developer Portal account that creates the record and uploads the entry. No publisher secret or API key belongs in the HTML. The SDK Data module stores progress for the current player; localStorage is used when the SDK is unavailable. Real account migration, cloud synchronization and user isolation still need platform preview checks.

- Developer confirmed code/art/audio rights and independent playtesting on 2026-11-09.
- Upload the entry and media, run the portal SDK/preview checks, and review the metadata before Basic Launch submission.
- No game record has been created or submitted by this overhaul work.
