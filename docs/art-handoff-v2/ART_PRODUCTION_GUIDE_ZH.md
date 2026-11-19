# 《Storage Hunter: Clean & Flip (V2)》AI 美术生产交接与可扩展规范（99项 · 零禁忌过审版）

> **目标读者**：美术外包 / AI 生图团队  
> **配套机读清单**：[`prompts_v2.jsonl`](prompts_v2.jsonl)（共 **99** 项 · **99/99 已全部实收合入**，零缺项！）  
> **自动化接入工具**：[`client/tools/integrate_v2_art.py`](../../client/tools/integrate_v2_art.py)

---

## 一、 为什么为了方便 3 小时及 3 小时+ 扩展，要升级这份规范？

旧版只是“画一件卖一件”的一次性出图思维——以后每加 1 件藏品都要重画全套脏污与变体。  
为了让团队**只画一套干净素胚就能无限拼接、无缝扩容到 3 小时（10 章 60 件 × 12 词条 = 720 组变体）乃至 3 小时+（100+ 件、扩展章与检测道具）而不返工旧图**，规范围绕 **“素胚 + 贴花彻底分离 + 生图合规”** 做了以下 4 项核心升级：

1. **素胚中性化 + 中心 40% 留白原则**：每件藏品只画纯净“素胚”（Clean Neutral Base），严禁在底图上直接画死名人签名、火漆封蜡、博物馆纸签或掀开暗格，并保留相对规整干净的材质表面，以便运行时动态覆盖 12 种身世词条。
2. **新增 6 张通用透明贴花（`512×512` RGBA）复用百件藏品**：外包只需额外出 6 张透明小贴花（贵族火漆 / 试作铜牌 / 馆藏老签 / UV 紫光荧光破绽 / 精密切片环 / 暗格微缝），引擎即可让所有 60+ 件藏品共享叠加效果，出图量压缩 80%！
3. **角色立绘统一构图安全框（`留顶 12% / 肩宽 75% / 3/4 朝向`）**：无论是现有 12 位角色还是未来第 11–12 章新增高阶策展人/收藏家，都能直接无裁切严丝合缝地卡进卡片和对话框。
4. **母图比例锁死 `82%–88%` + `640×640` 运行态智能压缩去重**：藏品母图仍按 `1024×1024` 生成保证细节，接入脚本会自动缩放到 `640×640` WebP 并自动剔除被覆盖旧图——单包体积远低于 CrazyGames `18 MiB` 上限，哪怕以后扩充到 100+ 件依然充裕！

> **全量交付状态**：`output/imagegen/v2/` 全部 **99/99 项（Batch A `#1–#49`、Batch B `#50–#71` 含安全替换 `#54` `royal_chess_clock`、Batch C `#72–#99` 含 20 件奇珍 + 2 件暗格 + 6 张通用透明贴花）均已验收通过并合入构建包！**

---

## 二、 六条“一票否决”视觉与安全红线（返工判定标准）

| 红线项 | 硬性标准（必须满足） | 常见踩坑（直接退回返工） |
| :--- | :--- | :--- |
| **1. 90° 纯俯视 + `82%–88%` 占屏** | 全部 60 件藏品、6 件暗格小物、6 张贴花与 8 把工具须采用 **90° 垂直向下平摆俯视角**（`90-degree overhead flat-lay`），主体占长边 `82%–88%` 且四周留白完整。 | 出现 45° 斜视桌面透视、边缘被切、或自带桌面/投影。 |
| **2. 全局半厚涂统一画风** | 对标宣传封面：左上方 45° 暖钨丝主光 + 克制冷灰暗部补光，写实材质质感（拉丝金属、釉面瓷、羊皮纸、琥珀、老木油画）。 | 混入粗黑线卡通赛璐珞描边或廉价塑料感 3D 光泽。 |
| **3. 电子设备“断电熄屏”状态** | 收录机 VU 表盘、冷存储窗、编码机灯阵、VR手套灯、月震仪、双目火星相机、主板晶圆均须处于**未通电熄灭状态**（`power OFF`）。 | 脏兮兮还没通电修复的机器自己发光。 |
| **4. 零文字、零水印、真透明通道** | 严禁出现任何可辨识英文字母、数字、品牌 Logo 或假棋盘格背景。带 Alpha 资产必须交付真 `RGBA` 透明背景 PNG。 | 表面出现 AI 乱码英文数字、或假棋盘格白灰块背景。 |
| **5. 素胚与贴花彻底分离（可扩展核心）** | 藏品底图必须为**“素胚干净面”**：严禁私自加入火漆封蜡、贴纸、名家亲签或撬开孔洞；这些标记一律归入第十二节 6 张独立贴花！ | 在吉他面板乱画签名、或在鼎底自带大块蜡印。 |
| **6. 生图网关安全与全年龄合规红线** | 所有新增 Prompt 必须 100% 避开生图安全网关与小游戏平台禁忌：**零热兵器/现代刀匕/手铐、零骷髅人骨/血腥/暗黑猎魔/瘟疫面具、零现实宗教十字/神秘学咒印、零敏感间谍窃听与近现代政治、零象牙野生动物制品**。 | 沿用枪械、匕首、手铐、头骨、十字、象牙等词汇导致网关拒出或过审失败。 |

---

## 三、 全局通用 Prompt 模板与负面词（可直接粘贴至 Flux / Midjourney / GPT-Image）

