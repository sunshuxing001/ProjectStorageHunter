"""Export human-readable prompts and a portable reference bundle; no image/API calls.

Run after prepare_generated_art.py. The ZIP contains briefs and existing references,
never fabricated 'generated' assets or credentials.
"""
from __future__ import annotations

import csv
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/overhaul/generated-art'
TITLES = {
    'relic cutout': '干净藏品', 'registered surface layer': '藏品污垢图层',
    'environment artwork': '场景与封面', 'character portrait': '人物',
    'interactive prop cutout': '仓库道具', 'tool cutout': '工具',
    'effect atlas': '特效序列帧', 'surface decal atlas': '表面贴花',
    'lighting/shadow atlas': '光影图集', 'museum visitor atlas': '游客动作',
    'scene layer': '场景分层', 'small illustrated UI icon atlas': '界面图标',
    'loading emblem': '加载图标',
}

MASTER = '''你负责为《Storage Hunter: Clean & Flip》制作生成式游戏美术。
请先完整阅读 HANDOFF.md 和 STYLE_GUIDE.md，再按 TASKS.csv、manifest.json 和 ALL_PROMPTS.md 执行。
全部 140 项任务都有独立 prompt、参考图、文件名和尺寸；不得使用代码绘图或程序纹理冒充生成素材。
先完成 scene.workbench、relic.mechanic.clean、fx.foam、fx.polish 四项以统一质感，再按依赖完成其余任务。
干净藏品生成后，泥垢与腐蚀必须基于同一张母图编辑，严禁改变物品轮廓、位置或视角。
生成原图保存到 output/imagegen/storage-hunter/，严格使用清单文件名；不要覆盖参考图、改游戏代码或擅自接入。
透明图须有真实 alpha；场景不带文字、商标、水印、按钮或额外人物；特效须逐格稳定，不能用静图拉伸假装序列帧。
请交付原始 PNG、必要的逐帧 PNG，以及 delivery-report.json。完成不了的项如实标记 missing/needs-review，不要使用占位图。
'''


