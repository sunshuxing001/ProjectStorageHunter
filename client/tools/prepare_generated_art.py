"""Prepare provider-neutral image briefs and audit coverage; never call a generation API.

Run from the project root: python3 client/tools/prepare_generated_art.py
This only writes review documents under docs/overhaul/generated-art/.
"""
from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CLIENT = ROOT / 'client'
OUT = ROOT / 'docs/overhaul/generated-art'
ASSETS = 'assets/resources/items/generated/'
RAW = 'output/imagegen/storage-hunter/'
STYLE = (
    'Premium antique-restoration game art, tactile realistic materials with deliberately readable forms. '
    'Warm soft key light from upper left, restrained cool fill, coherent exposure and neutral material color. '
    'Fine scratches, believable metal, wood and cloth; crisp silhouette, controlled detail, no plastic filter. '
    'No brand names, logos, watermarks, readable lettering, numerals, screenshots, UI chrome, presentation borders or baked text. '
    'Do not imitate a named artist or an existing game. This is production raster artwork, not an SVG or code mockup.'
)

SUBJECTS = {
    'mechanic': '1980s silver dual-cassette portable radio, two circular speakers, equalizer and slim aerials',
    'mansion': 'Victorian gold pocket watch, ivory dial, unlettered fine tick marks, winding crown and bow',
    'collector': 'medieval steel great helm with riveted brass cross reinforcement and authentic vent holes',
    'gramophone': 'early twentieth-century gramophone, large brass horn, dark polished wooden cabinet',
    'leica': '1950s silver and black leather mechanical rangefinder camera with a glass lens',
    'diving': 'early twentieth-century copper deep-sea diving helmet, round glass ports and brass fittings',
    'faberge': 'original imperial-style cobalt enamel jeweled egg, gold filigree, elegant integrated feet',
    'arcade': 'late 1970s green arcade circuit board, discrete chips, connectors and bundled colored wires',
    'sextant': 'eighteenth-century brass marine sextant, graduated arc without numbers, telescope and mirrors',
    'sabre': 'early nineteenth-century curved cavalry sabre with ornate brass hilt and blued steel blade',
    'apollo': '1960s mechanical spaceflight chronograph with black dial, three subdials and steel bracelet',
    'ming_vase': 'fifteenth-century blue-and-white porcelain meiping vase, original dragon-inspired decoration',
    'jade_seal': 'eighteenth-century dark green jade seal with an intricate dragon finial and silk tassel',
    'bronze_ding': 'ancient Chinese ritual bronze ding vessel, three sturdy legs, raised handles and geometric relief',
    'rembrandt': 'original seventeenth-century Dutch-style oil portrait of an anonymous collector in a carved gold frame',
    'water_lilies': 'original pond-and-lily oil painting with loose natural brushwork in a carved gold frame',
    'benin_mask': 'sixteenth-century West African ivory-colored royal pendant mask with intricate carved headdress',
    'aztec_mask': 'fifteenth-century Mesoamerican turquoise mosaic serpent mask with gold accents',
    'tiki_totem': 'eighteenth-century Polynesian carved hardwood navigator figure with shell inlays and rope detail',
    'scarab_amulet': 'ancient Egyptian gold winged scarab pectoral with blue stone, turquoise inlay and hanging pendants',
    'genesis_vault': 'compact early digital-era brushed metal cryptographic safe, brass lock and angular housing',
    'intel_4004': 'early 1970s ceramic microprocessor and small silicon wafer inside a lined wooden presentation case',
    'apple_1': '1970s handmade hobby-computer circuit board with discrete chips, capacitors and simple wooden base',
    'euv_wafer': 'modern circular semiconductor wafer, restrained iridescent micro-patterns and dark rim',
}