### 3.1 全局画风前缀（Style Lock）
```text
Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

### 3.2 通用负面提示词（Negative Prompt — 适用 SDXL / ComfyUI / Midjourney `--no`）
```text
text, letters, typography, numbers, watermark, brand logo, trademark, checkerboard background, perspective tilt, isometric side view, baked drop shadow, floor plane, display stand, heavy black comic outline, anime cel shading, plastic glow, glowing screen, neon LED, cropped edges, weapons, firearms, gun, pistol, blade, dagger, handcuffs, skull, skeleton, human bone, gore, blood, horror, occult, religious cross, ivory, tusk
```

---

## 四、 交付与一键合入规范

1. **命名与存放路径**：请严格按下方清单的 `交付文件名` 将生成后的无损 `.png` 母图放入项目根目录下的 `output/imagegen/v2/` 文件夹（例如 `output/imagegen/v2/relic_mechanic_clean.png`）。
2. **一键校验与打包**：交付后在仓库根目录运行：
   ```bash
   python3 client/tools/integrate_v2_art.py --build
   ```
   脚本会自动校验分辨率与真透明 Alpha 通道、转码压成 WebP/JPEG 存入 `client/assets/v2/`、自动更新 `client/v2/src/assets.js` 的覆盖映射，并重新打出可直接上传 CrazyGames 的单文件 HTML 包！

---

## 五、 24 件核心藏品正视图（90° 纯俯视 RGBA）

| 序号 | 任务 ID | 中文说明 | 交付路径 (`output/imagegen/v2/`) | 尺寸 / Alpha |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `relic.mechanic.clean` | 藏品正视图（90°俯视）：80年代双卡收录机 | `output/imagegen/v2/relic_mechanic_clean.png` | `1024×1024` · RGBA 真透明 |
| 2 | `relic.arcade.clean` | 藏品正视图（90°俯视）：1978街机主板 | `output/imagegen/v2/relic_arcade_clean.png` | `1024×1024` · RGBA 真透明 |
| 3 | `relic.gramophone.clean` | 藏品正视图（90°俯视）：1915大喇叭留声机 | `output/imagegen/v2/relic_gramophone_clean.png` | `1024×1024` · RGBA 真透明 |
| 4 | `relic.leica.clean` | 藏品正视图（90°俯视）：1954银铬旁轴相机 | `output/imagegen/v2/relic_leica_clean.png` | `1024×1024` · RGBA 真透明 |
| 5 | `relic.diving.clean` | 藏品正视图（90°俯视）：1928纯铜重潜头盔 | `output/imagegen/v2/relic_diving_clean.png` | `1024×1024` · RGBA 真透明 |
| 6 | `relic.sextant.clean` | 藏品正视图（90°俯视）：1720镀金航海六分仪 | `output/imagegen/v2/relic_sextant_clean.png` | `1024×1024` · RGBA 真透明 |
| 7 | `relic.mansion.clean` | 藏品正视图（90°俯视）：1888皇家镂空怀表 | `output/imagegen/v2/relic_mansion_clean.png` | `1024×1024` · RGBA 真透明 |
| 8 | `relic.collector.clean` | 藏品正视图（90°俯视）：12世纪古堡比武骑士巨盔 | `output/imagegen/v2/relic_collector_clean.png` | `1024×1024` · RGBA 真透明 |
| 9 | `relic.sabre.clean` | 藏品正视图（90°俯视）：1805欧式宫廷鎏金礼仪弯刀 | `output/imagegen/v2/relic_sabre_clean.png` | `1024×1024` · RGBA 真透明 |
| 10 | `relic.ming_vase.clean` | 藏品正视图（90°俯视）：1415永乐青花梅瓶 | `output/imagegen/v2/relic_ming_vase_clean.png` | `1024×1024` · RGBA 真透明 |
| 11 | `relic.jade_seal.clean` | 藏品正视图（90°俯视）：1790乾隆碧玉交龙宝玺 | `output/imagegen/v2/relic_jade_seal_clean.png` | `1024×1024` · RGBA 真透明 |
| 12 | `relic.bronze_ding.clean` | 藏品正视图（90°俯视）：商晚期青铜方鼎 | `output/imagegen/v2/relic_bronze_ding_clean.png` | `1024×1024` · RGBA 真透明 |
| 13 | `relic.rembrandt.clean` | 藏品正视图（90°俯视）：1655黄金时代贵族油画 | `output/imagegen/v2/relic_rembrandt_clean.png` | `1024×1024` · RGBA 真透明 |
| 14 | `relic.water_lilies.clean` | 藏品正视图（90°俯视）：1899印象派睡莲油画 | `output/imagegen/v2/relic_water_lilies_clean.png` | `1024×1024` · RGBA 真透明 |
| 15 | `relic.faberge.clean` | 藏品正视图（90°俯视）：1897皇室蓝珐琅彩蛋 | `output/imagegen/v2/relic_faberge_clean.png` | `1024×1024` · RGBA 真透明 |
| 16 | `relic.benin_mask.clean` | 藏品正视图（90°俯视）：1550贝宁宫廷黄杨木礼仪面具 | `output/imagegen/v2/relic_benin_mask_clean.png` | `1024×1024` · RGBA 真透明 |
| 17 | `relic.aztec_mask.clean` | 藏品正视图（90°俯视）：1480阿兹特克绿松石面具 | `output/imagegen/v2/relic_aztec_mask_clean.png` | `1024×1024` · RGBA 真透明 |
| 18 | `relic.tiki_totem.clean` | 藏品正视图（90°俯视）：1770波利尼西亚黑铁木图腾 | `output/imagegen/v2/relic_tiki_totem_clean.png` | `1024×1024` · RGBA 真透明 |
| 19 | `relic.scarab_amulet.clean` | 藏品正视图（90°俯视）：古埃及纯金圣甲虫胸饰 | `output/imagegen/v2/relic_scarab_amulet_clean.png` | `1024×1024` · RGBA 真透明 |
| 20 | `relic.apollo.clean` | 藏品正视图（90°俯视）：1969登月机械计时腕表 | `output/imagegen/v2/relic_apollo_clean.png` | `1024×1024` · RGBA 真透明 |
| 21 | `relic.genesis_vault.clean` | 藏品正视图（90°俯视）：2009硬件冷存储保密盒 | `output/imagegen/v2/relic_genesis_vault_clean.png` | `1024×1024` · RGBA 真透明 |
| 22 | `relic.intel_4004.clean` | 藏品正视图（90°俯视）：1971初代陶瓷微处理器盒 | `output/imagegen/v2/relic_intel_4004_clean.png` | `1024×1024` · RGBA 真透明 |
| 23 | `relic.apple_1.clean` | 藏品正视图（90°俯视）：1976手工焊制初代主板 | `output/imagegen/v2/relic_apple_1_clean.png` | `1024×1024` · RGBA 真透明 |
| 24 | `relic.euv_wafer.clean` | 藏品正视图（90°俯视）：300mm纳米光刻晶圆 | `output/imagegen/v2/relic_euv_wafer_clean.png` | `1024×1024` · RGBA 真透明 |

### 本组详细 Prompt 明细

**1. `relic.mechanic.clean` — 藏品正视图（90°俯视）：80年代双卡收录机**
- 交付路径：`output/imagegen/v2/relic_mechanic_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1980s brushed silver dual-cassette portable boombox radio laid flat facing straight up, dark unlit analog VU meters (power OFF), circular speaker grilles, chrome equalizer sliders, folded aerial. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**2. `relic.arcade.clean` — 藏品正视图（90°俯视）：1978街机主板**
- 交付路径：`output/imagegen/v2/relic_arcade_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1978 retro vintage green fiberglass arcade game logic circuit board laid flat top-down, gold edge connector fingers, DIP integrated circuit chips, ceramic capacitors, rainbow ribbon header. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**3. `relic.gramophone.clean` — 藏品正视图（90°俯视）：1915大喇叭留声机**
- 交付路径：`output/imagegen/v2/relic_gramophone_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1915 polished mahogany cabinet phonograph with flared hammered brass acoustic horn seen from high 90-degree overhead flat-lay angle, tonearm and turntable platter clearly legible. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**4. `relic.leica.clean` — 藏品正视图（90°俯视）：1954银铬旁轴相机**
- 交付路径：`output/imagegen/v2/relic_leica_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1954 classic silver chrome and black vulcanite leather mechanical rangefinder film camera laid flat face-up, gleaming multi-coated glass lens barrel, shutter speed dial. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**5. `relic.diving.clean` — 藏品正视图（90°俯视）：1928纯铜重潜头盔**
- 交付路径：`output/imagegen/v2/relic_diving_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1928 heavy riveted copper and brass deep-sea diving helmet resting flat facing up, round glass portholes with protective brass grilles, corselet bolts. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**6. `relic.sextant.clean` — 藏品正视图（90°俯视）：1720镀金航海六分仪**
- 交付路径：`output/imagegen/v2/relic_sextant_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1720 gilded brass nautical maritime sextant laid flat on table, engraved vernier arc scale without readable numbers, brass sighting telescope and colored filter mirrors. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**7. `relic.mansion.clean` — 藏品正视图（90°俯视）：1888皇家镂空怀表**
- 交付路径：`output/imagegen/v2/relic_mansion_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1888 Victorian solid gold open-face skeleton pocket watch laid flat face-up, exposed intricate brass gear train, blued steel hands, winding crown and bow. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**8. `relic.collector.clean` — 藏品正视图（90°俯视）：12世纪古堡比武骑士巨盔**
- 交付路径：`output/imagegen/v2/relic_collector_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 12th-century hand-forged steel medieval knight tournament great helm laid flat looking straight down, riveted fluted brass heraldic brow trim, authentic breathing perforations. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**9. `relic.sabre.clean` — 藏品正视图（90°俯视）：1805欧式宫廷鎏金礼仪弯刀**
- 交付路径：`output/imagegen/v2/relic_sabre_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1805 European curved royal parade ceremonial dress sabre inside ornate scabbard laid diagonally flat top-down, gold filigree scroll engraving, ornate swept brass knuckle-guard hilt. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**10. `relic.ming_vase.clean` — 藏品正视图（90°俯视）：1415永乐青花梅瓶**
- 交付路径：`output/imagegen/v2/relic_ming_vase_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1415 Ming-dynasty cobalt blue and white glazed porcelain meiping baluster vase laid horizontally in crisp flat-lay overhead view, hand-painted imperial cloud dragon motif. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**11. `relic.jade_seal.clean` — 藏品正视图（90°俯视）：1790乾隆碧玉交龙宝玺**
- 交付路径：`output/imagegen/v2/relic_jade_seal_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1790 imperial deep spinach-green carved nephrite jade square seal block laid flat, intertwined dragon finial knob, woven imperial gold silk tassel. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**12. `relic.bronze_ding.clean` — 藏品正视图（90°俯视）：商晚期青铜方鼎**
- 交付路径：`output/imagegen/v2/relic_bronze_ding_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: Late Shang dynasty archaic cast bronze four-legged square ritual ding cauldron seen from steep overhead top-down angle, carved taotie beast relief, antique gold gilt accents. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**13. `relic.rembrandt.clean` — 藏品正视图（90°俯视）：1655黄金时代贵族油画**
- 交付路径：`output/imagegen/v2/relic_rembrandt_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1655 Dutch Golden Age portrait oil painting of a bearded nobleman in a burnished gold helmet inside a carved dark gilt oak gallery frame, strictly 90-degree flat overhead view. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**14. `relic.water_lilies.clean` — 藏品正视图（90°俯视）：1899印象派睡莲油画**
- 交付路径：`output/imagegen/v2/relic_water_lilies_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1899 French Impressionist impasto oil painting of pond water lilies, weeping willows and arched wooden footbridge in an ornate gilded frame, strictly 90-degree flat overhead view. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**15. `relic.faberge.clean` — 藏品正视图（90°俯视）：1897皇室蓝珐琅彩蛋**
- 交付路径：`output/imagegen/v2/relic_faberge_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1897 imperial cobalt-blue guilloche enamel jeweled decorative egg with intricate gold latticework and tiny ruby cabochons resting horizontally in flat-lay overhead view. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**16. `relic.benin_mask.clean` — 藏品正视图（90°俯视）：1550贝宁宫廷黄杨木礼仪面具**
- 交付路径：`output/imagegen/v2/relic_benin_mask_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1550 West African royal carved aged cream boxwood ceremonial pendant mask laid flat face-up, delicate red coral bead crown border, serene carved facial features. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**17. `relic.aztec_mask.clean` — 藏品正视图（90°俯视）：1480阿兹特克绿松石面具**
- 交付路径：`output/imagegen/v2/relic_aztec_mask_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1480 Mesoamerican ceremonial mosaic mask inlaid with vibrant turquoise tiles, gold serpent fangs and shell eyes, laid completely flat face-up. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**18. `relic.tiki_totem.clean` — 藏品正视图（90°俯视）：1770波利尼西亚黑铁木图腾**
- 交付路径：`output/imagegen/v2/relic_tiki_totem_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1770 Polynesian hand-carved dark ironwood chief tiki idol figure inlaid with iridescent mother-of-pearl shell eyes, laid flat face-up. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**19. `relic.scarab_amulet.clean` — 藏品正视图（90°俯视）：古埃及纯金圣甲虫胸饰**
- 交付路径：`output/imagegen/v2/relic_scarab_amulet_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1330 BC ancient Egyptian pharaonic hammered gold pectoral necklace with carved lapis lazuli winged scarab beetle and carnelian sun disk, laid completely flat. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**20. `relic.apollo.clean` — 藏品正视图（90°俯视）：1969登月机械计时腕表**
- 交付路径：`output/imagegen/v2/relic_apollo_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1969 brushed stainless steel chronograph spaceflight wristwatch laid flat face-up with unlinked metal bracelet spread evenly, matte black dial, three sub-dials. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**21. `relic.genesis_vault.clean` — 藏品正视图（90°俯视）：2009硬件冷存储保密盒**
- 交付路径：`output/imagegen/v2/relic_genesis_vault_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 2009 heavy machined titanium and brushed brass cryptographic cold-storage hardware vault box laid flat top-down, unlit dark OLED window (power OFF), mechanical key cylinder. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**22. `relic.intel_4004.clean` — 藏品正视图（90°俯视）：1971初代陶瓷微处理器盒**
- 交付路径：`output/imagegen/v2/relic_intel_4004_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1971 open walnut presentation box resting completely flat top-down, holding an antique white-ceramic 16-pin gold-leg microprocessor chip beside a small 2-inch iridescent silicon wafer. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**23. `relic.apple_1.clean` — 藏品正视图（90°俯视）：1976手工焊制初代主板**
- 交付路径：`output/imagegen/v2/relic_apple_1_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1976 vintage hand-soldered hobbyist green fiberglass computer motherboard mounted on an oiled walnut board laid flat top-down, unlit chips, blue axial capacitors, gold edge connector. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**24. `relic.euv_wafer.clean` — 藏品正视图（90°俯视）：300mm纳米光刻晶圆**
- 交付路径：`output/imagegen/v2/relic_euv_wafer_clean.png`（`1024×1024`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 300mm circular ultra-pure rainbow-iridescent nanolithography silicon master wafer ringed by a precision brushed titanium cleanroom bezel, strictly 90-degree overhead flat-lay view. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

