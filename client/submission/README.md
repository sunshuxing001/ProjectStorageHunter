# Storage Hunter: Clean & Flip — Basic Launch

## Upload files

- Game: `../storage_hunter_crazygames_v1.0.2-basic.zip`
- Landscape cover: `cover_landscape_1920x1080.png`
- Portrait cover: `cover_portrait_800x1200.png`
- Square cover: `cover_square_800x800.png`
- Landscape video: `preview_landscape_1920x1080.mp4`
- Portrait video: `preview_portrait_1080x1620.mp4`

The ZIP is a self-contained HTML5/Canvas build with `index.html` at its root. It loads only the official CrazyGames SDK externally. Submit it as HTML5, not as a Cocos engine export. The Cocos project in `assets/` is an independent implementation and is not included in this upload.

This build explicitly uses `RELEASE_MODE = 'basic'`: it does not request midgame or rewarded ads. Video offers are hidden. Players may purchase optional scanner and payout bonuses with earned in-game cash. No real-money purchases are present. Initial player funds are $1,250.

Use desktop-only support for the initial launch. Responsive desktop layouts are tested; real mobile Safari and touch-device QA are still outstanding.

## Suggested portal metadata

**Title:** Storage Hunter: Clean & Flip

**Short description:** Bid on abandoned storage lockers, uncover forgotten treasures, and restore them for profit.

**Description:** Explore three abandoned storage lockers, compete against AI bidders, and discover the valuables hidden inside. Clear away clutter, sell your smaller finds, then restore the main treasure with a sponge, wire brush, ultrasonic cleaner, and polishing paste. Balance cleaning and damage to improve its appraisal, sell your discovery, and grow your cash balance.

**Controls:** Use the mouse to select a locker, place bids, clear debris, and sell items. Choose a restoration tool, then hold and drag over the object to clean it. Use the appraisal button when you are ready to sell.

**Category:** Casual / Simulation (choose available portal options).

**Features:** Single-player, AI auction rivals, English/Spanish/Simplified Chinese, saved progress. No multiplayer or backend accounts.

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

## Navigation fix (v1.0.2-basic)

Reload now opens the locker selection screen with a Continue saved game action for an unfinished episode. Back to lockers suspends the current episode without clearing its saved masks, collected loot or valuation. Beginning a different auction asks before abandoning an unfinished locker. Cash spent while on the home screen is retained when resuming. Existing v1 saves remain compatible.

The debris counter is retained after exposing a relic and reset for the next auction, fixing repeated unboxing rounds.
