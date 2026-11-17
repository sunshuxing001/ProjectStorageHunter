# CrazyGames overhaul verification

## Phase 0

- Verified the inherited deletion of obsolete Cocos directories, metadata, and draft catalogs; kept the active HTML/catalog/tools, scene/cover assets, all six portraits, and nine audio tracks.
- Preserved all existing uncommitted work.
- Corrected inherited regression assertions for the existing three-step tutorial, Turbo mode, and manual inspection.
- JS syntax: PASS. Build: PASS (11,394,421 bytes, one HTML entry). Full browser regression Check 1–21: PASS.
- Preview recording is deferred until all phases are integrated, as specified in section six.

## Phase 1

- Completed 16×16 alpha-weighted scoring and exact point hit testing (no padded background hits), clipped dirt layers, four distinct tools, delayed foam, manual 6s Turbo, and deliberate 500ms clean-hotspot inspection.
- Replaced the uniform circular stamp with small recessed material/era marks; removed automatic cleaning/radar authentication.
- Reviewed all 24 cutouts; normalized proportions, removed spare photographic plinths, compressed each to <=80 KiB. The very narrow curved sabre retains ~67% transparency in a tight rectangle to preserve its shape (other assets meet 30–65%).
- JS syntax, build (11,276,905 bytes at gate), full regression and added desktop/mobile transparent-background exact-state tests: PASS.

## Phase 2

- Replaced the haul columns with spatial SVG clutter, salvage, safe and crates on one warehouse stage; safe timing now uses a torque arc and crowbar at its latch.
- Embedded the existing recap ledger inside the trading counter; claim returns directly to the next locker, without ROI popup.
- Added continuous 0.85–1.35 offers, patience, persistence, replica mistake shelf and a no-payout counter exit. Duplicate museum disposition is guarded; museum assets and deferred tickets are excluded from cash ROI.
- JS syntax, single-file build (11,717,325 bytes at gate), full regression, exit/sell/museum exact accounting + duplicate/refresh checks: PASS.

## Phase 3

- Added metal shutter-door choices with neutral surface clues, five separately illuminated props plus the relic, torn empty cartons/tyre/shelves for discarded cargo, and a visible molded seam on replicas.
- Removed the dead spoiler-clue dictionary, all outcome-dependent rival budgets/pools, and the fixed ninth-second empty-locker mass fold.
- Added repeatable paddle motion, leading/folded states, keyboard protection and a guarded 600ms all-rivals-folded gavel.
- JS syntax, single-file build (11,864,321 bytes at gate), full Check 1–22 regression: PASS. Seven-viewport scene captures reviewed.

## Phase 4

- Added catalog-driven district processes: three seized fasteners and a gated lower compartment, sequential gold crack repair (+8% completed repair value), and three air-cleaned contacts with a physical power test. Incomplete processes allow normal appraisal but cannot earn S.
- Expanded tools to Lv.5, with 500 / 1,200 / 2,200 / 3,600 cash upgrade costs, final-3% dust suction and broader tools. Added real Rank 5–8 patience / UV locator / reserve discount / VIP ceiling perks.
- Added an eight-wing horizontal glass-case gallery with 4–8 walking/photographing visitors, featured exhibits, a collapsible inventory, and ticket bubbles backed by the existing revenue ledger. Leaving the scene cancels its animation; collection cannot duplicate cash.
- Preserved v1 saves, including missing-field defaults, migration of old 8×8 grids, partial process progress and featured ownership cleanup.
- Check 22 now exercises the shipped bundle: all 24 WebPs decode with alpha, all 24 relics finish their district processes through real tool actions, exact counter accounting, partial/legacy restores, upgrades, visitors, and main-button hit tests at seven viewports. Fixed a hidden legacy ROI button intercepting clicks at 360×540.
- Real pointer timing trials at Lv.1 / Rank 1: one sample for each of the four process kinds, mean 21.2s, all S. These are scripted representative trials, not a measured human-player average across all 24 relics. See `repair-pace-validation.json`.
- Rebuilt four covers; re-recorded real pointer-driven previews without condition-grid or seal overrides. Landscape 1920×1080: 17.529s / 8,301,932 bytes. Portrait 1080×1620: 17.569s / 9,778,257 bytes. Both have nonempty sample tables and no moof fragments. Submission docs synchronized.
- Final section-six gate: JS syntax PASS; standalone build PASS (11,891,818 bytes, budget 18,874,368); browser Check 1–22 PASS (exit 0). Raw results: `browser-regression.json`; manifest/hash and constraints: `final-validation.json`. All nine scene types captured at seven viewports with no horizontal overflow, including the three new processes.
- The Phase 1 sabre framing exception remains: 66.84% transparency for its very narrow curved silhouette (target upper bound 65%); dimensions 768×120, 24,170 bytes. All four mandatory red lines pass.