## 六、 3 张通用无缝程序脏污贴图（代替 48 张对齐图）

| 序号 | 任务 ID | 中文说明 | 交付路径 (`output/imagegen/v2/`) | 尺寸 / Alpha |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `tex.grime_mud` | 通用厚泥垢贴图（无缝平铺） | `output/imagegen/v2/tex_grime_mud.png` | `1024×1024` · RGBA 真透明 |
| 2 | `tex.oxidation_patina` | 通用氧化锈蚀/矿垢贴图（无缝平铺） | `output/imagegen/v2/tex_oxidation_patina.png` | `1024×1024` · RGBA 真透明 |
| 3 | `tex.aged_varnish` | 通用发黄老清漆贴图（无缝平铺） | `output/imagegen/v2/tex_aged_varnish.png` | `1024×1024` · RGBA 真透明 |

### 本组详细 Prompt 明细

**1. `tex.grime_mud` — 通用厚泥垢贴图（无缝平铺）**
- 交付路径：`output/imagegen/v2/tex_grime_mud.png`（`1024×1024`）
```text
Asset: Seamless tileable game overlay texture (1024x1024). Subject: Seamless tileable top-down texture of thick dried cellar mud clumps, dark grime smears and dusty crust, organic irregular variation, genuine transparent RGBA holes (~15% gaps) so underlying metal glints slightly, zero text, zero repeating circular stamps. Style: Photorealistic tactile restoration texture, even flat top-down lighting, no directional cast shadows, no text.
```

**2. `tex.oxidation_patina` — 通用氧化锈蚀/矿垢贴图（无缝平铺）**
- 交付路径：`output/imagegen/v2/tex_oxidation_patina.png`（`1024×1024`）
```text
Asset: Seamless tileable game overlay texture (1024x1024). Subject: Seamless tileable top-down texture of aged copper verdigris, burnt-orange iron oxidation, and chalky mineral crust, organic crevices, genuine transparent RGBA variation, zero text. Style: Photorealistic tactile restoration texture, even flat top-down lighting, no directional cast shadows, no text.
```

**3. `tex.aged_varnish` — 通用发黄老清漆贴图（无缝平铺）**
- 交付路径：`output/imagegen/v2/tex_aged_varnish.png`（`1024×1024`）
```text
Asset: Seamless tileable game overlay texture (1024x1024). Subject: Seamless tileable semi-transparent amber-yellow aged oil varnish craquelure film, fine hairline age cracks and smoky grime haze, RGBA alpha 65-88% opacity, zero text. Style: Photorealistic tactile restoration texture, even flat top-down lighting, no directional cast shadows, no text.
```

## 七、 10 位独立角色半身立绘（768×1024 RGBA，严禁串场复用）

