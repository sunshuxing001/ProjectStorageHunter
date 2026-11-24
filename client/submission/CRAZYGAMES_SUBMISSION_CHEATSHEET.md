# CrazyGames 提审操作手册（Storage Hunter: Clean & Flip · `4.0.0-basic`）

> 本文档已同步为 **V4 2.5D 插画舞台重制版（HTML5 / PixiJS v8 · 2 个仓库区 · 12 件首发藏品 · 88 项精绘插画与真实采样音频 · 零文字截断 · 零重叠 · 零低模占位）** 的最新提审清单与文案模板；实机预览视频（前 3 秒“脏 → 擦 → 金光”特写）、4 规格封面与 Basic / Full 打包产物均已重新生成并通过 Section 12.1 自动化与全量截图视觉验收。

---

## 一、提审前打包与自动化验收命令

在项目根目录执行：

```bash
# 1. 构建 CrazyGames 独立单文件（内联 PixiJS v8、全部 V4 插画与 Foley 音频）及渐进式 Web 包
python3 client/tools/build_v4.py         # 默认生成 Basic 无广告提审包 (4.0.0-basic)
python3 client/tools/build_v4.py --full  # 生成 Full Launch 商业广告包 (4.0.0-full)

# 2. 运行 Section 12.1 全套自动化验收（Check 1-5：首屏 <5s、3 层擦拭高潮、3 局完整循环+存档、6 视口 × 3 语言 × 4 场景 72 视图零截断与零重叠）
python3 client/tests/test_v4.py

# 3. 录制横竖版 <=18 秒 V4 实机预览视频（前 3 秒脏→擦→金光特写，无大段文字界面）
python3 client/tools/record_previews_v4.py
```

> [!NOTE]
> `client/crazygames_build/`、`client/storage_hunter_crazygames_*.zip` 和 `client/submission/build-manifest.json` 已加入 `.gitignore`，提审前按上述命令在本地生成并同步至 `client/crazygames_build/submit_ready/` 即可。

### 交付物路径清单（V4 实测规格）
| 用途 | 路径 | 实测规格（远低于平台上限） |
| :--- | :--- | :--- |
| **Step 1 后台直传游戏文件（Basic 提审）** | `client/crazygames_build/submit_ready/01_game_upload/index.html` | 单文件 HTML5 / PixiJS v8 2.5D（`7,470,309 bytes` / `7.12 MiB`，远低于 18 MiB 上限；内联 88 项资产） |
| **渐进式多文件 Web 包（弱网极速首屏）** | `client/crazygames_build/submit_ready/01_game_upload/web/`（含 `storage_hunter_crazygames_v4.0.0-basic-web.zip`） | 首屏 `index.html` 仅 `374,866 bytes`，首屏关键资源总计 `2,299,229 bytes`（`2.19 MiB` < 5 MB 预算），全量 `5,941,550 bytes`（89 项资产，ZIP `4,825,899 bytes` / `4.60 MiB`） |
| **备用单文件压缩包（Basic）** | `client/crazygames_build/submit_ready/01_game_upload/storage_hunter_crazygames_v4.0.0-basic.zip` | 含根目录 `index.html`（ZIP `4,847,038 bytes` / `4.62 MiB`） |
| **商业广告版本（Full Launch，过审后启用）** | `client/crazygames_build/submit_ready/01_game_upload/full_ads_later/index_full_ads.html` | `--full` 模式单文件（`7,470,308 bytes` / `7.12 MiB`，仅保留拍卖重看与柜台加价 +25% 两处自然激励视频；另附单文件 ZIP `4,847,041 bytes` 与 Web ZIP `4,825,902 bytes`） |
| **横版主封面 (16:9)** | `client/crazygames_build/submit_ready/02_covers/cover_landscape_1920x1080.png` | `1920×1080` PNG（左上角预留平台角标安全暗区） |
| **列表缩略图 (16:9)** | `client/crazygames_build/submit_ready/02_covers/cover_800x450.png` | `800×450` PNG |
| **竖版封面 (2:3)** | `client/crazygames_build/submit_ready/02_covers/cover_portrait_800x1200.png` | `800×1200` PNG |
| **方形封面 (1:1)** | `client/crazygames_build/submit_ready/02_covers/cover_square_800x800.png` | `800×800` PNG |
| **横版实机视频** | `client/crazygames_build/submit_ready/03_videos/preview_landscape_1920x1080.mp4` | `1920×1080` H.264 MP4，`16.977s`（≤ 18 秒），`15,048,387 bytes` |
| **竖版实机视频** | `client/crazygames_build/submit_ready/03_videos/preview_portrait_1080x1620.mp4` | `1080×1620` H.264 MP4，`16.944s`（≤ 18 秒），`15,068,615 bytes` |