def prepare():
    html = (CLIENT / 'restoration_demo.html').read_text()
    catalog = json.loads((CLIENT / 'data/content_catalog.json').read_text())
    assert set(SUBJECTS) == set(catalog['relics']), 'Update all relic briefs when the catalog changes'
    counts = Counter(re.findall(r'assets/resources/items/generated/([a-zA-Z0-9_.-]+\.(?:jpg|png|webp))', html))
    jobs = []

    def add(key, kind, subject, consumers, *, size=(768, 768), alpha=True, budget_kib=80,
            refs=(), dependencies=(), replace=(), layout=None, bundled=True, extra=''):
        filename = 'art_v3_' + key.replace('.', '_') + ('.webp' if alpha else '.jpg')
        prompt = f'Use case: stylized-concept\nAsset type: {kind}\nSubject: {subject}\nStyle: {STYLE}\n'
        if alpha:
            prompt += ('Background: genuine transparent RGBA; no floor plane or display stand. '
                       'Preserve thin edges and internal openings. If the selected model cannot emit alpha, '
                       'use a single flat #FF00FF key background for later extraction; never draw a checkerboard.\n')
        if layout:
            prompt += f'Layout: {layout["columns"]} columns by {layout["rows"]} rows, {layout["count"]} cells in row-major order, equal cells, '
            prompt += ('stable framing and pivot in every cell; no labels or grid lines; each cell has a clear empty gutter. '
                       + layout['sequence'] + '\n')
        if extra:
            prompt += f'Constraints: {extra}\n'
        if key == 'scene.cover':
            raw_size = [3840, 2160]
        elif not alpha:
            raw_size = [2048, 1152]
        elif layout:
            raw_size = [dimension * 2 for dimension in size]
        elif kind == 'character portrait':
            raw_size = [1024, 1280]
        elif kind == 'scene layer':
            raw_size = [1024, 1536]
        else:
            raw_size = [1024, 1024]
        prompt += (f'Delivery: PNG master, {raw_size[0]} x {raw_size[1]} pixels, sRGB, '
                   + ('true RGBA transparency' if alpha else 'opaque RGB')
                   + '. This is the master resolution; do not apply the runtime WebP/JPEG byte budget to this master.\n')
        jobs.append(dict(id=key, kind=kind, status='awaiting_image_generation', prompt=prompt,
                         references=[dict(path=p, role=role) for p, role in refs], dependsOn=list(dependencies),
                         replaces=list(replace), runtimeConsumers=consumers,
                         rawOutput=RAW + key.replace('.', '_') + '.png',
                         productionOutput='client/' + ASSETS + filename,
                         productionSize=list(size), requiresAlpha=alpha,
                         rawSize=raw_size, rawFormat='PNG', rawColorSpace='sRGB',
                         maxPackedBytes=budget_kib * 1024, includeInGameBundle=bundled,
                         atlas=layout))

    # One clean master per relic. All later edits are registered to that approved master.
    for index, (key, item) in enumerate(catalog['relics'].items(), 1):
        clean_id = f'relic.{key}.clean'
        original = 'client/' + item['texture']
        stem = Path(item['texture']).stem.removesuffix('_refined')
        replacements = [name for name in counts if Path(name).stem.removesuffix('_refined') == stem]
        add(clean_id, 'relic cutout', SUBJECTS[key],
            ['CONTENT_CATALOG.relics.' + key + '.texture', 'RELIC_TEXTURE_MAP', 'all static relic img src references', 'museum/appraisal/auction thumbnails'],
            refs=[(original, 'shape and subject reference; replace visual finish')], replace=replacements,
            extra='Single whole object, centered, proportional front/high-angle catalog view, long side occupies 82–90% of frame. '
                  'No separate photographic plinth, support rod, scenery, baked cast shadow or cropping. Use a proportional production frame for very long/narrow objects. '
                  'Keep 30–65% transparent pixels where physically possible; preserve the entire silhouette.')
        for layer, material in [('mud', 'dry irregular cellar dirt, dust trapped in recesses, small caked deposits'),
                                ('corrosion', 'material-appropriate oxidation, tarnish, stain or aged residue; no iron rust on porcelain, paper, jade or gold')]:
            add(f'relic.{key}.{layer}', 'registered surface layer', material + ' on ' + SUBJECTS[key],
                ['drawMudLayer' if layer == 'mud' else 'drawRustLayer', 'applyObjectSilhouetteMaskToDirtLayers'],
                budget_kib=32, refs=[(RAW + clean_id.replace('.', '_') + '.png', 'approved edit target; exact geometry and pixels to preserve')],
                dependencies=[clean_id],
                extra='Create a surface-deposit-only RGBA overlay aligned exactly to the approved clean image. '
                      'Same canvas, camera, object position, scale and silhouette. No additional object copy or background. '
                      'Deposits follow crevices and material contours; avoid regular circles, radial blobs and uniform noise. '
                      'If the provider requires generating a dirty composite first, return it with exact registration for a reviewed extraction pass; '
                      'do not silently ship a shifted or doubled object. Texture content must be generated artwork, never procedural noise.')

    scenes = [
        ('locker', 'dense abandoned storage bay with shelves, believable clutter and clear foreground interaction space',
         ['storage_locker_interior_scene.jpg'], ['auction scene', 'unboxing scene', 'flashlight reveal background']),
        ('locker_empty', 'abandoned storage bay with visibly torn empty cartons, collapsed packing material, worn tyre and bare shelving; no hidden treasure',
         [], ['auction empty_junk visual evidence', 'flashlight reveal background']),
        ('locker_replica', 'abandoned storage bay with an anonymous partially covered decorative object; visible low-quality molded plastic join and mismatched cheap finish in its exposed corner',
         [], ['auction counterfeit visual evidence', 'flashlight reveal background']),
        ('workbench', 'strict high-angle walnut restoration bench, broad central empty leather pad, peripheral brush, lamp and tray',
         ['workbench_wood_refined.jpg'], ['#screen-workshop background']),
        ('counter', 'antique dealer counter, walnut and bottle-green velvet, quiet rear wall and empty display surface',
         ['appraisal_counter_bg.jpg'], ['#modal-appraisal background']),
        ('warehouse', 'three shuttered storage bays, believable weathered metal, empty door-number plates and shallow foreground',
         [], ['#screen-warehouse', 'warehouse shutter surfaces']),
        ('museum', 'side-on museum corridor, continuous floor, empty wall bays and warm gallery lighting; no people or exhibits',
         [], ['#museum-corridor background']),
        ('clubhouse', 'compact antique collectors clubhouse, comfortable timber interior, uncluttered central view',
         [], ['#screen-sanctuary background']),
        ('cover', 'original antique restoration key art: open storage bay, copper diving helmet, blue-white vase, silver cassette radio and restoration tools',
         ['cover_keyart_bg.jpg'], ['create_covers.py', 'four portal cover crops']),
    ]
    for key, subject, replace, consumers in scenes:
        add('scene.' + key, 'environment artwork', subject, consumers, size=(1920, 1080) if key == 'cover' else (1280, 720), alpha=False,
            budget_kib=200 if key != 'cover' else 500, replace=replace, bundled=key != 'cover',
            refs=[('client/' + ASSETS + name, 'composition reference') for name in replace],
            extra='Wide composition with important subjects within the central crop for mobile. Keep gameplay overlay regions quiet. '
                  'No baked buttons, lettering, prices, people or item labels. Cover only: leave the upper-left 22% by 18% clear for the platform badge; '
                  'compose the actual title separately in the existing cover tool.')

    characters = [
        ('auctioneer_dan', 'friendly seasoned auctioneer, silver hair, waistcoat, confident welcoming expression'),
        ('player_dennis', 'young adult collector, practical denim work clothes, approachable alert expression'),
        ('rival_dave', 'middle-aged broad collector, dark work jacket, assertive competitive expression'),
        ('rival_mary', 'adult gallery curator, elegant practical clothing, attentive analytical expression'),
        ('rival_darrell', 'outdoorsy adult collector, worn leather and cotton, playful confident expression'),
        ('vip_collector', 'older private collector, tailored restrained clothing, discerning calm expression'),
    ]
    for key, subject in characters:
        old = 'char_' + key + '.jpg'
        add('character.' + key, 'character portrait', subject, ['auction bidder cards', 'collector counter', 'mentor UI'],
            size=(512, 640), budget_kib=60, replace=[old],
            refs=[('client/' + ASSETS + old, 'identity/composition reference')],
            extra='Original fictional person, waist-up crop, hands inside frame where visible, coherent proportions and skin detail. '
                  'Neutral pose suitable for later animated transforms; face must remain readable at 64px. No celebrity likeness.')

    props = {
        'debris_box': 'crushed taped cardboard carton, frayed edges and believable folds',
        'debris_wood': 'two weathered planks with nail heads and splintered ends',
        'debris_web': 'dust-laden loose canvas cover with a few irregular cobweb threads',
        'debris_parts': 'rusty closed steel toolbox with real hinges and handle',
        'debris_paper': 'bundle of aged paper with abstract non-readable marks',
        'debris_cement': 'torn cement sack and a small heap of irregular stone pieces',
        'clutter_crate': 'small timber slat crate, rough grain and corner fasteners',
        'clutter_tarp': 'folded dusty green canvas draped over an anonymous low form',
        'clutter_case': 'old leather instrument case with brass clasps',
        'secondary_camera': 'unbranded compact vintage camera, simple readable silhouette',
        'secondary_token': 'small collectible brass medallion with abstract relief, no lettering',
        'salvage': 'compact pile of salvageable metal, folded canvas and worn crate fragments',
        'heavy_safe': 'heavy antique steel safe, brass dial, visible hinges and lock latch',
        'mystery_chest': 'sealed small wooden chest, iron bands, prominent latch and lid seam',
    }
    for key, subject in props.items():
        replace = {'salvage': ['salvage_scrap_crate.jpg'], 'heavy_safe': ['antique_heavy_safe.jpg'],
                   'mystery_chest': ['antique_mystery_chest.jpg']}.get(key, [])
        add('prop.' + key, 'interactive prop cutout', subject,
            ['CUSTOM_PROP_SVGS', '#unboxing-scene-stage', 'flashlight prop hotspots'], size=(512, 512), budget_kib=40,
            replace=replace, refs=[('client/' + ASSETS + name, 'subject/composition reference') for name in replace],
            extra='One isolated object, coherent three-quarter warehouse perspective. No floor rectangle, outline glow or text. '
                  'Keep the latch, handle and clickable mass visible.')

    tools = {
        'sponge': 'yellow porous cleaning sponge with green scrub pad, slightly damp edge',
        'wirebrush': 'wooden-handled brass wire brush with individually readable bristles',
        'ultrasonic': 'compact ultrasonic cleaning nozzle, brushed steel tip and dark practical grip',
        'polish': 'handheld rotary polisher with soft felt wheel and dark green housing',
        'loupe': 'small brass-rimmed optical magnifier with real glass and dark handle',
        'uv': 'compact black ultraviolet inspection flashlight with violet lens glass',
        'kintsugi': 'fine restoration pen with gold paste, small precise nib',
        'air': 'rubber air blower with narrow nozzle for electronic restoration',
        'crowbar': 'short forged steel crowbar with curved working tip',
    }
    for key, subject in tools.items():
        add('tool.' + key, 'tool cutout', subject, ['tool rack', 'drawToolCursor', 'inspection tools', 'safe crowbar'],
            size=(256, 256), budget_kib=24,
            extra='Single physical tool at a readable slight diagonal, complete silhouette, working tip clearly visible. '
                  'No abstract lightning bolt, emoji, UI badge or diagram. Runtime pointer transform may move or rotate this raster.')

    effects = {
        'foam': ('dense wet microbubble foam gathering, spreading and breaking into irregular transparent suds', 'gather, spread, crest, thin, pop, dissolve, dissipate, clear'),
        'brush_contact': ('close-up dry bristle-contact scrape with fine metallic dust and short uneven contact streaks', 'touch, flex, scrape, shed dust, trail, release, fade, clear'),
        'rust_flakes': ('small irregular copper-brown corrosion flakes lifting and scattering, with very few tiny warm sparks', 'lift, split, scatter, spread, drift, fall, fade, clear'),
        'mist_jet': ('a short fine ultrasonic mist jet and small refractive droplets', 'begin, gather, jet, peak, spread, thin, fade, clear'),
        'polish': ('a restrained curved white specular glint with soft anisotropic light streaks and tiny natural glints', 'begin, grow, sweep, crest, pass, soften, fade, clear'),
        'reveal': ('a short elegant warm discovery glint, a few dust motes and a gentle light bloom', 'begin, grow, reveal, peak, scatter, settle, fade, clear'),
        'coin': ('a single unlettered brass coin rotating in place, physically coherent metal reflections', 'front, quarter turn, edge, rear quarter, back, rear quarter, edge, front quarter'),
        'debris_dust': ('small localized puff of dry warehouse dust and a few irregular fragments', 'impact, expand, scatter, spread, settle, thin, fade, clear'),
        'uv_resin': ('subtle irregular synthetic-resin seam fluorescing violet and green under ultraviolet inspection', 'dark, light, glow, bright, glow, soften, fade, dark'),
        'kintsugi': ('a thin wet gold repair seam with fine irregular ceramic edge detail', 'start, deposit, bridge, settle, bind, brighten, cure, cured'),
        'air_puff': ('a short clean air puff lifting fine dust from a contact point, without a cartoon shock ring', 'start, jet, lift, scatter, thin, settle, fade, clear'),
        'camera_flash': ('a small lens-shaped white photographic flash with brief natural bloom', 'dark, bright, fade, clear'),
        'power_contact': ('small electronic contact indicator acquiring a restrained blue-green emissive glow', 'off, charge, flicker, stabilize, on, on, on, on'),
        'scratch_decals': ('eight distinct fine surface abrasion decals, controlled pale metal scratches without a geometric pattern', 'eight independent scratch variations, not temporal frames'),
        'hallmark_decals': ('eight tiny recessed non-linguistic maker motifs, one per period/material, physically incised without a uniform seal shape', 'steel, brass, copper, porcelain, jade, wood, gilded frame, circuit substrate; independent variants'),
        'screw_states': ('a single small slotted steel fastener, physically consistent head and body', 'seated, turning, lifted, removed'),
        'contact_shadow': ('soft physically lit contact-shadow pool for a small object on warm leather, irregular penumbra and dense close contact, no visible object', 'eight independent aspect-ratio variations from compact to wide; static variants'),
        'flashlight': ('subtle handheld inspection light cone with realistic soft falloff and a few suspended dust particles, no lamp', 'eight independent beam variations, stable direction and origin; static variants'),
        'gallery_spotlight': ('restrained warm museum light shaft with a soft elliptical pool, sparse natural airborne dust and no star shapes', 'eight independent light variations; static variants'),
        'shutter_dust': ('fine dust shaken loose from the bottom of an old moving steel shutter', 'start, fall, scatter, drift, settle, thin, fade, clear'),
        'gavel_impact': ('small sharp localized dust impact and restrained warm highlight for a wooden auction gavel striking its block', 'approach, contact, impact, spread, settle, thin, fade, clear'),
    }
    for key, (subject, sequence) in effects.items():
        cells = 4 if key in ('camera_flash', 'screw_states') else 8
        layout = dict(columns=4, rows=cells // 4, count=cells, cellSize=[256, 256], fps=24,
                      playback='variants' if key in ('scratch_decals', 'hallmark_decals', 'contact_shadow', 'flashlight', 'gallery_spotlight') else 'loop' if key == 'coin' else 'once',
                      sequence=sequence, gutterPixels=8, pivot=[0.5, 0.5])
        kind = ('lighting/shadow atlas' if key in ('contact_shadow', 'flashlight', 'gallery_spotlight') else
                'surface decal atlas' if layout['playback'] == 'variants' else 'effect atlas')
        consumers = {
            'coin': ['GOLD_COIN_SVG', 'spawnMoneyFX'],
            'debris_dust': ['spawnDebrisFX'],
            'uv_resin': ['drawStampSeal', 'UV inspection'],
            'hallmark_decals': ['drawStampSeal', 'loupe inspection'],
            'kintsugi': ['renderRestorationProcess'],
            'screw_states': ['renderRestorationProcess', '.process-screw'],
            'power_contact': ['powerRestoredObject', 'renderRestorationProcess'],
            'camera_flash': ['animateMuseumVisitors', '.visitor-flash'],
            'contact_shadow': ['renderLoadedRelic contact shadow'],
            'flashlight': ['updateFlashlightBeamAt', 'flashlight visibility mask'],
            'gallery_spotlight': ['renderMuseumGallery', '.gallery-spotlight'],
            'shutter_dust': ['#warehouse-shutter-fx', 'auction shutter animation'],
            'gavel_impact': ['auction gavel animation', 'auction sold transition'],
            'polish': ['drawPersistentPolishGloss', 'ensureWorkshopFXLoop wsShineSweep'],
        }.get(key, ['ensureWorkshopFXLoop'])
        add('fx.' + key, kind,
            subject, consumers,
            size=(1024, cells // 4 * 256), budget_kib=80, layout=layout,
            extra='Only the effect, no tool, object, words or backdrop. Ordered cells must have continuous lighting and matching position. '
                  'All visual texture is generated raster content. No generated grid can ship without frame-by-frame inspection. '
                  'Polish, resin, scratch and restoration-surface effects are clipped by the object alpha at runtime. '
                  'Free flying dust, coins, contact shadows and environmental lighting use their own scene layers.')

    for key, clothing in [('ochre', 'ochre cotton jacket'), ('teal', 'muted teal coat'),
                           ('plum', 'muted plum cardigan'), ('sand', 'sand-colored linen jacket')]:
        layout = dict(columns=4, rows=2, count=8, cellSize=[128, 192], fps=8, playback='state-driven',
                      sequence='cells 1–4: complete walk cycle; cells 5–6: idle breathing; cells 7–8: raise a compact camera and take a photo',
                      gutterPixels=8, pivot=[0.5, 0.94])
        add('visitor.' + key, 'museum visitor atlas', 'original adult museum visitor in ' + clothing,
            ['renderMuseumGallery', 'animateMuseumVisitors'], size=(512, 384), budget_kib=80, layout=layout,
            extra='Side/front three-quarter gallery view, feet on exactly the same baseline, identical character and scale in all cells. '
                  'Both legs and arms must be plausible; readable at a displayed height of 68px. Flash uses a separate effect atlas.')

    for key, subject in [('case_back', 'walnut museum display cabinet back and plinth, empty opening'),
                          ('case_glass', 'subtle transparent museum glass front and thin brass edge reflections, empty center'),
                          ('shutter', 'front-facing rolled steel storage shutter, physical slats, latch and unlettered brass number plate')]:
        add('setpiece.' + key, 'scene layer', subject,
            ['.gallery-case' if key.startswith('case') else '.unit-card', 'DOM hit targets remain semantic'],
            size=(512, 768), budget_kib=56,
            extra='No baked relic, person or lettering. Display case layers must align exactly and leave the middle free for the actual relic.')

    block = html.split('const UI_ICONS = {', 1)[1].split('\n                    };', 1)[0]
    icon_keys = re.findall(r"^\s*(?:'([^']+)'|([a-zA-Z][a-zA-Z0-9]*)):\s*'<svg", block, re.M)
    icon_keys = [a or b for a, b in icon_keys]
    add('ui.icons', 'small illustrated UI icon atlas', 'a coherent set of small brass, enamel and leather pictograms',
        ['UI_ICONS', 'uiIcon; preserve accessible labels and focus targets'], size=(1024, 640), budget_kib=96,
        layout=dict(columns=8, rows=5, count=len(icon_keys), cellSize=[128, 128], fps=0, playback='variants',
                    sequence='Each cell depicts this semantic item in exact order: ' + ', '.join(icon_keys) + '. Unused cells are transparent.',
                    gutterPixels=12, pivot=[0.5, 0.5]),
        extra='No labels, emoji glyphs or text. Simplify physical forms for recognition at 20px. No dense miniature scenes.')
    add('ui.emblem', 'loading emblem', 'small brass auction gavel emblem with dark wooden handle',
        ['.loading-emblem'], size=(128, 128), budget_kib=16, replace=['ui_gavel_emblem.png'])

    covered = {name for job in jobs for name in job['replaces']}
    assert not (set(counts) - covered), f'Uncovered current images: {set(counts) - covered}'
    ids = {job['id'] for job in jobs}
    assert len(ids) == len(jobs)
    for job in jobs:
        assert set(job['dependsOn']) <= ids
        if job['atlas']:
            atlas = job['atlas']
            assert atlas['count'] <= atlas['columns'] * atlas['rows'], job['id']
            assert job['productionSize'] == [atlas['columns'] * atlas['cellSize'][0], atlas['rows'] * atlas['cellSize'][1]], job['id']
        for reference in job['references']:
            if reference['role'].startswith('approved edit target'):
                continue  # This input is produced by an explicit earlier dependency.
            assert (ROOT / reference['path']).is_file(), reference

    bundle = (CLIENT / 'crazygames_build/index.html').read_text()
    embedded = list(re.finditer(r'data:((?:image|audio)/[a-z0-9+.-]+);base64,([A-Za-z0-9+/=]+)', bundle))
    image_chars = sum(len(m.group(0)) for m in embedded if m.group(1).startswith('image/'))
    retained_bytes = len(bundle.encode()) - image_chars
    raster_budget = sum(j['maxPackedBytes'] for j in jobs if j['includeInGameBundle'])
    estimate = retained_bytes + 4 * ((raster_budget + 2) // 3)
    assert estimate < 15 * 1024 * 1024, 'The proposed art budget needs reduction'
    inventory = [dict(file=name, references=count, bytes=(CLIENT / ASSETS / name).stat().st_size,
                      replacementJobs=[j['id'] for j in jobs if name in j['replaces']]) for name, count in counts.items()]
    manifest = dict(schemaVersion=1, status='prepared_only_no_images_generated',
                    userDirection='Use generated raster images and effects; retain code effects only when visually exceptional.',
                    generationProvider=None, apiCallsMade=0, gameSourceModified=False,
                    calibrationJobs=['scene.workbench', 'relic.mechanic.clean', 'fx.foam', 'fx.polish'],
                    generationPolicy='Generate only after a tool is connected. Validate the four calibration outputs, then attach the approved relevant outputs as style references for subsequent assets. Do not claim prepared jobs as completed images.',
                    currentReferencedImages=len(counts), currentInventory=inventory,
                    jobCount=len(jobs), countsByKind=dict(Counter(j['kind'] for j in jobs)),
                    style=STYLE, requiredViewports=[[1280,720],[1920,1080],[907,510],[800,450],[390,844],[844,390],[360,540]],
                    budget=dict(hardEntryBytes=18874368, workingEntryBytes=15*1024*1024,
                                approvedPackedRasterBytes=raster_budget, retainedCodeAndAudioEstimateBytes=retained_bytes,
                                estimatedEntryBytesWithSingleInlining=estimate,
                                assumption='Every production image/atlas is inlined once and reused by reference. Existing repeated inline literals must be deduplicated before integration; this is a forecast, not a measured build.'),
                    jobs=jobs)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    (OUT / 'prompts.jsonl').write_text(''.join(json.dumps(j, ensure_ascii=False) + '\n' for j in jobs))
    lines = ['# 全量生成素材清单', '', '**状态：仅完成素材准备；尚未生成新图，未替换当前游戏画面。**', '',
             f'已覆盖当前 HTML 引用的全部 {len(counts)} 张图片，另包含封面、运行时代码绘制的工具、道具、游客和特效。', '',
             f'生成任务共 {len(jobs)} 项；`prompts.jsonl` 每行是一项独立任务，包含提示词、参考图角色、依赖和输出规格。它是与供应商无关的任务清单，不能直接视为已执行的 API 批处理。', '',
             '| 类型 | 任务数 |', '| :--- | ---: |']
    lines += [f'| {kind} | {count} |' for kind, count in manifest['countsByKind'].items()]
    lines += ['', '## 当前图片覆盖', '', '| 当前文件 | 引用次数 | 替换任务 |', '| :--- | ---: | :--- |']
    lines += [f'| `{i["file"]}` | {i["references"]} | '+', '.join(f'`{key}`' for key in i['replacementJobs'])+' |' for i in inventory]
    lines += ['', '## 代码绘图替换入口', '',
              '| 当前入口 | 目标素材 |', '| :--- | :--- |',
              '| `drawSurfaceDeposits` / `drawMudLayer` / `drawRustLayer` | 24 对已对齐的泥垢、腐蚀图层 |',
              '| `TOOL_SVG_ICONS` / `drawToolCursor` / `PROCESS_TOOLS_HTML` | 9 件工具实物图 |',
              '| `CUSTOM_PROP_SVGS` / `.debris-icon` / 手电道具 | 14 件仓库道具图 |',
              '| `ensureWorkshopFXLoop` / `drawPersistentPolishGloss` / 扫光 | 泡沫、雾滴、锈屑、抛光等生成序列帧 |',
              '| `spawnMoneyFX` / `spawnDebrisFX` | 金币旋转、扬尘及碎片图集 |',
              '| `drawStampSeal` / UV 补胶缝 | 材质刻痕贴花、UV 荧光缝图集 |',
              '| `renderRestorationProcess` | 金缮、螺丝状态、气吹与通电图集 |',
              '| `renderMuseumGallery` / `animateMuseumVisitors` | 4 套游客动作、玻璃与展柜分层、相机闪光 |',
              '| `.unit-card` / 卷帘绘制 | 实拍质感卷帘与空白门牌图层 |',
              '| `UI_ICONS` / `GOLD_COIN_SVG` / 加载图标 | 生成图标图集、金币序列、拍卖锤图 |', '',
              '## 体积预算', '',
              f'- 全部拟入包图片、图集压缩上限合计：{raster_budget:,} 字节。封面原图不入游戏包。',
              f'- 按每个素材只内联一次估算，连同当前代码及音频约 {estimate:,} 字节，工作预算 15 MiB，硬上限 18,874,368 字节。',
              '- 当前打包缓存避免了重复编码，但会把相同 data URI 再次写入 HTML；接入时必须改成共享素材表，避免保险箱等重复引用放大体积。',
              '- 以上为接入前预算，并非新构建实测结果。生成完成后以 build-manifest.json 为准。', '',
              '## 生成与接入顺序', '',
              '1. 先出工作台、收音机、泡沫、抛光 4 项，检查统一光线、质感和手机可读性；质量达标后沿用该风格。',
              '2. 生成全部 24 件干净藏品；每件确认后，以其原始输出作为泥垢/腐蚀编辑目标，禁止另起构图。',
              '3. 生成场景、人物、仓库道具、工具；生成并逐格复查特效与游客动作。',
              '4. 保存原始输出；仅做裁切、透明通道修整、配准、压缩与图集整理。不得再用程序噪声、圆点或临时矢量图补画缺失资产。',
              '5. 接入图片和图集播放。代码负责命中、擦除遮罩、帧切换、位移和真实局部放大；美术内容取自生成素材。',
              '6. 四条红线保持有效；按第六节运行 JS 检查、单文件打包、预览重录与全部浏览器验收，再复查 7 视口。', '']
    (OUT / 'INVENTORY.md').write_text('\n'.join(lines))
    print(json.dumps(dict(currentImages=len(counts), jobs=len(jobs), covered=len(covered & set(counts)),
                          estimatedEntryBytes=estimate, outputs=str(OUT.relative_to(ROOT))), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    prepare()
