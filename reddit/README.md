# Storage Hunter: Clean & Flip (Reddit Devvit Web — V4 2.5D + Museum Gallery)

Interactive 2.5D illustrated antique restoration, storage auction, pawn counter, and museum gallery game built with PixiJS v8 (`client/v4`) and packaged for Reddit via Devvit Web (`@devvit/web`).

## Core Gameplay Loop
1. **Restoration Workshop**: Scrub grime, rust, and aged varnish off 24 relics across 4 districts while avoiding scratches.
2. **Storage Auctions**: Switch between unlocked districts, flashlight-scan clues, and outbid rival flippers.
3. **Counter & Museum Gallery**: Haggle with collectors (boosted by Curated Showcase synergy) or tap **Keep** to exhibit relics in your animated 2.5D Museum Gallery for passive royalties and visitor ticket tips.

## Data Persistence & Permissions
- **Redis (`permissions.redis: true`)**: Player progress (`sh:v4:save:<userId>`) and the subreddit top-cash leaderboard (`sh:v4:lb:cash`) are stored per subreddit installation via `@devvit/web/server` Redis so progress persists across app updates.
- **Reddit API (`permissions.reddit: true`)**: Used to resolve the signed-in player's username (`reddit.getCurrentUsername`) and create interactive game posts (`reddit.submitCustomPost`) on app install or via the moderator subreddit menu.
- **Strict CSP & Zero External Domains**: All client assets (`game.html`, `game.js`, `splash.html`, `splash.js`, `vendor/pixi.min.js` with `pixi.js/unsafe-eval`, WebP sprites, M4A audio) are bundled locally under `dist/client/` with zero inline scripts and zero `unsafe-eval`.

## Development & Publishing
```bash
cd reddit
npm install
npm run typecheck
npm run build
npm test
```

```bash
npx devvit login
npm run upload
npx devvit install sh_clean_flip_dev
```