| 序号 | 任务 ID | 中文说明 | 交付路径 (`output/imagegen/v2/`) | 尺寸 / Alpha |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `char.auctioneer_hank` | 拍卖师·汉克 (银发干练马甲老头) | `output/imagegen/v2/char_auctioneer_hank.png` | `768×1024` · RGBA 真透明 |
| 2 | `char.player_master` | 主角·丹尼斯 (年轻古董修复师) | `output/imagegen/v2/char_player_master.png` | `768×1024` · RGBA 真透明 |
| 3 | `rival.joe` | 竞拍对手·废铁老乔 (精明壮硕废品商) | `output/imagegen/v2/rival_joe.png` | `768×1024` · RGBA 真透明 |
| 4 | `rival.elena` | 竞拍对手·毒眼伊莲娜 (高冷画廊女买手) | `output/imagegen/v2/rival_elena.png` | `768×1024` · RGBA 真透明 |
| 5 | `rival.tex` | 竞拍对手·泰克斯 (狂妄墨镜投机客) | `output/imagegen/v2/rival_tex.png` | `768×1024` · RGBA 真透明 |
| 6 | `buyer.marcus` | 当铺买家·马库斯 (微胖红胡子道具商) | `output/imagegen/v2/buyer_marcus.png` | `768×1024` · RGBA 真透明 |
| 7 | `buyer.victoria` | 当铺买家·维多利亚 (冷艳波波头艺术商) | `output/imagegen/v2/buyer_victoria.png` | `768×1024` · RGBA 真透明 |
| 8 | `buyer.arthur` | 当铺买家·亚瑟 (金丝单片镜科技收藏家) | `output/imagegen/v2/buyer_arthur.png` | `768×1024` · RGBA 真透明 |
| 9 | `buyer.helena` | 当铺买家·佐藤博士 (严谨亚裔博物馆策展人) | `output/imagegen/v2/buyer_helena.png` | `768×1024` · RGBA 真透明 |
| 10 | `char.vip_patron` | 特邀神秘大藏家 (长须礼帽贵客) | `output/imagegen/v2/char_vip_patron.png` | `768×1024` · RGBA 真透明 |

### 本组详细 Prompt 明细

**1. `char.auctioneer_hank` — 拍卖师·汉克 (银发干练马甲老头)**
- 交付路径：`output/imagegen/v2/char_auctioneer_hank.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Charismatic 58-year-old storage auctioneer with neatly trimmed silver beard, tweed waistcoat over rolled white shirt sleeves, holding brass pocket gavel, confident warm smile, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**2. `char.player_master` — 主角·丹尼斯 (年轻古董修复师)**
- 交付路径：`output/imagegen/v2/char_player_master.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Friendly 28-year-old antique restorer wearing dark canvas work apron over denim shirt, brass jeweler loupe resting on forehead, keen eyes, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**3. `rival.joe` — 竞拍对手·废铁老乔 (精明壮硕废品商)**
- 交付路径：`output/imagegen/v2/rival_joe.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Grizzled 52-year-old scrap yard veteran in olive flat cap, oil-stained flannel and heavy leather work vest, squinty calculating eyes, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**4. `rival.elena` — 竞拍对手·毒眼伊莲娜 (高冷画廊女买手)**
- 交付路径：`output/imagegen/v2/rival_elena.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Keen-eyed 36-year-old fine art buyer in structured burgundy tailored blazer, tortoiseshell spectacles, silk scarf, poised skeptical expression, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**5. `rival.tex` — 竞拍对手·泰克斯 (狂妄墨镜投机客)**
- 交付路径：`output/imagegen/v2/rival_tex.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Swaggering 40-year-old high-roller speculator in black leather jacket, dark aviator sunglasses, cocky smirk, silver belt buckle, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**6. `buyer.marcus` — 当铺买家·马库斯 (微胖红胡子道具商)**
- 交付路径：`output/imagegen/v2/buyer_marcus.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Stout 45-year-old theatrical prop broker with thick ginger beard, corduroy cap, brass-buttoned vest, squinting appraising look, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**7. `buyer.victoria` — 当铺买家·维多利亚 (冷艳波波头艺术商)**
- 交付路径：`output/imagegen/v2/buyer_victoria.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Aristocratic 48-year-old antique salon owner with sleek raven bob haircut, pearl drop earrings, emerald velvet coat, monocle chain, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**8. `buyer.arthur` — 当铺买家·亚瑟 (金丝单片镜科技收藏家)**
- 交付路径：`output/imagegen/v2/buyer_arthur.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Refined 64-year-old horology and vintage tech tycoon with swept white hair, gold wire-rimmed monocle, navy double-breasted suit and silk tie, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**9. `buyer.helena` — 当铺买家·佐藤博士 (严谨亚裔博物馆策展人)**
- 交付路径：`output/imagegen/v2/buyer_helena.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Poised 42-year-old museum curator with neat chignon bun, tailored charcoal wool turtleneck, archival white cotton gloves tucked in pocket, calm scholarly gaze, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**10. `char.vip_patron` — 特邀神秘大藏家 (长须礼帽贵客)**
- 交付路径：`output/imagegen/v2/char_vip_patron.png`（`768×1024`）
```text
Asset: Bust-up character portrait (768x1024), isolated on genuine transparent RGBA background. Subject: Distinguished 68-year-old European heritage patron in tailored camel cashmere coat, silk ascot, warm dignified smile, facing slightly three-quarter toward viewer, chest-up framing with headroom. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

## 八、 4 张核心场景底图（1920×1080 统一写实半厚涂风）

| 序号 | 任务 ID | 中文说明 | 交付路径 (`output/imagegen/v2/`) | 尺寸 / Alpha |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `scene.locker_bay` | 第1幕·仓储盲拍卷帘门内景 | `output/imagegen/v2/scene_locker_bay.png` | `1920×1080` · RGB 不透明 |
| 2 | `scene.workbench_topdown` | 第2幕·90度纯俯视皮革修复工作台 | `output/imagegen/v2/scene_workbench_topdown.png` | `1920×1080` · RGB 不透明 |
| 3 | `scene.shop_counter` | 第3幕·当铺前店桃花心木交易柜台 | `output/imagegen/v2/scene_shop_counter.png` | `1920×1080` · RGB 不透明 |
| 4 | `scene.gallery_hall` | 私人展馆·红木黄铜主题展厅 | `output/imagegen/v2/scene_gallery_hall.png` | `1920×1080` · RGB 不透明 |

### 本组详细 Prompt 明细

**1. `scene.locker_bay` — 第1幕·仓储盲拍卷帘门内景**
- 交付路径：`output/imagegen/v2/scene_locker_bay.png`（`1920×1080`）
```text
Asset: 16:9 widescreen game environment background plate (1920x1080). Subject: Open corrugated-steel storage locker bay interior viewed straight-on, warm dust beam cutting from upper left across dark concrete floor, wooden shelves along left and right edges ONLY, center 50% floor kept uncluttered for interactive props. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals. Zero characters, zero UI elements.
```

**2. `scene.workbench_topdown` — 第2幕·90度纯俯视皮革修复工作台**
- 交付路径：`output/imagegen/v2/scene_workbench_topdown.png`（`1920×1080`）
```text
Asset: 16:9 widescreen game environment background plate (1920x1080). Subject: Strictly 90-degree overhead bird's-eye flat-lay illustration of an antique restorer walnut workbench with a large stitched saddle-brown leather cutting mat covering center 75%, small brass trays and chisels neatly tucked ONLY at extreme top corners, center mat completely empty. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals. Zero characters, zero UI elements.
```

**3. `scene.shop_counter` — 第3幕·当铺前店桃花心木交易柜台**
- 交付路径：`output/imagegen/v2/scene_shop_counter.png`（`1920×1080`）
```text
Asset: 16:9 widescreen game environment background plate (1920x1080). Subject: Warm mahogany antique shop counter top with forest-green baize velvet appraisal pad in foreground, brass balance scale on right edge, soft-focus glass curio cabinets glowing warmly in background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals. Zero characters, zero UI elements.
```

**4. `scene.gallery_hall` — 私人展馆·红木黄铜主题展厅**
- 交付路径：`output/imagegen/v2/scene_gallery_hall.png`（`1920×1080`）
```text
Asset: 16:9 widescreen game environment background plate (1920x1080). Subject: Warm walnut and burnished-brass private collector gallery hall in semi-painted realistic style matching cover art (NO black comic outlines), recessed softly lit oak wall niches and herringbone oak parquet floor. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals. Zero characters, zero UI elements.
```

## 九、 8 把俯视工作台工具抠图（512×512 RGBA）