def export():
    manifest = json.loads((OUT / 'manifest.json').read_text())
    jobs = manifest['jobs']
    prompt_dir = OUT / 'prompts'
    prompt_dir.mkdir(exist_ok=True)
    all_prompts = ['# 全部图片生成 Prompt', '',
                   '先读 HANDOFF.md。每段英文 prompt 可以独立复制；生成前按“参考图”挂载图片，不要只复制路径文字。', '',
                   '尺寸格式为宽 × 高。原图为 PNG；游戏压缩规格仅供后续接入，原图不要按其 KB 上限压缩。', '']
    headers = ['任务ID', '类型', '原图文件', '原图宽', '原图高', '透明Alpha', '游戏文件', '游戏宽', '游戏高',
               '游戏上限KiB', '依赖', '参考图', '图集列', '图集行', '有效格数', '播放方式', '独立Prompt文件']
    with (OUT / 'TASKS.csv').open('w', newline='', encoding='utf-8-sig') as file:
        writer = csv.writer(file)
        writer.writerow(headers)
        for number, job in enumerate(jobs, 1):
            atlas = job['atlas'] or {}
            slug = job['id'].replace('.', '_')
            prompt_path = 'prompts/' + slug + '.txt'
            references = '\n'.join(f'- `{r["path"]}` — {r["role"]}' for r in job['references']) or '- 无既有参考图；后续批次沿用已完成样张的风格。'
            lines = [f'## {number:03d}. {job["id"]} · {TITLES[job["kind"]]}', '',
                     f'- 生成原图：`{job["rawOutput"]}`',
                     f'- 原图规格：{job["rawSize"][0]} × {job["rawSize"][1]}，PNG，sRGB，'+('真实 RGBA 透明' if job['requiresAlpha'] else '不透明 RGB'),
                     f'- 游戏文件：`{job["productionOutput"]}`',
                     f'- 游戏规格：{job["productionSize"][0]} × {job["productionSize"][1]}，压缩后 ≤ {job["maxPackedBytes"]//1024} KiB。',
                     '- 依赖：' + (', '.join(f'`{key}`' for key in job['dependsOn']) or '无'), '', '参考图：', '', references, '']
            if atlas:
                lines += [f'图集：{atlas["columns"]} 列 × {atlas["rows"]} 行，{atlas["count"]} 个有效格；顺序从左到右、从上到下。', '',
                          f'游戏单格 {atlas["cellSize"][0]} × {atlas["cellSize"][1]}；留白 {atlas["gutterPixels"]} px 包含在格子内，不能额外插入分隔列。', '',
                          f'播放：`{atlas["playback"]}`；'+(f'{atlas["fps"]} fps。' if atlas['playback'] in ('once','loop','state-driven') else '静态变体，不自动播放。'), '',
                          '单格内容 / 帧顺序：' + atlas['sequence'], '']
            lines += ['```text', job['prompt'].strip(), '```', '']
            text = '\n'.join(lines)
            all_prompts.append(text)
            (OUT / prompt_path).write_text(text)
            writer.writerow([job['id'], TITLES[job['kind']], job['rawOutput'], *job['rawSize'],
                             '是' if job['requiresAlpha'] else '否', job['productionOutput'], *job['productionSize'],
                             job['maxPackedBytes']//1024, ';'.join(job['dependsOn']),
                             ';'.join(r['path'] for r in job['references']), atlas.get('columns',''), atlas.get('rows',''),
                             atlas.get('count',''), atlas.get('playback',''), prompt_path])
    (OUT / 'ALL_PROMPTS.md').write_text('\n'.join(all_prompts))
    first = ['# 第一批：先生成这四项', '', '先读 HANDOFF.md。以下四项用于统一工作台、藏品、泡沫和抛光的视觉标准；不是完整任务清单。', '']
    for key in manifest['calibrationJobs']:
        first.append((prompt_dir / (key.replace('.', '_') + '.txt')).read_text())
    (OUT / 'FIRST_BATCH.md').write_text('\n'.join(first))
    (OUT / 'START_HERE.txt').write_text(MASTER)
    (OUT / 'CHECKLIST.md').write_text('''# 图片交付检查表

- [ ] 对照 TASKS.csv 检查 140 项状态；生成、待复查、缺失分别标记。
- [ ] 原图在 output/imagegen/storage-hunter/，文件名与 rawOutput 完全一致。
- [ ] PNG 使用 sRGB，宽高与 rawSize 一致；无拉伸、无裁掉天线/刀尖/挂坠。
- [ ] 需要透明的文件含真实 RGBA alpha，不是 RGB 棋盘格。
- [ ] 镂空、软雾、玻璃和细线边缘干净，无底色溢出和黑白边。
- [ ] 场景有可操作留白；藏品无额外摄影底座、支撑杆和背景矩形。
- [ ] 无品牌、商标、水印、乱码、按钮、价格和烘焙界面文案。
- [ ] 光源方向、材质、人物身份和总体风格保持一致。
- [ ] 泥垢/腐蚀层依照对应新母图编辑，位置、尺寸、内部镂空完全对齐。
- [ ] 最终污垢图层只有污垢；完整脏物品合成图另存并标 needs-layer-extraction。
- [ ] 图集格数、顺序、原图单格尺寸准确，透明留白在格子内，无跨格污染。
- [ ] 游客每帧同一角色、大小和脚底基线；走路/站立/拍照顺序正确。
- [ ] 已逐帧预览动态效果；无静图拉伸、乱码、变形和闪帧。
- [ ] 静态变体没有误标成连续动画；未使用的 UI 格子保持透明。
- [ ] 若交付游戏压缩图，符合 productionSize、格式和 KiB 上限；原图保留。
- [ ] delivery-report.json 填写每项实际路径、尺寸、模型、alpha 状态与问题。
- [ ] 未改游戏源码、未删除当前资源、未擅自切换图片引用。
''')
    (OUT / 'HANDOFF.md').write_text('''# 给图片生成 AI 的制作交接

## 目录与起点

将本包解压到一个工作目录；下文所有路径都相对于这个目录。也可在原项目根目录直接执行。参考图已按相同的 `client/assets/resources/items/generated/` 路径放入包内，不能覆盖。

- `START_HERE.txt`：可直接粘贴给另一个 AI 的总指令。
- `ALL_PROMPTS.md`：全部 140 项可复制 prompt，逐项包含尺寸、路径、参考图和依赖。
- `FIRST_BATCH.md`：第一批四项完整 prompt，适合先确定统一质量。
- `prompts/*.txt`：每项单独一份，方便分批提交。
- `TASKS.csv`：中文规格表，可用表格软件筛选与记录任务。
- `manifest.json` / `prompts.jsonl`：供能读文件的 AI 或自动化工具使用的完整结构化数据；不是已执行的生成结果。
- `STYLE_GUIDE.md`：统一材质、光线、构图、透明通道、动画和质量标准。
- `delivery-report.template.json`：交付记录模板，复制后填写。
- `CHECKLIST.md`：交付前逐项检查表。

## 保存到哪里

| 阶段 | 相对目录 | 要求 |
| :--- | :--- | :--- |
| 生成原图，必须交付 | `output/imagegen/storage-hunter/` | PNG、sRGB；按每项 `rawOutput` 命名，保留高质量原始输出 |
| 逐帧输出，可选的制作中间件 | `output/imagegen/storage-hunter/frames/<任务ID下划线形式>/` | 从 `0001.png` 开始，按原图图集单格尺寸生成；最后拼成约定原图图集 |
| 游戏压缩素材，选做 | `client/assets/resources/items/generated/art_v3_*.webp` 或 `.jpg` | 仅按任务 `productionOutput` 保存；不覆盖现有素材、不改代码 |
| 交付记录 | `output/imagegen/storage-hunter/delivery-report.json` | 每项填实际状态、模型、路径、分辨率、透明情况和问题 |

例如收音机原图是 `output/imagegen/storage-hunter/relic_mechanic_clean.png`，游戏文件是 `client/assets/resources/items/generated/art_v3_relic_mechanic_clean.webp`。目录不存在时创建。不要把外部 AI 的个人临时路径写进交付清单。

## 原图与游戏规格

尺寸均为宽 × 高。表中的原图尺寸是制作目标；如果工具只支持固定尺寸，生成不低于目标的同宽高比版本，采用等比缩放/透明补边整理，禁止拉伸。图层母图、泥垢、腐蚀必须做完全相同的整理。

| 类型 | 原图交付 | 游戏压缩目标 | 透明 |
| :--- | :--- | :--- | :--- |
| 24 件藏品及 48 个污垢图层 | 1024×1024 PNG | 768×768 WebP，干净图 ≤80 KiB，图层 ≤32 KiB | 必须 RGBA |
| 8 张场景 | 2048×1152 PNG | 1280×720 JPEG，≤200 KiB | 否 |
| 1 张封面母图 | 3840×2160 PNG | 1920×1080 JPEG，≤500 KiB；不入游戏包 | 否 |
| 6 张人物半身像 | 1024×1280 PNG | 512×640 WebP，≤60 KiB | 必须 RGBA |
| 14 件道具 | 1024×1024 PNG | 512×512 WebP，≤40 KiB | 必须 RGBA |
| 9 件工具 | 1024×1024 PNG | 256×256 WebP，≤24 KiB | 必须 RGBA |
| 8 格特效 / 贴花 / 光影图集 | 2048×1024 PNG，4×2 格，单格 512×512 | 1024×512 WebP，单格 256×256，≤80 KiB | 必须 RGBA |
| 4 格闪光 / 螺丝图集 | 2048×512 PNG，4×1 格，单格 512×512 | 1024×256 WebP，≤80 KiB | 必须 RGBA |
| 4 套游客动作 | 1024×768 PNG，4×2 格，单格 256×384 | 512×384 WebP，单格 128×192，≤80 KiB | 必须 RGBA |
| 3 件展柜 / 玻璃 / 卷帘分层 | 1024×1536 PNG | 512×768 WebP，≤56 KiB | 必须 RGBA |
| 38 个 UI 图标，一张图集 | 2048×1280 PNG，8×5 格，单格 256×256 | 1024×640 WebP，单格 128×128，≤96 KiB；末两格透明 | 必须 RGBA |
| 拍卖锤加载图标 | 1024×1024 PNG | 128×128 WebP，≤16 KiB | 必须 RGBA |

PNG 原图不受游戏文件的 KB 上限约束。优先交付合格原图，游戏压缩可由接入工程师完成；不要为了凑体积糊掉细节。封面不烘焙标题，四种平台比例由现有封面脚本再制作。

## 建议制作顺序

1. 先做 `scene.workbench`、`relic.mechanic.clean`、`fx.foam`、`fx.polish` 四项。以这组统一光线、材质、清晰度与特效风格。
2. 完成全部干净藏品；每件通过视觉自查后，再做同一件的 `.mud` / `.corrosion`。这些任务的输入是新生成的干净母图，不是另一张临时重绘图。
3. 完成其余场景、人物、工具和道具，再做图集、游客及 UI。
4. 导出完整结果，逐项填写交付记录；给出成品、待复查、缺失清单。不得把示意图、拼错的图集或尚未生成项标为完成。

## 容易做错的地方

- 不要把棋盘格画进图片。透明图必须含真实 alpha；不能生成透明时可先用纯色底再精细抠图，保留原始底图并提交需要抠图的状态，不能假称完成透明输出。
- 薄雾、泡沫、玻璃、高光、阴影需要柔和的半透明边缘。使用抠图时必须检查色边与透明过渡，不能简单阈值硬切。
- 泥垢/腐蚀最终要的是“只有污垢”的透明图层，不能是第二份完整物品。若只能生成脏物品合成图，另存 `<任务ID下划线形式>_composite.png`，状态标 `needs-layer-extraction`；不要把它冒充最终层文件。
- 画作自身的实体画框属于物品，应保留；禁止的是额外的展示边框、展台、支撑杆和背景板。
- 图集帧从左往右、从上往下排列。若生成器不能稳定生成整张图集，逐帧生成后拼接即可；拼接是排版，不允许程序补画特效。宽高比受限的 4×1 图集也按逐帧制作。
- 每格留白包含在单格尺寸内，不在格子之间另插 padding。原图像素是游戏尺寸的两倍时，留白也加倍；UI 原图每格 24px，常规特效与游客原图每格 16px。
- `variants` 是不同静态版本，不是连续动画；`once` 播一次；`loop` 循环；`state-driven` 按走路/站立/拍照状态使用。每项格数与顺序以清单为准。
- 不要给游戏画面烘焙英文/中文按钮、价格、百分比、品相标签、品牌字样或乱码；这些由游戏界面显示。

## 交付方式

只生成原图时，压缩打包 `output/imagegen/storage-hunter/`，保留目录与文件名，并附 `delivery-report.json` 即可。完成 WebP/JPEG 后可一并附 `client/assets/resources/items/generated/art_v3_*`。不要交整个项目，也不要把游戏当前资源删掉或提前改引用。

原始素材包是交接材料，不是可运行游戏。生成后还需透明、配准、图集、体积和实机功能验收，才能接入正式版本。
''')
    template = dict(schemaVersion=1, pathBase='package or project root',
                    allowedStatuses=['missing','generated','needs-review','needs-layer-extraction','ready'],
                    items=[dict(id=j['id'], status='missing', rawPath=j['rawOutput'], actualSize=None,
                                alphaVerified=False, model=None, promptChanged=False, notes='') for j in jobs])
    (OUT / 'delivery-report.template.json').write_text(json.dumps(template, ensure_ascii=False, indent=2) + '\n')

    # Only explicit source references; never read config/env/keys or outside-project paths.
    references = sorted({r['path'] for j in jobs for r in j['references'] if not r['path'].startswith('output/')})
    bundle = OUT / 'storage-hunter-art-handoff.zip'
    exports = ['HANDOFF.md','START_HERE.txt','ALL_PROMPTS.md','FIRST_BATCH.md','CHECKLIST.md','TASKS.csv','STYLE_GUIDE.md',
               'INVENTORY.md','manifest.json','prompts.jsonl','delivery-report.template.json']
    with ZipFile(bundle, 'w', ZIP_DEFLATED) as archive:
        for name in exports:
            archive.write(OUT / name, name)
        for path in sorted(prompt_dir / (j['id'].replace('.', '_') + '.txt') for j in jobs):
            archive.write(path, 'prompts/' + path.name)
        for reference in references:
            path = (ROOT / reference).resolve()
            assert path.is_relative_to(ROOT) and path.is_file(), reference
            archive.write(path, reference)
    with ZipFile(bundle) as archive:
        assert archive.testzip() is None
        assert all(reference in archive.namelist() for reference in references)
        assert all('prompts/' + j['id'].replace('.', '_') + '.txt' in archive.namelist() for j in jobs)
    print(json.dumps(dict(jobs=len(jobs), includedReferences=len(references), zipBytes=bundle.stat().st_size,
                          handoff=str(bundle.relative_to(ROOT))), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    export()