> ⚠️ **注意**：CrazyGames HTML5 上传框不支持直接拖入 `.zip`，请直接上传 `client/crazygames_build/submit_ready/01_game_upload/index.html`（或渐进式多文件目录 `web/` 内的文件）。

---

## 二、Step 1: Upload（上传与基础配置）

- **发布模式**：首次过审选择 **`Basic`**（`RELEASE_MODE = 'basic'`，零广告请求；`?ads=1` 可用于 QA 测试广告点位）；过审后使用 `--full` 切换 **`Full`** 模式
- **Game name \***：`Storage Hunter: Clean & Flip`
- **Game engine \***：`HTML5`（PixiJS v8 2.5D Illustrated Stage）
- **Does your game save progress? \***：**`Yes, using the Data Module from the CrazyGames SDK`**
- **Game options**：
  - ☑️ `The game supports mobile devices`
  - 📱 `Mobile orientation *`：**`BOTH`**（支持横屏与竖屏；`1920×1080` / `1280×720` / `800×450` / `844×390` 横屏与 `390×844` / `360×640` 竖屏全部通过 72 视图零截断、零重叠与 ≥44×44px 触控校验）
  - ⬜ 不勾选 `online multiplayer game`
  - ☑️ `The game supports CrazyGames muting audio through SDK`

---

## 三、Step 2: QA（检测与自检）

- **2.5D 插画舞台架构**：全场景使用统一暖调写实插画分层 + ≤1.5% 轻量视差 + 实时扫光、粒子与真实 Foley 采样音效；彻底移除低模几何体道具、相框式立牌与所有合成蜂鸣音（0 处 `playTone` / `createOscillator`）。
- **SDK 自动化检测**：`loadingStart` / `loadingStop` / `gameplayStart` / `gameplayStop`（带 1 秒节流保护与弹窗/后台同步）/ `happytime`（S 级高潮与大额成交）/ `data.getItem` & `setItem` / `muteAudio` 全部就绪。
- **QA Checklists**：
  - 首次进入（Stage 0）0.5 秒内直达工坊桌面（1915 铜喇叭留声机 + 海绵手势 8 字引导，无标题页与文字墙）并触发 `gameplayStart`；
  - 升级与菜单弹窗均暂停游戏并触发 `gameplayStop`，关闭后自动恢复 `gameplayStart`；
  - 已通过 `client/tests/test_v4.py` **Check 1–5** 全部测试与 **10 张实机截图逐张人工复审**：72/72 视图零截断、零省略号、零重叠、零 CJK/Emoji 泄漏，3 局完整循环与刷新存档 100% 一致。

---

## 四、Step 3: Details（文案与媒体上传）

### 1. 分类与标签
- **Category \***：`Casual`（或 `Simulation`）
- **Tags \***：`2D`、`Simulation`、`Cleaning`、`Management`、`Casual`

> ⚠️ **严格约束**：不要勾选或填写 `3D` 标签。

### 2. Short Description
```text
Scrub dirty storage finds back to golden shine, haggle with antique buyers for top dollar, and outbid rivals for the next hidden treasure.
```

### 3. Description \*（纯文本，3 段简短文案）
```text
Scrub away years of mud, rust, and dull haze to turn forgotten storage finds into gleaming antiques worth top dollar. Wipe with a wet sponge, strip stubborn oxidation with a brass brush, and buff every surface until a golden sheen sweeps across your piece and earns its Grade Seal.

Bring each freshly restored find straight to your sunlit shop counter. Collectors walk in, spot what makes your piece special, and make an offer on the spot. Lock in the cash or press your luck to haggle higher before their patience runs out, then fill your shop shelf and upgrade your tools.

Ready for the next haul? Raise the rolling shutter on a fresh storage locker, sweep your flashlight across the shadows to narrow down its value, and outbid rival hunters before the gavel falls.
```

### 4. Controls \*（纯文本）
```text
- Workshop: Click or drag across the relic to scrub mud (Sponge), strip rust (Brass Brush), and buff to a golden shine (Buff Wheel). Tap during the reveal to speed up.
- Shop Counter: Click Sell to cash out or Ask +12% to haggle with the buyer. Spend earnings in Upgrades to expand brush size, cleaning power, and buyer patience.
- Storage Auction: Move or drag your flashlight inside the locker to narrow the estimated value, then click Bid to outbid rivals before the countdown ends.
```

### 5. 媒体上传清单
- `Landscape 16:9` → `client/crazygames_build/submit_ready/02_covers/cover_landscape_1920x1080.png`
- `Portrait 2:3` → `client/crazygames_build/submit_ready/02_covers/cover_portrait_800x1200.png`
- `Square 1:1` → `client/crazygames_build/submit_ready/02_covers/cover_square_800x800.png`
- `Landscape video` → `client/crazygames_build/submit_ready/03_videos/preview_landscape_1920x1080.mp4`
- `Portrait video` → `client/crazygames_build/submit_ready/03_videos/preview_portrait_1080x1620.mp4`