| 序号 | 任务 ID | 中文说明 | 交付路径 (`output/imagegen/v2/`) | 尺寸 / Alpha |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `tool.sponge` | 工具·湿润海绵 | `output/imagegen/v2/tool_sponge.png` | `512×512` · RGBA 真透明 |
| 2 | `tool.brass_brush` | 工具·黄铜丝刷 | `output/imagegen/v2/tool_brass_brush.png` | `512×512` · RGBA 真透明 |
| 3 | `tool.micro_scalpel` | 工具·精密刮刀 (陶瓷去垢) | `output/imagegen/v2/tool_micro_scalpel.png` | `512×512` · RGBA 真透明 |
| 4 | `tool.archival_swab` | 工具·溶剂脱脂棉签 (书画除清漆) | `output/imagegen/v2/tool_archival_swab.png` | `512×512` · RGBA 真透明 |
| 5 | `tool.buff_wheel` | 工具·高速抛光绒轮 | `output/imagegen/v2/tool_buff_wheel.png` | `512×512` · RGBA 真透明 |
| 6 | `tool.kintsugi_pen` | 工具·24K金缮描金笔 | `output/imagegen/v2/tool_kintsugi_pen.png` | `512×512` · RGBA 真透明 |
| 7 | `tool.solder_iron` | 工具·精密电烙铁 (电子补焊) | `output/imagegen/v2/tool_solder_iron.png` | `512×512` · RGBA 真透明 |
| 8 | `tool.brass_loupe_uv` | 工具·黄铜2.5x放大镜 | `output/imagegen/v2/tool_brass_loupe_uv.png` | `512×512` · RGBA 真透明 |

### 本组详细 Prompt 明细

**1. `tool.sponge` — 工具·湿润海绵**
- 交付路径：`output/imagegen/v2/tool_sponge.png`（`512×512`）
```text
Asset: Isolated 90-degree top-down workbench tool sprite (512x512) on transparent RGBA background. Subject: Damp yellow-and-green restoration cellulose sponge block, angled neatly at 45 degrees diagonally across frame, zero baked shadow. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**2. `tool.brass_brush` — 工具·黄铜丝刷**
- 交付路径：`output/imagegen/v2/tool_brass_brush.png`（`512×512`）
```text
Asset: Isolated 90-degree top-down workbench tool sprite (512x512) on transparent RGBA background. Subject: Walnut-handled fine brass wire restoration brush, angled neatly at 45 degrees diagonally across frame, zero baked shadow. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**3. `tool.micro_scalpel` — 工具·精密刮刀 (陶瓷去垢)**
- 交付路径：`output/imagegen/v2/tool_micro_scalpel.png`（`512×512`）
```text
Asset: Isolated 90-degree top-down workbench tool sprite (512x512) on transparent RGBA background. Subject: Brushed steel precision restoration micro-scalpel with knurled brass grip, angled neatly at 45 degrees diagonally across frame, zero baked shadow. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**4. `tool.archival_swab` — 工具·溶剂脱脂棉签 (书画除清漆)**
- 交付路径：`output/imagegen/v2/tool_archival_swab.png`（`512×512`）
```text
Asset: Isolated 90-degree top-down workbench tool sprite (512x512) on transparent RGBA background. Subject: Bamboo-handled archival cotton solvent swab with subtle damp tip, angled neatly at 45 degrees diagonally across frame, zero baked shadow. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**5. `tool.buff_wheel` — 工具·高速抛光绒轮**
- 交付路径：`output/imagegen/v2/tool_buff_wheel.png`（`512×512`）
```text
Asset: Isolated 90-degree top-down workbench tool sprite (512x512) on transparent RGBA background. Subject: Compact dark-green and brass rotary buffing tool with soft lambswool pad, angled neatly at 45 degrees diagonally across frame, zero baked shadow. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**6. `tool.kintsugi_pen` — 工具·24K金缮描金笔**
- 交付路径：`output/imagegen/v2/tool_kintsugi_pen.png`（`512×512`）
```text
Asset: Isolated 90-degree top-down workbench tool sprite (512x512) on transparent RGBA background. Subject: Traditional lacquered wooden fine-tip gold kintsugi lacquer applicator brush, angled neatly at 45 degrees diagonally across frame, zero baked shadow. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**7. `tool.solder_iron` — 工具·精密电烙铁 (电子补焊)**
- 交付路径：`output/imagegen/v2/tool_solder_iron.png`（`512×512`）
```text
Asset: Isolated 90-degree top-down workbench tool sprite (512x512) on transparent RGBA background. Subject: Vintage brass-collar precision soldering iron with fine copper tip and hardwood handle, angled neatly at 45 degrees diagonally across frame, zero baked shadow. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**8. `tool.brass_loupe_uv` — 工具·黄铜2.5x放大镜**
- 交付路径：`output/imagegen/v2/tool_brass_loupe_uv.png`（`512×512`）
```text
Asset: Isolated 90-degree top-down workbench tool sprite (512x512) on transparent RGBA background. Subject: Antique turned walnut and solid brass 2.5x jeweler magnifying glass, angled neatly at 45 degrees diagonally across frame, zero baked shadow. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

---

---

## 十、 Batch B · 16 件进阶藏品与 6 件暗格/角色（序号 50–71 · 22/22 已交付）

> 本节 **`#50–#71`（含安全替换项 `#54` 1885 国际象棋双钟）全部 22 项已实收交付**。

| 序号 | 任务 ID | 状态 | 中文说明 | 交付路径 (`output/imagegen/v2/`) |
| :---: | :--- | :---: | :--- | :--- |
| 50 | `relic.pinball_glass.clean` | 已交付 | 1977星空弹珠机彩绘玻璃 | `output/imagegen/v2/relic_pinball_glass_clean.png` |
| 51 | `relic.folk_guitar.clean` | 已交付 | 1968手工单板民谣木吉他 | `output/imagegen/v2/relic_folk_guitar_clean.png` |
| 52 | `relic.ship_chronometer.clean` | 已交付 | 1892远洋铜框万向航海天文钟 | `output/imagegen/v2/relic_ship_chronometer_clean.png` |
| 53 | `relic.whaler_scrimshaw.clean` | 已交付 | 1848远洋水手微雕黄杨木航海弧牌 | `output/imagegen/v2/relic_whaler_scrimshaw_clean.png` |
| 54 | `relic.royal_chess_clock.clean` | 已交付 | 1885维多利亚大师赛双钟面黄铜胡桃木象棋钟 | `output/imagegen/v2/relic_royal_chess_clock_clean.png` |
| 55 | `relic.cipher_rotor.clean` | 已交付 | 1941电报局三转子机电编码箱 | `output/imagegen/v2/relic_cipher_rotor_clean.png` |
| 56 | `relic.celadon_incense.clean` | 已交付 | 宋窑哥釉金丝铁线三足香炉 | `output/imagegen/v2/relic_celadon_incense_clean.png` |
| 57 | `relic.lacquer_screen.clean` | 已交付 | 1760乾隆款剔红嵌螺钿四扇围屏 | `output/imagegen/v2/relic_lacquer_screen_clean.png` |
| 58 | `relic.cremona_violin.clean` | 已交付 | 1718克雷莫纳古制名家小提琴 | `output/imagegen/v2/relic_cremona_violin_clean.png` |
| 59 | `relic.artdeco_tiara.clean` | 已交付 | 1926装饰艺术风格铂金蓝宝冕冠 | `output/imagegen/v2/relic_artdeco_tiara_clean.png` |
| 60 | `relic.inca_sun_disk.clean` | 已交付 | 1510安第斯捶揲纯金太阳神圆盘 | `output/imagegen/v2/relic_inca_sun_disk_clean.png` |
| 61 | `relic.persian_astrolabe.clean` | 已交付 | 1680波斯星盘黄铜天体测算仪 | `output/imagegen/v2/relic_persian_astrolabe_clean.png` |
| 62 | `relic.alchemist_codex.clean` | 已交付 | 1598羊皮纸金箔天体几何星图典 | `output/imagegen/v2/relic_alchemist_codex_clean.png` |
| 63 | `relic.lunar_seismometer.clean` | 已交付 | 1970登月计划月震仪工程备份机 | `output/imagegen/v2/relic_lunar_seismometer_clean.png` |
| 64 | `relic.magnetic_core_plane.clean` | 已交付 | 1964手工穿线铁氧体磁芯矩阵 | `output/imagegen/v2/relic_magnetic_core_plane_clean.png` |
| 65 | `relic.quantum_cryo_stage.clean` | 已交付 | 2022镀金稀释制冷机量子吊篮盘 | `output/imagegen/v2/relic_quantum_cryo_stage_clean.png` |
| 66 | `cache.cipher_ledger` | 已交付 | 暗格夹层密码账本 | `output/imagegen/v2/cache_cipher_ledger.png` |
| 67 | `cache.bullion_coin` | 已交付 | 夹缝遗落古金币 | `output/imagegen/v2/cache_bullion_coin.png` |
| 68 | `cache.microfilm_capsule` | 已交付 | 微型胶卷密封黄铜管 | `output/imagegen/v2/cache_microfilm_capsule.png` |
| 69 | `cache.wax_signet` | 已交付 | 贵族纹章火漆印章 | `output/imagegen/v2/cache_wax_signet.png` |
| 70 | `char.inspector_lin` | 已交付 | 林督察 (古玩行会委托调度官) | `output/imagegen/v2/char_inspector_lin.png` |
| 71 | `buyer.raven` | 已交付 | 鸦先生 (暗线神秘地下经纪) | `output/imagegen/v2/buyer_raven.png` |

