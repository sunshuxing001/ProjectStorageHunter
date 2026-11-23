# CrazyGames 提审操作手册（Storage Hunter: Clean & Flip · `2.0.0-basic`）

> 本文档已同步为 **V2 商业升级版（10 章节 · 60 藏品 · 102 项实绘资产 · 全视口零溢出）** 的最新提审清单与文案模板；实机录制视频、4 规格封面与单文件打包产物均已重新生成并通过校验。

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
| **Step 1 后台直传游戏文件（Basic 提审）** | `client/crazygames_build/index.html` | 单文件 HTML5（当前 `11,264,643 bytes` / `10.74 MiB`，远低于 18 MiB 上限） |
| **渐进式多文件 Web 包（弱网极速首屏）** | `client/crazygames_build/web/`（含 `storage_hunter_crazygames_v2.0.0-basic-web.zip`） | 首屏 `index.html` 仅 `899,181 bytes`（`878 KiB`），按需加载 `144` 项资源总计 `8.27 MiB`（ZIP `7,912,917 bytes` / `7.55 MiB`） |
| **商业全广告版本（Full Launch）** | `client/crazygames_build/index_full_ads.html` | `--full` 模式单文件（`11,264,642 bytes`，开启全套激励视频与局间插屏冷却体系；另附 `web_full_ads/`） |
| **备用完整压缩包（Basic）** | `client/storage_hunter_crazygames_v1.1.0-basic.zip` | 含根目录 `index.html`（ZIP `7,963,808 bytes` / `7.59 MiB`） |
| **横版主封面 (16:9)** | `client/submission/cover_landscape_1920x1080.png` | `1920×1080` PNG（左上角预留平台角标安全暗区） |
| **列表缩略图 (16:9)** | `client/submission/cover_800x450.png` | `800×450` PNG |
| **竖版封面 (2:3)** | `client/submission/cover_portrait_800x1200.png` | `800×1200` PNG |
| **方形封面 (1:1)** | `client/submission/cover_square_800x800.png` | `800×800` PNG |
| **横版实机视频** | `client/submission/preview_landscape_1920x1080.mp4` | `1920×1080` MP4，`17.159s`（≤ 20 秒），`9,530,607 bytes` |
| **竖版实机视频** | `client/submission/preview_portrait_1080x1620.mp4` | `1080×1620` MP4，`17.153s`（≤ 20 秒），`10,508,722 bytes` |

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
Sweep your flashlight into abandoned lockers, outbid rival hunters, restore 60 relics by hand, and haggle for top dollar at the counter.
```

### 3. Description \*（纯文本）
```text
Hunt down 60 vintage, maritime, fine-art, and high-tech relics across 10 storage yards and vaults. Shine your flashlight into dark units to spot physical clues, adapt to auction twists like Blackout Vaults and Blitz Gavels, and read six rotating rival bidders—Scrapper Joe, Curator Elena, Wildcard Tex, Baron Vance, Sniper Vex, and Hype Milo. Spot a bad unit in time and pass to trap a rival into overpaying for a smart-fold bounty.

Win the unit, clear all three containers to cash out side finds, and haul the main piece to your workshop bench. Scrub off mud, rust, and old varnish without scratching the finish, buff it to a shine, and finish four material-specific repairs: oiling seized mechanisms, gold Kintsugi seam work, solvent varnish cleaning, and circuit soldering with a live power test. Some pieces even hide secret compartments inside.

Inspect cleaned hallmarks under a 2.5x Loupe or UV lamp, stamp Genuine or Replica yourself, and bring the item to your shop counter. Play earned Bargaining Chips to push five distinct buyers higher, sell for cash to upgrade your tools and storefront, or display genuine pieces in your 60-slot Private Gallery where visiting patrons stroll in for steady ticket income and showcase bonuses.
```

### 4. Controls \*（纯文本）
```text
- Act 1 (Locker Auction): Move mouse or drag inside the locker bay to sweep the flashlight and dwell 0.9s on markers to uncover clues. Use buttons or hotkeys: Space / 1 (Open or Bid), 2 (Jump Bid), B (Instant Buyout), P (Pass / Spring Bluff-Trap).
- Act 2 (Restoration Workshop): Drag tools across the relic to clean grime (1 Wet Sponge), strip patina (2 Deep Brush/Scalpel/Swab), buff polish (3), execute Micro-Surgery (4), and inspect cleaned marks with 2.5x Loupe (5) or UV Lamp (6). Press F for Field Guide, G / R to Stamp Genuine or Replica, and Space / Enter to proceed.
- Act 3 (Shop Counter & Gallery): Compare 5 buyers, play Bargaining Chips (1-4), push prices with Steady Ask (Q) or Bold Push (E), Sell (S), or Display in your Private Gallery (K).
```

### 5. 媒体上传清单
- `Landscape 16:9` → `client/submission/cover_landscape_1920x1080.png`
- `Portrait 2:3` → `client/submission/cover_portrait_800x1200.png`
- `Square 1:1` → `client/submission/cover_square_800x800.png`
- `Landscape video` → `client/submission/preview_landscape_1920x1080.mp4`
- `Portrait video` → `client/submission/preview_portrait_1080x1620.mp4`
