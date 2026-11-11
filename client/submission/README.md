# Storage Hunter: Clean & Flip — Basic Launch (v1.1.0-basic)

## Upload files

- Game: `../storage_hunter_crazygames_v1.1.0-basic.zip`
- Landscape cover (1920x1080): `cover_landscape_1920x1080.png`
- 16:9 Thumbnail cover (800x450): `cover_800x450.png`
- Portrait cover (800x1200): `cover_portrait_800x1200.png`
- Square cover (800x800): `cover_square_800x800.png`
- Landscape video: `preview_landscape_1920x1080.mp4`
- Portrait video: `preview_portrait_1080x1620.mp4`

| Cover Asset | Resolution | Aspect Ratio | Purpose |
| :--- | :--- | :--- | :--- |
| `cover_landscape_1920x1080.png` | `1920x1080` | 16:9 | Primary portal landscape cover |
| `cover_800x450.png` | `800x450` | 16:9 | Standard 16:9 portal grid thumbnail |
| `cover_portrait_800x1200.png` | `800x1200` | 2:3 | Mobile & vertical carousel cover |
| `cover_square_800x800.png` | `800x800` | 1:1 | Square icon & featured tile |

The ZIP is a self-contained HTML5/Canvas build with `index.html` at its root. It loads only the official CrazyGames SDK externally. Submit it as HTML5, not as a Cocos engine export. The Cocos project in `assets/` is an independent implementation and is not included in this upload.

This build explicitly uses `RELEASE_MODE = 'basic'`: it does not request midgame or rewarded ads. Video offers are hidden. Players may purchase optional scanner, ultrasonic lockpicking, and payout bonuses with earned in-game cash. No real-money purchases are present. Initial player funds are $1,250.

Responsive desktop and mobile layouts (`907x510`, `800x450`, `1920x1080`, `390x844` portrait, and `844x390` landscape) are verified.

## Suggested portal metadata

**Title:** Storage Hunter: Clean & Flip

**Short description:** Bid on abandoned storage lockers across 7 global districts, uncover 20 cultural relics, and restore them for huge profits!

**Description:** Hunt for 20 global cultural relics across 7 iconic warehouse districts—from Suburban Self-Storage, Seaport Maritime Lockers, and Beverly Hills Vaults to the 1900 Peking Legation Quarter, Louvre Freeport, Royal Geographic Explorer's Guild, and Cairo & Houston Supreme Archive. Sweep your flashlight through the shutter gap to spot hidden clues, outbid rival hunters, and beware of empty dud lockers and counterfeit appraisal traps! Clear away themed excavation debris, crack Mystery Safes with the Crowbar Timing QTE, then take your discovery to the Workshop for 4-step spatial restoration (Sponge, Wire Brush, Ultrasonic Gun, and Polishing Buffer) to uncover hidden Maker's Seals. Haggle with VIP collectors at the appraisal desk and complete sets in your 20-relic World Heritage Museum Vault to earn passive dividends and Continental Set Bonuses!

**Controls:**
- **Warehouse & Museum Vault:** Click or tap to scan lockers, switch between the 7 global districts, or inspect your 20-relic Museum Vault.
- **Flashlight Auction:** Move the mouse or drag on touch screens across the shutter gap to aim your flashlight and reveal hidden clues; click bid buttons or Pass.
- **Unboxing & Mystery Safe QTE:** Click debris crates to excavate the buried treasure; press `SPACE` or click/tap the strike button in the green sweet spot during the Crowbar Timing QTE to crack the Mystery Safe.
- **4-Step Workshop Restoration & Appraisal:** Select a restoration tool, then hold and drag across the relic canvas to clean mud, remove rust, scan for the hidden Maker's Seal, and buff to a Grade-S mirror shine. Click Appraisal to choose a buyer or haggle with the VIP collector.

**Category:** Casual / Simulation (choose available portal options).