### `#54` 替换补齐项详细 Prompt（直接复制给 AI 生图）

**54. `relic.royal_chess_clock.clean` — 1885维多利亚大师赛双钟面黄铜胡桃木象棋钟**
- 交付路径：`output/imagegen/v2/relic_royal_chess_clock_clean.png`（`1024×1024` RGBA -> 运行态压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1885 Victorian grandmaster mechanical tournament chess clock in burled walnut cabinet laid flat 90-degree overhead, twin hammered brass bezel clock faces with unlit cream dials and blued-steel hands, twin horizontal brass rocker seesaw levers centered along top edge. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

---

## 十一、 Batch C · 20 件奇珍猎奇扩展藏品正视图（序号 72–91 · 20/20 已交付）

| 序号 | 任务 ID | 中文说明 | 交付路径 (`output/imagegen/v2/`) |
| :---: | :--- | :--- | :--- |
| 72 | `relic.buried_proto_cart.clean` | 1982沙漠掩埋黄金游戏试作卡带 | `output/imagegen/v2/relic_buried_proto_cart_clean.png` |
| 73 | `relic.sunken_watch_0220.clean` | 1912深海打捞停摆在02:20纯金航海怀表 | `output/imagegen/v2/relic_sunken_watch_0220_clean.png` |
| 74 | `relic.trick_padlock_puzzle.clean` | 1914大师手作七簧迷宫黄铜机关锁 | `output/imagegen/v2/relic_trick_padlock_puzzle_clean.png` |
| 75 | `relic.nine_dragon_cup.clean` | 1750御制九龙倒流机关公道杯 | `output/imagegen/v2/relic_nine_dragon_cup_clean.png` |
| 76 | `relic.lumiere_cinema_cam.clean` | 1896银幕先驱胡桃木黄铜手摇电影放映机 | `output/imagegen/v2/relic_lumiere_cinema_cam_clean.png` |
| 77 | `relic.amber_dino_tail.clean` | 白垩纪古生物金珀羽翎标本 | `output/imagegen/v2/relic_amber_dino_tail_clean.png` |
| 78 | `relic.antikythera_orrery.clean` | 公元前80年爱琴海沉船青铜天文齿轮盘 | `output/imagegen/v2/relic_antikythera_orrery_clean.png` |
| 79 | `relic.cyber_glove_proto.clean` | 1989元祖级光纤姿态感应虚拟现实手套 | `output/imagegen/v2/relic_cyber_glove_proto_clean.png` |
| 80 | `relic.illusionist_chest.clean` | 1888维多利亚大魔术师紫绒机关百宝箱 | `output/imagegen/v2/relic_illusionist_chest_clean.png` |
| 81 | `relic.submini_brass_camera.clean` | 1958精密发条火柴盒黄铜袖珍相机 | `output/imagegen/v2/relic_submini_brass_camera_clean.png` |
| 82 | `relic.automaton_bird.clean` | 1785日内瓦皇室宝石珐琅机械鸣鸟鼻烟盒 | `output/imagegen/v2/relic_automaton_bird_clean.png` |
| 83 | `relic.emerald_mariner_compass.clean` | 1715沉船宝库祖母绿镶金太阳纹航海罗盘 | `output/imagegen/v2/relic_emerald_mariner_compass_clean.png` |
| 84 | `relic.rosewood_puzzle_sphere.clean` | 1850紫檀嵌金丝十二星宫鲁班机关球 | `output/imagegen/v2/relic_rosewood_puzzle_sphere_clean.png` |
| 85 | `relic.jeweled_kaleidoscope.clean` | 1872维多利亚宝石花窗棱镜万花筒 | `output/imagegen/v2/relic_jeweled_kaleidoscope_clean.png` |
| 86 | `relic.meteorite_star_medallion.clean` | 远古王室天外陨铁维斯台登纹纯金星盘坠 | `output/imagegen/v2/relic_meteorite_star_medallion_clean.png` |
| 87 | `relic.lunar_dust_canister.clean` | 1971真空密封月面玄武岩尘样本钛合金罐 | `output/imagegen/v2/relic_lunar_dust_canister_clean.png` |
| 88 | `relic.mirror_codex_leaf.clean` | 1506文艺复兴左手镜像飞翼手稿珍页 | `output/imagegen/v2/relic_mirror_codex_leaf_clean.png` |
| 89 | `relic.peacock_clock_egg.clean` | 1902冬宫御制白水晶开屏金孔雀钟蛋 | `output/imagegen/v2/relic_peacock_clock_egg_clean.png` |
| 90 | `relic.mars_stereo_cam.clean` | 1997火星着陆器双目立体相机工程备机 | `output/imagegen/v2/relic_mars_stereo_cam_clean.png` |
| 91 | `relic.platonic_orrery.clean` | 1612帝国柏拉图五正多面体纯金天体仪 | `output/imagegen/v2/relic_platonic_orrery_clean.png` |

### 本组详细 Prompt 明细（72–91，100% 全年龄无禁忌安全词）

