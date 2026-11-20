# CrazyGames 提审操作手册（Storage Hunter: Clean & Flip · `2.0.0-basic`）

> 本文档已同步为 **V2 商业升级版（10 章节 · 60 藏品 · 99 项实绘资产 · 全视口零溢出）** 的最新提审清单与文案模板；实机录制视频、4 规格封面与单文件打包产物均已重新生成并通过校验。

---

## 一、提审前打包与自动化验收命令

在项目根目录执行：

```bash
# 1. 目录数据生成与 JS 语法检查
python3 client/tools/generate_v2_catalog.py
python3 client/tools/check_js.py

# 2. 构建 CrazyGames 独立单文件（内联全部图片与音频）及备用 ZIP
python3 client/tools/build_crazygames.py         # 默认生成 Basic 无广告提审包
python3 client/tools/build_crazygames.py --full  # 生成 Full Launch 全广告变现商业包（激励视频 + 局间插屏）

# 3. 录制横竖版 17 秒 V2 实机预览视频
python3 client/tools/record_previews.py

# 4. 运行全套 6 大模块浏览器自动化回归校验（7 视口 × 3 语言 + ESM 原生模块测试）
python3 client/tests/test_crazygames.py
```

> [!NOTE]
> `client/crazygames_build/`、`client/storage_hunter_crazygames_*.zip` 和 `client/submission/build-manifest.json` 已加入 `.gitignore`，提审前按上述命令在本地生成上传即可。

### 交付物路径清单（当前实测规格）
| 用途 | 路径 | 实测规格（低于平台上限） |
| :--- | :--- | :--- |
| **Step 1 后台直传游戏文件（Basic 提审）** | `client/crazygames_build/index.html` | 单文件 HTML5（当前 `14,804,892 bytes` / `14.12 MiB`，远低于 18 MiB 上限） |
| **商业全广告版本（Full Launch）** | `client/crazygames_build/index_full_ads.html` | `--full` 模式单文件（开启全套激励视频与局间插屏冷却体系） |
| **备用完整压缩包（Basic）** | `client/storage_hunter_crazygames_v1.1.0-basic.zip` | 含根目录 `index.html`（ZIP `10,677,861 bytes` / `10.18 MiB`） |
| **横版主封面 (16:9)** | `client/submission/cover_landscape_1920x1080.png` | `1920×1080` PNG（左上角预留平台角标安全暗区） |
| **列表缩略图 (16:9)** | `client/submission/cover_800x450.png` | `800×450` PNG |
| **竖版封面 (2:3)** | `client/submission/cover_portrait_800x1200.png` | `800×1200` PNG |
| **方形封面 (1:1)** | `client/submission/cover_square_800x800.png` | `800×800` PNG |
| **横版实机视频** | `client/submission/preview_landscape_1920x1080.mp4` | `1920×1080` MP4，`17.162s`（≤ 20 秒），`4,445,645 bytes` |
| **竖版实机视频** | `client/submission/preview_portrait_1080x1620.mp4` | `1080×1620` MP4，`17.196s`（≤ 20 秒），`9,096,537 bytes` |

> ⚠️ **注意**：CrazyGames HTML5 上传框不支持直接拖入 `.zip`，请直接拖入 `client/crazygames_build/index.html`。

---

## 二、Step 1: Upload（上传与基础配置）

- **发布模式**：首次过审选择 **`Basic`**（`RELEASE_MODE = 'basic'`，无广告请求；`?ads=1` 可用于 QA 测试全部广告点位）；过审开放变现后使用 `--full` 构建 **`Full`** 模式（启用激励视频与局间插屏）
- **Game name \***：`Storage Hunter: Clean & Flip`
- **Game engine \***：`HTML5`
- **Does your game save progress? \***：**`Yes, using the Data Module from the CrazyGames SDK`**
- **Game options**：
  - ☑️ `The game supports mobile devices`
  - 📱 `Mobile orientation *`：**`BOTH`**（支持横屏与竖屏；`1920×1080` / `1280×720` / `907×510` / `800×450` / `844×390` 横屏全屏与窗口一屏适配，`390×844` / `360×540` 竖屏工坊核心动作一屏可见）
  - ⬜ 不勾选 `online multiplayer game`
  - ☑️ `The game supports CrazyGames muting audio through SDK`