**Features:** Single-player, 20 global relics across 7 themed warehouse districts, flashlight auction peek, crowbar safe QTE, 4-step spatial restoration & Maker's Seal radar, counterfeit/forgery traps, VIP collector haggling, Museum Vault with Continental Set Bonuses, English/Spanish/Simplified Chinese localization, cloud/local saved progress. No multiplayer or backend accounts.

## Account binding

Publisher ownership comes from the Developer Portal account that creates the game and uploads this ZIP. No publisher secret or API key belongs in the HTML.

The SDK Data module stores progress for the current CrazyGames player. Guest progress is stored locally by the platform. The game uses localStorage only when the SDK is unavailable. Real guest-to-account migration, cloud synchronization, and different-user isolation still require platform preview checks with real accounts.

## Local verification

Run from the project root:

```sh
python3 client/tools/build_crazygames.py
python3 client/tests/test_crazygames.py
```

The browser tests use isolated Chrome contexts and a stub SDK. They verify ad callbacks (in a test-only Full configuration), platform mute, duplicate reward protection, cash/loot/canvas persistence, settlement, and 10 official viewport sizes plus mobile portrait. Production Basic mode is separately verified to send no ad requests and retain cash alternatives.

Recreate artwork and preview media:

```sh
python3 client/tools/create_covers.py
python3 client/tools/record_previews.py
```

Videos contain only the real game UI, begin with the corresponding cover, have no audio track, and last approximately 16 seconds. Recording uses the game’s available tools without fast-forwarding.

## Still required before submitting for review

- Confirmed by the developer on 2026-11-09: necessary code/art/audio rights are owned, and this is not a finished template or a 1:1 clone.
- Confirmed by the developer on 2026-11-09: another person has now played the game, satisfying the previously outstanding playtest confirmation.
- Upload files to the portal, run its SDK/preview checks, and resolve any findings.
- Review the final portal metadata and submit for Basic Launch.

The Developer Portal requires the independent-playtest confirmation before opening the submission form. No game record has been created or submitted yet.

## Global Relics Expansion & Certification Polish (v1.1.0-basic)

- **20 Global Cultural Relics & 7 Iconic Warehouse Districts:** Added 9 new museum-grade treasures (`ming_vase`, `jade_seal`, `bronze_ding`, `rembrandt`, `water_lilies`, `benin_mask`, `aztec_mask`, `tiki_totem`, `scarab_amulet`) across 4 new international districts (1900 Peking Legation Quarter, Louvre Freeport, Explorer's Guild, and Supreme Archive), with dynamic Turn-1 reserve scaling so every district is immediately playable.
- **Interactive Auction, Unboxing & Appraisal Systems:** Added Flashlight Shutter Peek clues, Mystery Safe Crowbar Timing QTE, Counterfeit/Forgery Appraisal Traps, 4-Step Spatial Restoration with Maker's Seal Discovery (including auto-discovery via Mirror Buff Finish), VIP Collector Haggle risk/reward, and Museum Vault Continental Set Bonuses (`+$120` per completed district set).
- **Responsive Viewport & SDK Certification Fixes:** Eliminated Warehouse badge overlaps, added ultracompact responsive rules for `800x450` and `844x390` mobile landscape viewports, persisted Mystery Safe and VIP Haggle states across reloads, synchronized `gameplayStart`/`gameplayStop` with the Museum Vault modal, and completed `EN`/`ES`/`ZH` localization.
- **Updated Submission Artwork:** Added `cover_800x450.png` alongside refreshed `1920x1080`, `800x1200`, and `800x800` covers showcasing the flagship global relics, plus refreshed `1920x1080` and `1080x1620` gameplay preview videos.

## Navigation fix (v1.0.2-basic)

Reload now opens the locker selection screen with a Continue saved game action for an unfinished episode. Back to lockers suspends the current episode without clearing its saved masks, collected loot or valuation. Beginning a different auction asks before abandoning an unfinished locker. Cash spent while on the home screen is retained when resuming. Existing v1 saves remain compatible.

The debris counter is retained after exposing a relic and reset for the next auction, fixing repeated unboxing rounds.