**72. `relic.buried_proto_cart.clean` — 1982沙漠掩埋黄金游戏试作卡带**
- 交付路径：`output/imagegen/v2/relic_buried_proto_cart_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1982 gold-anodized vintage home game console cartridge laid flat face-up, exposed bottom green PCB edge connector gold fingers, ribbed black top grip, blank brushed silver center foil without printed logo or text. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**73. `relic.sunken_watch_0220.clean` — 1912深海打捞停摆在02:20纯金航海怀表**
- 交付路径：`output/imagegen/v2/relic_sunken_watch_0220_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1912 antique solid 18k gold open-face ocean liner pocket watch laid flat face-up, delicate greenish mineral tide-line watermark across lower cream enamel dial, blued-steel hands frozen permanently at two-twenty, twisted gold bow ring. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**74. `relic.trick_padlock_puzzle.clean` — 1914大师手作七簧迷宫黄铜机关锁**
- 交付路径：`output/imagegen/v2/relic_trick_padlock_puzzle_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1914 heavy stage illusionist engraved solid brass puzzle challenge padlock laid flat top-down, thick arched brass shackle, concentric stepped rotary keyhole dial plates and tiny eccentric flush micro-rivet seam. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**75. `relic.nine_dragon_cup.clean` — 1750御制九龙倒流机关公道杯**
- 交付路径：`output/imagegen/v2/relic_nine_dragon_cup_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1750 Qing-era imperial cobalt blue-and-white porcelain wide ceremonial trick goblet viewed steeply overhead looking into bowl center, sculpted turquoise-jade center siphon column surrounded by hand-painted blue ocean wave rings. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**76. `relic.lumiere_cinema_cam.clean` — 1896银幕先驱胡桃木黄铜手摇电影放映机**
- 交付路径：`output/imagegen/v2/relic_lumiere_cinema_cam_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1896 French polished walnut and machined brass pioneer silent cinematograph film projector laid flat top-down, twin openwork spoked brass 35mm film reels, front optical glass projection lens barrel, turned walnut crank handle. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**77. `relic.amber_dino_tail.clean` — 白垩纪古生物金珀羽翎标本**
- 交付路径：`output/imagegen/v2/relic_amber_dino_tail_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: Cretaceous translucent honey-amber ovoid gemstone specimen polished flat top-down, encapsulating delicate prehistoric bronze-gold feathered botanical plume inclusions and microscopic pyrite sparkles inside deep resin clarity. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**78. `relic.antikythera_orrery.clean` — 公元前80年爱琴海沉船青铜天文齿轮盘**
- 交付路径：`output/imagegen/v2/relic_antikythera_orrery_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 80 BC Aegean maritime recovered verdigris-green triangular cast bronze astronomical gear instrument laid flat top-down, interlocking hand-filed triangular toothed bronze dials and natural coastal mineral crust. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**79. `relic.cyber_glove_proto.clean` — 1989元祖级光纤姿态感应虚拟现实手套**
- 交付路径：`output/imagegen/v2/relic_cyber_glove_proto_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1989 pioneer matte black nylon haptic VR controller data glove laid flat palm-down with five fingers splayed naturally, unlit dorsal green PCB wrist transceiver and hairline teal optical flex sensor tubes along knuckles. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**80. `relic.illusionist_chest.clean` — 1888维多利亚大魔术师紫绒机关百宝箱**
- 交付路径：`output/imagegen/v2/relic_illusionist_chest_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1888 Victorian grand stage magician open ebony and royal-purple plush velvet coffret chest seen 90-degree flat overhead, fitted cleanly with linked sterling silver stage rings, weighted brass coin cylinders, small beveled round mirror, brass-tipped rosewood wand and clear glass prism vials. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**81. `relic.submini_brass_camera.clean` — 1958精密发条火柴盒黄铜袖珍相机**
- 交付路径：`output/imagegen/v2/relic_submini_brass_camera_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1958 Swiss clockwork subminiature matchbox solid brass precision pocket camera laid flat top-down beside a brushed steel twin-spool 16mm film magazine cassette, recessed unlit multi-coated glass micro-lens turret. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**82. `relic.automaton_bird.clean` — 1785日内瓦皇室宝石珐琅机械鸣鸟鼻烟盒**
- 交付路径：`output/imagegen/v2/relic_automaton_bird_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1785 Geneva solid gold and royal-blue guilloche enamel oval snuffbox open flat top-down, popped-open pierced gilt grille framing a miniature jeweled iridescent-plumage mechanical songbird figure. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**83. `relic.emerald_mariner_compass.clean` — 1715沉船宝库祖母绿镶金太阳纹航海罗盘**
- 交付路径：`output/imagegen/v2/relic_emerald_mariner_compass_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1715 historic treasure galleon hammered 18k gold sunburst pocket azimuth compass laid flat open top-down, octagonal bezel set with faceted green emerald cabochons framing a deep malachite dial and mother-of-pearl star rose. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**84. `relic.rosewood_puzzle_sphere.clean` — 1850紫檀嵌金丝十二星宫鲁班机关球**
- 交付路径：`output/imagegen/v2/relic_rosewood_puzzle_sphere_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1850 aged purple rosewood twelve-piece interlocking dovetail geometric puzzle sphere partially shifted open top-down along equator channels revealing nested 24k gold celestial astrolabe gear rings inside. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**85. `relic.jeweled_kaleidoscope.clean` — 1872维多利亚宝石花窗棱镜万花筒**
- 交付路径：`output/imagegen/v2/relic_jeweled_kaleidoscope_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1872 Victorian engraved walnut and solid brass optical kaleidoscope barrel laid horizontally flat top-down on twin wooden cradle rests, fitted with dual turning stained-glass object chamber wheels set with ruby, emerald and sapphire gem chips. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**86. `relic.meteorite_star_medallion.clean` — 远古王室天外陨铁维斯台登纹纯金星盘坠**
- 交付路径：`output/imagegen/v2/relic_meteorite_star_medallion_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1350 BC ancient royal granulated 24k gold sunburst astronomical pectoral medallion laid flat top-down, inlaid pale silvery-blue meteoric iron center disc showing natural crystalline geometric lattice lines and lapis lazuli center star cabochon. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**87. `relic.lunar_dust_canister.clean` — 1971真空密封月面玄武岩尘样本钛合金罐**
- 交付路径：`output/imagegen/v2/relic_lunar_dust_canister_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1971 aerospace octagonal machined brushed-titanium vacuum geological sample canister laid flat top-down, ringed by gold-plated hex bolts framing a thick quartz view window sealed over angular charcoal-grey basalt mineral dust and pebbles. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**88. `relic.mirror_codex_leaf.clean` — 1506文艺复兴左手镜像飞翼手稿珍页**
- 交付路径：`output/imagegen/v2/relic_mirror_codex_leaf_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1506 antique open twin-page ochre rag paper Renaissance inventor notebook laid flat top-down, faded iron-gall sepia ink architectural mechanical wing-rib engineering sketches and geometric circle diagrams with illegible decorative strokes. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**89. `relic.peacock_clock_egg.clean` — 1902冬宫御制白水晶开屏金孔雀钟蛋**
- 交付路径：`output/imagegen/v2/relic_peacock_clock_egg_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1902 carved translucent natural rock-crystal ovoid decorative egg resting horizontally flat top-down on brass ring, revealing an internal 24k gold and emerald-enamel miniature peacock figure with fanned tail plumes. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**90. `relic.mars_stereo_cam.clean` — 1997火星着陆器双目立体相机工程备机**
- 交付路径：`output/imagegen/v2/relic_mars_stereo_cam_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1997 white ceramic-coated thermal aerospace twin-lens planetary mast camera head assembly laid flat top-down, twin dark sapphire unlit wide optics ringed by brushed titanium collars and orange Kapton tape trim. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**91. `relic.platonic_orrery.clean` — 1612帝国柏拉图五正多面体纯金天体仪**
- 交付路径：`output/imagegen/v2/relic_platonic_orrery_clean.png`（`1024×1024` RGBA -> 运行态自动压至 `640×640`）
```text
Asset: Isolated 90-degree overhead top-down flat-lay game item sprite. Subject: 1612 Prague Renaissance nested solid 24k fire-gilt gold zodiac celestial sphere rings laid flat top-down around a central faceted royal sapphire orb framing a golden dodecahedron lattice core. Clean neutral base surface without baked collector stickers, wax crests or autographs. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

---

## 十二、 Batch C · 2 件新暗格小物 + 6 张通用可扩展透明贴花（序号 92–99 · 8/8 已交付）

> 这 6 张贴花是**未来从 3 小时无缝扩容至 3 小时+ 的核心复用层**：新藏品只需出“素胚”，即可由引擎自由组合贵族火漆、编号铜牌、馆藏老签、UV荧光破绽与切片检测圈！

| 序号 | 任务 ID | 中文说明 | 交付路径 (`output/imagegen/v2/`) | 尺寸 / Alpha |
| :---: | :--- | :--- | :--- | :--- |
| 92 | `cache.meteor_shard` | 伴生橄榄陨铁星石碎片 | `output/imagegen/v2/cache_meteor_shard.png` | `512×512` · RGBA 真透明 |
| 93 | `cache.silk_cipher_scroll` | 复古桑蚕丝暗纹密卷 | `output/imagegen/v2/cache_silk_cipher_scroll.png` | `512×512` · RGBA 真透明 |
| 94 | `decal.wax_seal` | 通用火漆贵族纹章印泥贴花 | `output/imagegen/v2/decal_wax_seal.png` | `512×512` · RGBA 真透明 |
| 95 | `decal.serial_plate` | 通用试作试产铜质铭牌贴花 | `output/imagegen/v2/decal_serial_plate.png` | `512×512` · RGBA 真透明 |
| 96 | `decal.archive_label` | 通用博物馆老纸质编目贴花 | `output/imagegen/v2/decal_archive_label.png` | `512×512` · RGBA 真透明 |
| 97 | `decal.uv_forgery` | 通用紫光灯现代荧光化学破绽层 | `output/imagegen/v2/decal_uv_forgery.png` | `512×512` · RGBA 真透明 |
| 98 | `decal.core_sample` | 通用3小时+精密切片金环鉴定贴花 | `output/imagegen/v2/decal_core_sample.png` | `512×512` · RGBA 真透明 |
| 99 | `decal.secret_seam` | 通用暗格夹层微翘缝隙贴花 | `output/imagegen/v2/decal_secret_seam.png` | `512×512` · RGBA 真透明 |

