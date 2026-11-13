# CrazyGames 提审全流程「抄作业」模板（Basic Launch）

> 本文档整理自 `Storage Hunter: Clean & Flip (v1.1.0-basic)` 在 CrazyGames Developer Portal 的完整提审实操记录，后续新版本更新或新游戏提审可直接对照复用。

---

## 一、提审前打包与自检命令

在项目根目录执行：

```bash
# 1. 构建 CrazyGames 独立单文件（内联所有图片/音频资源）与备用 ZIP
python3 client/tools/build_crazygames.py

# 2. 运行全套 20 项浏览器自动化回归测试
python3 client/tests/test_crazygames.py
```

> [!NOTE]
> `client/crazygames_build/`、`client/storage_hunter_crazygames_*.zip` 和 `client/submission/build-manifest.json` 是打包产物，已加入 `.gitignore`，不提交到 git。每次提审前先运行上面的打包命令在本地生成。

### 交付物路径清单
| 用途 | 路径 | 规格要求 |
| :--- | :--- | :--- |
| **Step 1 后台直传游戏文件** | `client/crazygames_build/index.html` | 单文件 HTML5（≤ 50 MB，当前 `7.6 MB`） |
| **备用完整压缩包** | `client/storage_hunter_crazygames_v1.1.0-basic.zip` | 含根目录 `index.html` |
| **横版主封面 (16:9)** | `client/submission/cover_landscape_1920x1080.png` | `1920×1080` PNG |
| **列表缩略图 (16:9)** | `client/submission/cover_800x450.png` | `800×450` PNG |
| **竖版封面 (2:3)** | `client/submission/cover_portrait_800x1200.png` | `800×1200` PNG |
| **方形封面 (1:1)** | `client/submission/cover_square_800x800.png` | `800×800` PNG |
| **横版实机视频** | `client/submission/preview_landscape_1920x1080.mp4` | `1920×1080` MP4，**≤ 20 秒**（当前 `17.07s`） |
| **竖版实机视频** | `client/submission/preview_portrait_1080x1620.mp4` | `1080×1620` MP4，**≤ 20 秒**（当前 `17.05s`） |

> ⚠️ **注意**：CrazyGames 后台的 HTML5 上传区**不支持拖入 `.zip` 压缩包**（会提示 *Archive files are not supported*），请直接拖入 `client/crazygames_build/index.html`。

---

## 二、Step 1: Upload（上传与基础配置）

- **右上角发布模式**：选择 **`Basic`**（无强制广告的 Basic Launch；如需上架完整广告版再切 `Full`）
- **Game name \***：`Storage Hunter: Clean & Flip`（≤ 35 字符，必须与游戏内标题一致）
- **Game engine \***：`HTML5`
- **Does your game save progress? \***：
  - 🔘 **`Yes, using the Data Module from the CrazyGames SDK`**
- **Game options**：
  - ☑️ **勾选** `The game supports mobile devices`
  - 📱 `Mobile orientation *`：**`BOTH`**（同时支持横屏与竖屏）
  - ⬜ **不勾选** `The game is an online multiplayer game`
  - ☑️ **勾选** `The game supports CrazyGames muting audio through SDK`
- **上传区**：直接拖入 `client/crazygames_build/index.html`

---

## 三、Step 2: QA（检测与自检清单）

### 1. 左侧边栏自动检测确认
- **Total size**：`< 50 MB`（当前 `7.6 MB`，初始加载约 `2 MB`）
- **SDK functionality (Game)** 绿灯确认：
  - `Loading Start` 🟢
  - `Loading Stop` 🟢
  - `Gameplay Start` 🟢
  - `Gameplay Stop` 🟢
  - `Get Item` / `Set Item` / `Mute audio support`（会在右侧 `Detected SDK functionalities` 中列出）
  - *(注：Basic 模式下 `Ad` / `Banner` 呈灰色禁用属于正常预期)*