## Screenshot review: workshop condition badge

- Reproduced the reported grade badge covering all three percentages at 1280×720.
- Replaced absolute badge positioning with an independent grid column; scoped the responsive rule to prevent older mobile padding overrides. Percentages stay unwrapped and labels can wrap within their own column.
- Added geometry assertions for labels, percentages and grade, including C and S at all seven viewports in English, Spanish and Chinese. Added these checks to the full browser suite. Before-fix reproduction failed; after-fix checks pass.
- JS syntax, single-file build and full Check 1–22: PASS (exit 0). Updated preview served at http://127.0.0.1:8000/; current entry is 11,892,345 bytes. Review image: `workshop-metrics-fixed.png`.
- Re-recorded both previews for the new layout; updated media validation and submission metadata. Landscape: 17.554s / 9,933,596 bytes. Portrait: 17.573s / 8,205,293 bytes. Full browser checks validate non-fragmented MP4 sample tables.


## Visual refinement after image-quality review

- Reviewed all 24 source cutouts. Re-extracted the first boombox from its project-owned tracked raster with an antialiased traced silhouette and removed its maker plate. Removed photographic stands from the helmet, ivory mask, wood carving, scarab and turquoise mask using curated masks; preserved the source inputs and saved six versioned derivatives. `visual-retouch-assets.json` records the selected files. Earlier Phase 1 claims about stand removal were incomplete; this pass corrects the remaining supports.
- Replaced round mud/rust blotches with deterministic multiscale mineral/grime texture. Balanced the workshop background saturation and brightness, reduced the dark overlay, enlarged the desktop canvas, and replaced the heavy floating shadow with close ambient/contact shadows.
- Removed the rectangular polish outline and clipped both persistent sheen and Grade-S sweep to the actual relic alpha. Added a visual check of the live FX output for all 24 bundled relics; every sampled transparent exterior pixel remains clear. Cursor/foam particles are deliberately excluded from that surface-only check.
- Moved the portrait upgrade control into normal toolbox flow to avoid overlap with Turbo. Final Check 1–22, including manual completion of all 24 relics, legacy saves, accounting, and seven-viewport hit/geometry assertions: PASS, exit 0. JS syntax and single-file build: PASS; 11,964,362 bytes against the 18,874,368-byte budget. All four guardrails remain satisfied.
- Saved cutout comparisons and 1280×720 / 390×844 dirty/clean checkpoints under `visual-review/`. Clean screenshots use the labelled QA checkpoint helper and are visual review evidence, not manual completion or timing evidence. `visual-render-validation.json` records the independent highlight pixel checks.
- Re-recorded both real-pointer previews: landscape 17.556s / 9,203,675 bytes; portrait 17.584s / 8,585,141 bytes. Browser media audit and Check 21 confirm dimensions, duration and non-fragmented sample tables. Covers retain their existing key art; they do not embed the changed relic cutouts. Submission docs and final manifest/hash record synchronized. Local preview responds HTTP 200 at http://127.0.0.1:8000/.

## Generated-art preparation requested by the user

- New direction: use image generation for all artwork and effects. Do not substitute procedural noise, basic shapes or generic particles; code effects are exceptions only when their visual quality warrants it. The user explicitly selected preparation now and connecting a generation tool later.
- Prepared `generated-art/INVENTORY.md`, `STYLE_GUIDE.md`, `manifest.json` and `prompts.jsonl`: all 39 currently referenced images are mapped to replacement jobs. There are 140 independent generation briefs covering 24 clean relics, 48 registered surface layers, environments and outcome variants, portraits, tools, props, effects, lighting/shadows, museum animation and UI imagery.
- Added `client/tools/prepare_generated_art.py` for repeatable offline preparation. It validates source references, complete coverage, unique task IDs, dependencies, atlas dimensions and a prospective single-file budget. A separate prompt check finds no forbidden IP terms. Proposed entry estimate is 13,214,501 bytes only if repeated data URIs are replaced by shared references; this is a forecast, not a new measured build.
- No images generated, no API calls, no runtime changes. Existing build hash remains `c67318ef8fb6124d291d7ff561165a755ea3b86df86dd95a3f27ee39239217cd`. Validation details: `generated-art/preparation-validation.json`. Gameplay/media acceptance must be rerun after generated assets are integrated.
- Prepared an external-AI handoff at the user's request: `generated-art/storage-hunter-art-handoff.zip` (3,280,835 bytes), containing all 140 standalone prompts, 37 source references, Chinese specifications, first-batch prompts, checklist and delivery-report template. Master PNG resolution is now distinct from runtime size/byte budgets; the cover master is 3840×2160, with a 1920×1080 production base. Verified ZIP integrity, image references, prompt/CSV coverage, atlas dimensions and unchanged game build hash. Reproduce with `prepare_generated_art.py` followed by `create_generation_handoff.py`.