### 本组详细 Prompt 明细（92–99）

**92. `cache.meteor_shard` — 伴生橄榄陨铁星石碎片**（`512×512` RGBA）
- 交付路径：`output/imagegen/v2/cache_meteor_shard.png`
```text
Asset: Isolated 90-degree top-down flat-lay secondary cache prop (512x512) on transparent RGBA background. Subject: Roughly cut pocket specimen of shiny dark nickel-iron meteorite matrix glowing with translucent olive-green gem olivine crystals (pallasite slice) flat top-down, zero baked shadow. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**93. `cache.silk_cipher_scroll` — 复古桑蚕丝暗纹密卷**（`512×512` RGBA）
- 交付路径：`output/imagegen/v2/cache_silk_cipher_scroll.png`
```text
Asset: Isolated 90-degree top-down flat-lay secondary cache prop (512x512) on transparent RGBA background. Subject: Thumb-sized rolled square of cream tightly woven vintage mulberry silk scroll stamped with faint blurred indigo geometric grid patterns and a small crimson wax corner collar, zero baked shadow. Camera & Composition: Strictly 90-degree perpendicular bird's-eye top-down camera angle, centered in frame, occupying 82-88% of canvas. Zero perspective tilt, zero background scenery, zero floor plane, zero baked drop shadow, genuine transparent RGBA background. Style: Premium antique-restoration game illustration, semi-painted tactile realism matching warm top-left 45-degree tungsten key lighting and restrained cool slate fill, crisp silhouette, authentic brushed metal/porcelain/oil-paint/timber materials, zero heavy black comic outlines, no brand logos, no readable text, no watermarks, no numerals.
```

**94. `decal.wax_seal` — 通用火漆贵族纹章印泥贴花**（`512×512` RGBA）
- 交付路径：`output/imagegen/v2/decal_wax_seal.png`
```text
Asset: Isolated 90-degree top-down transparent game decal overlay (512x512) on clean genuine RGBA background. Subject: Crushed crimson antique sealing-wax medallion embossed with an abstract crown-and-laurel heraldic motif rimmed with tiny gold leaf specks, isolated cleanly on transparent RGBA. Style: Premium antique-restoration game illustration matching warm top-left 45-degree tungsten key lighting, clean genuine transparent RGBA background outside the decal silhouette, zero background plate, zero baked box frame, no brand logos, no readable English letters, no readable numerals, no watermarks.
```

**95. `decal.serial_plate` — 通用试作试产铜质铭牌贴花**（`512×512` RGBA）
- 交付路径：`output/imagegen/v2/decal_serial_plate.png`
```text
Asset: Isolated 90-degree top-down transparent game decal overlay (512x512) on clean genuine RGBA background. Subject: Tiny aged brushed-brass rectangular prototype tag with four micro corner rivets and abstract stamped dash grooves, zero readable digits or letters, isolated on transparent RGBA. Style: Premium antique-restoration game illustration matching warm top-left 45-degree tungsten key lighting, clean genuine transparent RGBA background outside the decal silhouette, zero background plate, zero baked box frame, no brand logos, no readable English letters, no readable numerals, no watermarks.
```

**96. `decal.archive_label` — 通用博物馆老纸质编目贴花**（`512×512` RGBA）
- 交付路径：`output/imagegen/v2/decal_archive_label.png`
```text
Asset: Isolated 90-degree top-down transparent game decal overlay (512x512) on clean genuine RGBA background. Subject: Slightly frayed yellowed archival linen inventory paper tag bordered with faint faded crimson ink ruling lines and aged gum adhesive edges, no readable text, isolated on transparent RGBA. Style: Premium antique-restoration game illustration matching warm top-left 45-degree tungsten key lighting, clean genuine transparent RGBA background outside the decal silhouette, zero background plate, zero baked box frame, no brand logos, no readable English letters, no readable numerals, no watermarks.
```

**97. `decal.uv_forgery` — 通用紫光灯现代荧光化学破绽层**（`512×512` RGBA）
- 交付路径：`output/imagegen/v2/decal_uv_forgery.png`
```text
Asset: Isolated 90-degree top-down transparent game decal overlay (512x512) on clean genuine RGBA background. Subject: Subtle translucent neon-violet and cyan UV-reactive synthetic resin brush-smear splash mixed with tiny halftone ink-dot speckle texture on transparent RGBA. Style: Premium antique-restoration game illustration matching warm top-left 45-degree tungsten key lighting, clean genuine transparent RGBA background outside the decal silhouette, zero background plate, zero baked box frame, no brand logos, no readable English letters, no readable numerals, no watermarks.
```

**98. `decal.core_sample` — 通用3小时+精密切片金环鉴定贴花**（`512×512` RGBA）
- 交付路径：`output/imagegen/v2/decal_core_sample.png`
```text
Asset: Isolated 90-degree top-down transparent game decal overlay (512x512) on clean genuine RGBA background. Subject: Tiny 90-degree circular machined metallic cylindrical assay ring showing bright pure yellow gold inner bevel glimmer versus muted alloy rim, isolated on transparent RGBA. Style: Premium antique-restoration game illustration matching warm top-left 45-degree tungsten key lighting, clean genuine transparent RGBA background outside the decal silhouette, zero background plate, zero baked box frame, no brand logos, no readable English letters, no readable numerals, no watermarks.
```

**99. `decal.secret_seam` — 通用暗格夹层微翘缝隙贴花**（`512×512` RGBA）
- 交付路径：`output/imagegen/v2/decal_secret_seam.png`
```text
Asset: Isolated 90-degree top-down transparent game decal overlay (512x512) on clean genuine RGBA background. Subject: Hairline dark wooden or brass concealed compartment seam slightly pried open at one corner revealing a warm brass hinge tooth glint, isolated cleanly on transparent RGBA. Style: Premium antique-restoration game illustration matching warm top-left 45-degree tungsten key lighting, clean genuine transparent RGBA background outside the decal silhouette, zero background plate, zero baked box frame, no brand logos, no readable English letters, no readable numerals, no watermarks.
```

---

## 十三、 3小时+ 长期扩容预留规范（第 11–12 章 / 新检测工具）

程序端已通过 [`extensions.js`](../../client/v2/src/extensions.js) 中的 `registerExpansionPack(pack)` 与正统/暗线阵营接口做好零重构扩容准备。后续要扩充到 **第 11–12 章（5–8 小时内容）** 时：

1. **高阶科学检测工具（`512×512` 90°俯视 RGBA）**：
   - `output/imagegen/v2/tool_core_drill.png`（精密金丝取样镜，配合上节 `decal_core_sample` 使用）
   - `output/imagegen/v2/tool_isotope_scanner.png`（手持式热释光年代测年仪，严禁任何亮屏发光）
2. **第 11–12 章新奇特藏品（`1024×1024` 素胚 + 90°俯视 RGBA）**：
   - 命名统一为 `output/imagegen/v2/relic_<pack_key>_clean.png`，全部遵从第 2 节六条红线即可零代码改写无缝挂载。
3. **高阶主题藏馆背景（`1920×1080` RGB 不透明）**：
   - `output/imagegen/v2/scene_underground_vault.png`、`output/imagegen/v2/scene_grand_syndicate_hall.png`。