### 2. QA Results 人工自检勾选表
| 检查项 | 选择 | 说明 |
| :--- | :--- | :--- |
| `Initial download size <50MB` | `Yes (automatic)` | 平台自动判定 |
| `First gameplay start` | `Yes (automatic)` | 平台自动判定 |
| `First gameplay start implemented correctly` | **`Yes`** | 主菜单/大厅不触发，进入核心玩法才触发 `gameplayStart` |
| `Complies to Gameplay requirements` | **`Yes`** | 含完整 12 步新手引导、无死锁、支持横竖屏 |
| `Runs on all CrazyGames domains` | **`Yes`** | 纯前端本地打包，无域名白名单限制 |
| `Browser checks` | **`Yes`** | Chrome 及主流浏览器零报错 |
| `Device checks: Mobile` | **`Yes`** | 适配移动端竖屏 `390×844` 与横屏 `844×390` |
| `No external ads` | **`Yes`** | 无任何第三方广告 |
| `Does not offer external login options` | **`Yes`** | 纯单机，无外部账号登录 |
| `In-game mention of Terms & Conditions and/or Privacy Policy` | **`N/A`** | 游戏内未包含隐私政策或用户协议外链弹窗 |

全部勾选完成后，勾选底部的 `I confirm that these results are correct...`，点击 **`Continue ->`**。

---

## 四、Step 3: Details（文案与视觉素材）

### 1. 分类与标签
- **Category \***：`Casual`（或 `Simulation`）
- **Tags \***（最多 5 个）：`Simulation`、`Management`、`Tycoon`、`Cleaning`、`2D`

### 2. Description \*（纯文本，严禁包含 HTML 标签）
```text
Hunt for 24 cultural and modern relics across 8 iconic warehouse districts—from Suburban Self-Storage, Seaport Maritime Lockers, and Aristocratic Armories to the 1900 Legation Quarter, European Fine Art Freeport, Royal Explorer's Guild, Cairo & Houston Supreme Archive, and the Silicon Valley Digital Horizon Vault.

Sweep your flashlight through the shutter gap to spot hidden clues, outbid rival hunters (Duke, Elena, and Tex), and beware of empty dud lockers and counterfeit appraisal traps! Clear away themed excavation debris, crack Mystery Safes with the Crowbar Timing QTE, then take your discovery to the Workshop for 4-step spatial restoration (Sponge, Wire Brush, Ultrasonic Gun, and Polishing Buffer) to uncover hidden Maker's Seals. Haggle with VIP collectors at the appraisal desk and enshrine masterpieces in your 24-relic Private Museum to earn passive ticket dividends and +$200 Continental Set Bonuses!
```

### 3. Controls \*（纯文本，严禁包含 HTML 标签）
```text
- Lobby, Warehouse & Private Museum: Click or tap to choose between Storage Auctions and your Private Museum, switch between the 8 global districts, or collect exhibition ticket revenue.
- Flashlight Auction: Move the mouse or drag on touch screens across the shutter gap to aim your flashlight and reveal hidden clues; click bid buttons or Pass.
- Unboxing & Mystery Safe QTE: Click debris crates to excavate mystery boxes and heavy vault chests; press SPACE or click/tap the strike button in the green sweet spot during the Crowbar Timing QTE to crack the Mystery Safe.
- 4-Step Workshop Restoration & Appraisal: Select a restoration tool, then hold and drag across the relic canvas to clean mud, remove rust, scan for the hidden Maker's Seal, and buff to a Grade-S mirror shine. Click Appraisal to sell to a buyer, haggle with Lord Sterling, or enshrine the relic in your Museum.
```

### 4. 工具、商店链接与媒体上传
- **Which tools did you use? \***：选择 `HTML5` / `JavaScript`（最匹配的网页原生开发选项）
- **Google Play Store / iOS App Store / Steam / Marketing creatives URL**：全部留空
- **Cover images \***（注意避开左上角紫色 `Show label zone` 平台标签遮挡区）：
  - `Landscape 16:9 (1920x1080) *` → `client/submission/cover_landscape_1920x1080.png`
  - `Portrait 2:3 (800x1200) *` → `client/submission/cover_portrait_800x1200.png`
  - `Square 1:1 (800x800) *` → `client/submission/cover_square_800x800.png`
- **Preview videos \***（MP4/MOV，≤ 20 秒）：
  - `Landscape video *` → `client/submission/preview_landscape_1920x1080.mp4`
  - `Portrait video *` → `client/submission/preview_portrait_1080x1620.mp4`
- **Mobile orientation**：`BOTH`
- **The game works well in fullscreen**：☑️ **勾选**

---

## 五、Step 4: Submit（最终提交）

勾选以下两项后点击 **Submit**：
- ☑️ `I agree to the Terms & Conditions of the Developer Portal, and acknowledge they apply to my submission.`
- ☑️ `My game is appropriate for players aged 12+ and meets the criteria for the PEGI 12 rating.`