## Review of the first external image delivery

- Located `output/imagegen/storage-hunter/` and its delivery ZIP: 50/140 PNG masters are present, matching the original report's 50 ready / 90 missing statuses. All 50 decode at the specified master sizes; all 41 transparent assets contain real alpha. ZIP CRC and source hashes match.
- Reviewed all delivered subjects in contact sheets, both FX atlases frame by frame, and all eight delivered surface layers over their corresponding clean masters. Five layers contain redrawn object structures (radio controls, watch dial, mask eyes); alpha containment alone does not prove registration. Also flagged the fixed-arc polish atlas and oversized centerpiece in the replica-locker background for revision. Four environment images need style review. Existing clean relics and portraits are candidates to preserve.
- Saved `generated-art/delivery-review/REVIEW.md`, pixel/size/alpha/compression metrics, actual composite examples, 90 missing job prompts and 11 revision/style job prompts. `art-review-feedback.zip` contains a portable instruction/evidence package for the external art AI. Reproduce automated metrics with `python3 client/tools/audit_generated_art.py`; manual findings retain source SHA256 references.
- No delivered images or game files were altered, and the shipping bundle hash is unchanged. Raw PNG total is not treated as a runtime-budget violation; in-memory compression estimates identify later optimization work. This review does not constitute seven-viewport gameplay or final-bundle acceptance of the new images.

## Pre-push verification requested by the user

- Ran the section-six delivery gate again: inline JS syntax PASS; standalone build PASS (11,964,362 bytes, unchanged SHA256); preview recording PASS; browser Check 1–22 PASS, exit 0. Local HTTP binding required running the browser suite outside the filesystem sandbox.
- Re-recorded and audited both silent, non-fragmented MP4s: landscape 17.634s / 8,159,274 bytes; portrait 17.552s / 8,484,822 bytes. Updated submission metadata and verification records.
- Included the 50 delivered PNG masters, original partial-delivery report, complete generation briefs and review/repair package. The duplicate original delivery ZIP is ignored; no delivered artwork has been integrated or declared fully accepted.
- Confirmed the tracked deletions match the Phase 0 Cocos cleanup and Phase 1 JPEG replacements. Local generated game bundles remain ignored and can be regenerated with the build command.

## Review of the second external image delivery · 2026-11-17

- All 140 PNGs delivered: 90 new, 11 revised, 39 unchanged. All decode at the required master sizes; 131 transparent assets have nonempty alpha. ZIP CRC and all 141 file hashes match the extracted directory. Corrected the audit to allow entirely semi-transparent assets, which do not require any fully opaque pixels.
- Preserved the first review and saved a separate `generated-art/delivery-review-round2/` report, per-file classifications, source hashes, all 48 surface comparisons and atlas frame sheets. Added `--out` to the audit to allow separate review directories and included mean deposit alpha measurements, tools, props and emblem contact sheets.
- Required visual revisions: 45 weak deposit layers, nine FX/decal/shadow atlases containing objects/material tiles/labels, selected UI cells, and the replica-locker clue (56 tasks). Two visitor sheets need only alpha-line cleanup. Three additional playback/style recommendations are explicitly advisory; the remaining 79 tasks are retention candidates, pending integration checks.
- Measured 22 relics with only 0.45–6.98% effective area covered above alpha 32 by both surface layers and 0.27–4.65% mean alpha. These measurements support the observed weak before/after difference; they are not a new numerical acceptance threshold. Kept diving mud and the two sabre layers for further integration review.
- The new polish streak and scene material consistency improve on the first delivery. Do not regenerate the clean masters or all environments. Portable second-round instructions, 56 amended prompts and visual evidence are in `art-review-feedback-round2.zip`.
- Review only: no image generation, source-image edits, runtime integration, or new-art gameplay acceptance. The original delivery report's 140 ready claims remain unmodified; independent classifications are in `FILE_REVIEW.csv`. The accepted game bundle remains unchanged.

## Review of the third external image delivery · 2026-11-17