---

## 三、Step 2: QA（检测与自检）

- **SDK 自动化检测**：`loadingStart` / `loadingStop` / `gameplayStart` / `gameplayStop`（带 1 秒节流保护与状态同步）/ `data.getItem` & `setItem` / `muteAudio` 全部就绪。
- **QA Checklists**：
  - 首次进入直达 `#screen-act1` 实景手电盲拍玩法并触发 `gameplayStart`；
  - 所有弹窗暂停并同步 `gameplayStop`，关闭恢复并遵循 CrazyGames 1 秒节流限制（零控制台告警）；
  - 已通过 `7 视口 × 3 语言`（EN/ES/ZH）全面自动化与截图校验，无任何未内联路径、无原生 Emoji 字符。

---

## 四、Step 3: Details（文案与媒体上传）

### 1. 分类与标签
- **Category \***：`Casual`（或 `Simulation`）
- **Tags \***：`Simulation`、`Management`、`Tycoon`、`Cleaning`、`2D`

### 2. Short Description
```text
Shine your flashlight into abandoned lockers, outsmart rival hunters, restore 60 relics from mud to museum splendor, and haggle at the counter.
```

### 3. Description \*（纯文本）
```text
Hunt for 60 cultural, mechanical, maritime, fine-art and futuristic relics across 10 progressive warehouse chapters—from Suburban Storage Yards and Seaport Lockers to Imperial Vaults, Grand Automatons and Celestial Reliquaries.

Sweep your flashlight across shadowy lockers to reveal clues, navigate auction mutators (Blackout Vaults, Blitz Gavels, Double-Haul Crates), and read three recurring rivals: Scrapper Joe, Curator Elena and Wildcard Tex—pass on suspect bays to spring Bluff-Traps for extra bounties! Pull back the tarp on won lots to cash out salvage hardware, then bring your prize to the 90-degree top-down leather restoration workbench.

Scrub thick mud and oxidation with tactile velocity-sensitive brushes without scratching delicate finishes, restore brilliance with mirror buffing, and complete 4 material-specific Micro-Surgeries (oil and latch tests, golden Kintsugi fracture joins, solvent varnish clearing, and circuit soldering with live power-on)—uncovering Hidden Compartments along the way. Focus your brass 2.5x Loupe and UV inspection ring over cleaned hallmarks, stamp Genuine or Replica with wax filigree seals, and haggle against 5 collectors using Bargaining Chips or curate a 60-piece Private Gallery with 3-pedestal Showcase Synergies!
```

### 4. Controls \*（纯文本）
```text
- Act 1 (Locker Auction): Move mouse or drag inside the locker bay to sweep the flashlight and dwell 0.9s on markers to uncover clues. Use buttons or hotkeys: Space / 1 (Open or Bid), 2 (Jump Bid), B (Instant Buyout), P (Pass / Spring Bluff-Trap).
- Act 2 (Restoration Workshop): Drag tools across the relic to clean grime (1 Wet Sponge), strip patina (2 Deep Brush/Scalpel/Swab), buff polish (3), execute Micro-Surgery (4), and inspect cleaned marks with 2.5x Loupe (5) or UV Lamp (6). Press F for Field Guide, G / R to Stamp Genuine or Replica, and Space / Enter to proceed.
- Act 3 (Shop Counter & Gallery): Compare 5 buyers, play Bargaining Chips (1-4), push prices with Steady Ask (Q) or Bold Push (E), Sell (S), or Enshrine in your Private Gallery (K).
```

### 5. 媒体上传清单
- `Landscape 16:9` → `client/submission/cover_landscape_1920x1080.png`
- `Portrait 2:3` → `client/submission/cover_portrait_800x1200.png`
- `Square 1:1` → `client/submission/cover_square_800x800.png`
- `Landscape video` → `client/submission/preview_landscape_1920x1080.mp4`
- `Portrait video` → `client/submission/preview_portrait_1080x1620.mp4`