- Confirmed 56 PNGs changed against the second review's stored SHA256 values; 84 are unchanged, including both visitor sheets previously needing alpha cleanup. All 140 images decode at the required sizes with valid transparency; the delivery ZIP CRC and 141 extracted file hashes pass.
- Deposit strength is now visibly higher. Do not reuse round-two weak-coverage measurements or request another blanket redraw of all 45 layers. Static/composite review identifies 17 specific layers containing re-rendered controls, dials, lenses, eyes, circuitry, fabric or ornament structure; 31 other surface layers remain candidates for integration review.
- UV resin now changes topology between cells (web/branches/lightning/spiral/grid/fragments), so it still needs revision. Six previously flagged FX atlases have improved and can be retained as candidates. The power light needs a fixed pivot: frames 4–5 jump approximately 239px vertically in a 512px master cell. Gold-repair guide lines and the two unchanged visitor borders require alpha cleanup.
- Saved `generated-art/delivery-review-round3/`: 18 specific revision prompts, four postprocess instructions, per-file classifications, original source hashes, detailed crops and frame comparisons. Four additional playback/style checks are advisory; 114 other tasks are retention candidates. `art-review-feedback-round3.zip` is the portable review package.
- Source PNGs and the original report remain untouched. The accepted game bundle SHA256 is unchanged. This review includes no image generation, runtime integration or new-art gameplay acceptance.

## Review of the fourth external image delivery · 2026-11-17

- Confirmed exactly 22 PNGs changed against round three, matching its 18 rework and four postprocess tasks; 118 PNGs and all clean masters remain unchanged. All 140 decode at the required sizes; all 131 transparent assets have nonempty alpha. Delivery ZIP CRC and all 141 extracted file hashes pass.
- Reviewed all 48 layer composites, both-layer/local-erase comparisons for the 11 affected relics, six native-resolution crops, and changed FX/visitor frames over white, brown and dark blue. No clear recurrence of the previous displaced duplicate landmarks was observed. The 17 revised surface layers are integration candidates; their strong contour-following deposits still require real-brush and runtime-size visual review.
- UV resin now holds one seam with a rise/fall intensity sequence. Power-contact active-frame bounding-box centers stay within a 1px range in each axis; the previous approximately 239px jump is gone. Kintsugi crop lines and teal/plum visitor rectangles are no longer visible in the reviewed composites.
- No mandatory external rework or alpha-cleanup task remains from this review. Saved independent round-four findings, 140 per-file classifications/hashes, comparison evidence and validation in `generated-art/delivery-review-round4/`. Existing four playback/style advisories remain; also document gold-branch changes and plum idle motion for integration review. No new rework ZIP is needed.
- Original PNGs, original delivery report and shipping bundle remain untouched. Bundle SHA256 stays `c67318ef8fb6124d291d7ff561165a755ea3b86df86dd95a3f27ee39239217cd`. This is static/per-frame/composite review, not final acceptance of new artwork in the game. Full section-six checks remain necessary after integration.

## Generated artwork integration · 2026-11-17

- Integrated the approved 140-master delivery: 139 game assets plus separate cover art. Added a deterministic derivative packer and hash manifest; all PNG masters and the original delivery report match the fourth review/delivery ZIP. Raster image bytes total 11,729,951; no external generation call or source-image rewrite.
- Replaced relic triplets, scenes, portraits, tools, props, icons, workshop FX, museum cases and visitors. Deposits share the clean-frame transform and alpha mask. Gold repair reveals a fixed atlas cell; idle visitors use the stable supplied frame.
- Preserved the v1 save key with an art revision. Old bitmaps migrate from saved grids; new local brush snapshots resume. Reapplied alpha after snapshot scaling, added fallback for damaged snapshots, moved repair points safely inside silhouettes and removed the old unboxing black plate.
- Shared image bootstrap embeds each derivative once and retains atlas dimensions. Final HTML 17,293,027 bytes, ZIP 12,359,022 bytes, SHA256 `8f1d513796790f288c69d956be16a4053eb33764613178c1256740719474f944`; below the 18 MiB hard gate. The original 15 MiB working estimate was exceeded.
- Section-six syntax/build/video/browser gates PASS; Check 1–22 exit 0. Added generated-image decode/dimensions, real-pointer surface erasure, new-art refresh and legacy-image migration checks. All 24 relic processes, seven viewports, SDK hooks, localization/content rules and exact background-state preservation pass.
- Captured nine final-bundle scenes at all seven sizes; reviewed desktop/mobile sheets, alpha-masked highlight tests and video samples. Rerecorded videos: landscape 17.545s / 8,296,824 bytes; portrait 17.57s / 8,486,682 bytes; both non-fragmented MP4s with nonempty samples. Updated four covers, submission instructions and current validation records.
- Evidence: `generated-art/integration-review/REVIEW.md` and `generated-art/integration-validation.json`. The prior phase/review records above are historical; current imagery is integrated.
