# 《Storage Hunter: Clean & Flip》CrazyGames 过审重构与旧资源清理研发计划书

> 本文档为纯工程编排与交接规范，整理自 CrazyGames 在架竞品横向评测与当前项目逐行代码审计结果，可直接按 **Phase 0 ～ Phase 4** 或拆分为 **工单 A ～ 工单 D** 交由开发人员或 AI Agent 并行实施。

---

## 一、改版目标与不可破坏的技术合规红线（Guardrails）

### 1.1 核心改造目标
针对 CrazyGames 人工编辑审校（Editorial Quality Review）与 Basic Launch 500 局留存测试中最容易被拒的 **6 大病灶**进行结构性重塑（对标在架高分作品：*Appraiser* `9.6`、*Makeover Cleaning ASMR* `9.1`、*Power Wash Town* `9.2`、*Reboot Shop* `9.0`、*Bid Boss* `8.9`、*Sunrise Mall Tycoon* `9.0`）：
1. **消除「SaaS 网页后台」观感**：将三栏管理台与连环三层弹窗收拢为「实物工作台 / 盲仓实景 / 交易柜台」直观交互；
2. **彻底修复「黑底方形 JPG 刮刮卡」穿帮**：全量藏品升级为透明背景物体图 + 像素级 Alpha 轮廓遮罩，擦拭外部背景 0 进度变化；
3. **消除前期自爆剧透**：关闭选仓文字剧透、手电筒复读台词与 AI 集体喊“假货”提示，改为视觉与手持工具取证；
4. **赋予 4 把工具真实物理差异**：告别单橡皮擦改名换皮，并取消 `75%` 一键秒清作弊感；
5. **打破 24 关纯数值换皮**：按街区解锁新修复工序与工具/声望深度，将私人博物馆改造成有动态游客的实体展厅。

### 1.2 四条不可破坏的红线
| 红线项 | 刚性要求 | 校验方式 |
| :--- | :--- | :--- |
| **1. 单文件打包与体积预算** | `python3 client/tools/build_crazygames.py` 产出的 `client/crazygames_build/index.html` 必须保持单文件零外链（仅加载官方 `crazygames-sdk-v3.js`）；最终单文件体积必须 **`< 18 MB`**（留足余量严禁触碰 CrazyGames 移动端 `20 MB` 上限）。 | `build-manifest.json` `uncompressedBytes < 18,874,368` |
| **2. CrazyGames SDK v3 与内容零违规** | 保持 `RELEASE_MODE = 'basic'`（保留 `?ads=1` 开关及 6 处 Full Launch 广告位钩子）；首屏直达实时核心玩法即上报 `gameplayStart()`，切大厅/弹层/失焦触发 `gameplayStop()`；`happytime() <= 4` 处；平台静音与广告静音联动；**0 原生 OS Emoji**、**0 `.en`/`.es` CJK 泄漏**、**0 `FORBIDDEN_IP_TERMS` 商标词**。 | `build_crazygames.py` 校验 + `test_crazygames.py` Check 1–21 |
| **3. 存档向后兼容** | 保留 `SAVE_KEY = 'storage-hunter.progress.v1'` 读写兼容：老存档缺失新增字段（如新街区工序状态、游客/布展槽位、声望新字段）时必须安全回退默认值，不得 `NaN` 或白屏。 | `test_crazygames.py` Refresh/Restore 用例 |
| **4. 7 视口全端响应式零溢出** | `1280x720`、`1920x1080`、`907x510`、`800x450`、`390x844`（手机竖屏）、`844x390`（手机横屏）、`360x540` 全视口主按钮可达、无截断、无引导/浮层遮挡、`scrollWidth <= innerWidth`。 | Playwright 多视口布局断言 |

---

## 二、Phase 0：废弃历史资源与死代码清理清单（预计瘦身 `~56 MB`）

经 `grep` 与构建脚本审计，**当前线上与 CrazyGames 提交版唯一起作用的代码与资产为**：
- 主程序：[restoration_demo.html](file:///Users/dennis/Work/github.com/ProjectStorageHunter/client/restoration_demo.html)
- 数值与文案目录：[content_catalog.json](file:///Users/dennis/Work/github.com/ProjectStorageHunter/client/data/content_catalog.json)
- 打包与媒体脚本：[client/tools/](file:///Users/dennis/Work/github.com/ProjectStorageHunter/client/tools)
- 资源目录：[client/assets/resources/items/generated/](file:///Users/dennis/Work/github.com/ProjectStorageHunter/client/assets/resources/items/generated) 与 [client/assets/resources/audio/](file:///Users/dennis/Work/github.com/ProjectStorageHunter/client/assets/resources/audio)

其余早期 Cocos Creator 工程残余与草稿文件**均已被废弃且 `0` 引用**。

### 2.1 立即可删的废弃 Cocos Creator 工程残余与草稿（约 `55 MB`）

| 路径 | 当前体积 | 废弃原因与核实情况 |
| :--- | :--- | :--- |
| `client/library/` | `47 MB` | 早期 Cocos Creator 编译缓存目录，HTML5 构建链完全不读 |
| `client/temp/` | `1.9 MB` | 早期 Cocos 临时构建产物 |
| `client/extensions/` | `4.7 MB` | `cocos-mcp-server` 与 `no-cocos-splash` 编辑器插件 |
| `client/assets/textures/` | `532 KB` | 12 张早期粗糙 Cocos 占位 `.png` 及 `.meta`（`boombox_clean.png`、`boombox_dirty.png`、`sword_clean.png`、`sword_dirty.png`、`watch_clean.png`、`watch_dirty.png`、`debris_box.png`、`debris_crate.png`、`debris_tarp.png`、`debris_tire.png`、`warehouse_bg.png`、`workshop_bg.png`），`restoration_demo.html` 与打包脚本 `0` 引用 |
| `client/assets/scripts/` | `692 KB` | 废弃 TypeScript 脚本（含过时内嵌图 `Base64Assets.ts` 等） |
| `client/assets/scenes/` | `60 KB` | 废弃 `Main.scene` 及 `.meta` |
| `client/assets/effects/` | `8.0 KB` | 废弃 `custom-clean-2d.effect` 及 `.meta` |
| `client/assets/materials*` & `client/assets/migrate-canvas.ts*` & `client/assets/**/*.meta` | `< 30 KB` | Cocos 材质与元数据 `.meta` 残余 |
| `client/profiles/` & `client/settings/` & `client/tsconfig.json` & `client/package.json` | `~220 KB` | Cocos Creator 工程配置文件 |
| `client/items_showcase.html` | `60 KB` | 早期内部物品展示静态草稿页 |
| `client/data/extended_items_schema.json` & `client/data/modern_expanded_catalog.json` | `12 KB` | 扩充阶段遗留 schema 草稿，已并入 `content_catalog.json` |

**Phase 0 清理执行命令（先 `git status` 确认无未保存改动后执行）：**

```bash
cd /Users/dennis/Work/github.com/ProjectStorageHunter/client

rm -rf library temp extensions profiles settings \
       assets/textures assets/scripts assets/scenes assets/effects \
       assets/materials assets/materials.meta assets/migrate-canvas.ts assets/migrate-canvas.ts.meta \
       tsconfig.json package.json items_showcase.html \
       data/extended_items_schema.json data/modern_expanded_catalog.json

find assets -name "*.meta" -delete

# 验证清理后主打包与全部自动化检查零受损
python3 tools/build_crazygames.py
```

### 2.2 Phase 1 透明抠图替换完成后需删除的 24 张旧黑底 `.jpg` 藏品图（约 `1.6 MB`）

> ⚠️ **注意执行顺序**：下列 24 张位于 `client/assets/resources/items/generated/` 的黑底方图，**必须在 Phase 1 `Task 1.1` 生成对应 `24` 张透明 `.webp` 并更新 `content_catalog.json`、`RELIC_TEXTURE_MAP`、封面脚本引用之后再删除**：

1. `antique_pocket_watch_1888.jpg`
2. `apollo_chronograph_1969.jpg`
3. `apple_1_prototype_1976.jpg`
4. `arcade_motherboard_1978.jpg`
5. `aztec_turquoise_serpent_mask_1480.jpg`
6. `benin_ivory_leopard_mask_1550.jpg`
7. `crusader_helmet.jpg`
8. `dutch_golden_age_portrait_1655.jpg`
9. `euv_3nm_ai_wafer.jpg`
10. `faberge_imperial_egg.jpg`
11. `genesis_cold_storage_vault.jpg`
12. `impressionist_water_lilies_1899.jpg`
13. `intel_4004_wafer_1971.jpg`
14. `leica_m3_camera.jpg`
15. `mark_v_diving_helmet.jpg`
16. `ming_blue_dragon_meiping_1415.jpg`
17. `napoleon_cavalry_sabre_1805.jpg`
18. `pharaoh_gold_scarab_pectoral_1330bc.jpg`
19. `polynesian_tiki_navigators_staff_1770.jpg`
20. `retro_boombox_1984.jpg`
21. `shang_bronze_taotie_ding_1100bc.jpg`
22. `spanish_gilded_sextant_1720.jpg`
23. `victrola_gramophone.jpg`
24. `yuanmingyuan_jade_seal_1790.jpg`

### 2.3 严禁误删的核心保留资产清单（Keep List）
- 场景与封面底图：`cover_keyart_bg.jpg`（`create_covers.py` 封面合成必需，**严禁删除**）、`storage_locker_interior_scene.jpg`
- 通用开箱道具：`salvage_scrap_crate.jpg`、`antique_heavy_safe.jpg`、`antique_mystery_chest.jpg`
- 加载徽章：`ui_gavel_emblem.png`
- 6 位角色立绘：`char_player_dennis.jpg`、`char_auctioneer_dan.jpg`、`char_rival_dave.jpg`、`char_rival_mary.jpg`、`char_rival_darrell.jpg`、`char_vip_collector.jpg`（注：如需在竞拍/交易界面做动效或去背景半身立绘，可基于这 6 张衍生透明 PNG/状态帧，但在确认无需回退前保留原文件）
- 音频资产：`client/assets/resources/audio/` 目录下全部 9 条 `44.1 kHz` 立体声 `.m4a`（`bgm_auction_tension.m4a`、`bgm_workshop_chill.m4a`、`sfx_coin_cash.m4a`、`sfx_crate_crack.m4a`、`sfx_gavel_strike.m4a`、`sfx_scrub_brush.m4a`、`sfx_scrub_polish.m4a`、`sfx_scrub_sponge.m4a`、`sfx_shutter_roll.m4a`）

---

## 三、主工程源码定位地图（`client/restoration_demo.html` 关键索引）

当前主程序为单文件 `client/restoration_demo.html`（共 `23,609` 行），改造前请对照以下核心区块与函数坐标，避免误删或破坏原有状态钩子：

### 3.1 HTML 视图容器与弹窗层
| 区块 / ID | 行号 | 当前职责 | 改造去向 |
| :--- | :--- | :--- | :--- |
| `#screen-sanctuary` | `L9207` | 双选主大厅（2 列门户卡片） | 保持非首次默认回流入口，视觉去表单化 |
| `#screen-museum` | `L9280` | 私人博物馆 3 列静态缩略图网格 | **Phase 4** 升级为动态游客横版展厅走廊 |
| `#screen-warehouse` | `L9327` | 选仓街区页（3 张卡片+直白文字剧透） | **Phase 3** 改为三扇卷帘门 + 视觉封条外观 |
| `#screen-auction` | `L9489` | 手电筒暗仓竞拍页 | **Phase 3** 改为多道具暗仓照亮 + 角色举牌动画 + 快捷键 |
| `#screen-unboxing` | `L9635` | 左中右三栏拆箱页（`.haul-three-columns`） | **Phase 2** 彻底拆除三栏，改为单张实景仓储交互舞台 |
| `#screen-workshop` | `L9870` | 3 栏工坊页（居中 500x500 画布 + 右侧卡片栈） | **Phase 1** 改为全屏木质工作台 + 透明遮罩 + 桌面拟物工具 |
| `#modal-auction-won` | `L10076` | 竞拍胜出剪锁弹窗 | 保留轻量动效确认（可保留 ID 兼容测试） |
| `#modal-museum` | `L10127` | 顶部栏快捷博物馆查看窗 | 同步展示新版展品图与状态 |
| `#modal-appraisal` | `L10147` | 鉴宝证书 + 3 买家卡片 + 1 次随机议价按钮 | **Phase 2** 合并入交易柜台（保留核心函数签名） |
| `#modal-bailout` | `L10253` | 公会低资金救济窗 | 保留（含 AdBlock 防软锁死保底逻辑） |
| `#modal-tv-recap` | `L10278` | 盈利电视账单明细弹窗 | **Phase 2** 收敛并入柜台同屏结算条 |
| `#modal-tutorial-complete` | `L10329` | 极简 3 步教学完成弹窗 | 保留 |
| `#deal-feedback-popup` | `L10357` | 返回选仓页的 ROI 飘窗 | **Phase 2** 精简或并入柜台直接结算 |

### 3.2 核心 JavaScript 模块与待改函数坐标
| 模块 / 函数名 | 行号 | 核心职责与修改点 |
| :--- | :--- | :--- |
| 模块 0 / 0A-2 / 0B（`L10373–11050`） | `L10373+` | 多语言字典 `I18N_DICT`、`UI_ICONS` 矢量图标、跑马灯滚动 |
| 模块 1 & 2（`L11050–16244`） | `L11050+` | CrazyGames SDK v3 适配器与 9 音轨 `ASMRSoundEngine`（**保持不动**） |
| `DISTRICT_UNLOCK_RULES` & `getTrapClue` | `L16053` / `L16176` | 街区解锁门槛与陷阱文本生成（Phase 3 删除直白剧透，Phase 4 扩展 Rank 5–8 实质特权） |
| `DIRT_GRID_SIZE`（当前 `8`） | `L16286` | 污垢计分网格（Phase 1 升级为 `16` 并配合 `validObjectCells[]` 物体像素掩码） |
| `updateFlashlightBeamAt(px, py)` | `L17233` | 暗仓手电筒逻辑（Phase 3 改为逐个照亮 4～6 件立体分布道具热点） |
| `isTutorialFirstAuction` / `playerPlaceBid` / `aiPlaceBid` | `L17475–17900` | 保留首场静待点击中标逻辑；Phase 3 删除 AI 提前喊假/喊空台词并加入快捷键 |
| `startCrowbarQTE()` | `L18934` | 1D 跑针撬锁条（Phase 2 改为保险箱实景原地撬棍压弯/密码盘交互） |
| `updateToolRackForCategory(category)` | `L19610` | 仅改名工具卡文字（Phase 1/4 替换为实际物理笔刷与街区专属工序开关） |
| `renderLoadedRelic` / `drawStampSeal` / `drawRustLayer` / `drawMudLayer` | `L19970–20240` | **Phase 1 核心**：叠加木质台面、透明轮廓 `source-atop`/`destination-in` 遮罩、移除统一卡通皇冠章 |
| `scrubAt(x, y)` | `L20672` | 4 工具单橡皮擦（Phase 1 拆为起泡、钢丝划痕+火花、脉冲双清、手动抛光带 4 套物理逻辑） |
| `checkWorkshopHotspotClue` | `L21183` | 55% 自动弹窗剧透（Phase 1 改为玩家自主拖放大镜/UV 灯照射查验） |
| `upgradeWorkshopTools` & `usePowerBuffer` | `L21272` & `L21332` | 工具 Lv.3 封顶 & 75% 一键秒清作弊（Phase 1 改高转速抛光工具，Phase 4 扩至 Lv.5） |
| `attemptBuyerHaggle` / `openAppraisalModal` / `openTvRecapModal` / `claimEpisodeAndReturn` | `L21553–21960` | **Phase 2 核心**：柜台连续滑块谈判 + 买家耐心度 + 单屏净利结算收口 |

---

## 四、分阶段详细研发任务书（Phase 1 ～ Phase 4）

---

### Phase 1（P0 · 工坊核心重做：透明真物体 + 木质工作台 + 4 工具物理 + 放大镜/UV 鉴伪）

> **核心原则**：确保玩家打开工坊的第一眼就是一块完整的复古木质修复台，擦物品外面的桌面没有任何进展，4 种工具有明确的手感差异，鉴伪靠亲手拿工具照出来而不是系统塞卡片剧透。

#### Task 1.1：打包工具扩展 `.webp` 支持 + 24 件藏品自动透明抠图与木质工作台底图生成
- **改动文件**：`client/tools/build_crazygames.py`、新增 `client/tools/prepare_workshop_assets.py`、新增 `client/assets/resources/items/generated/workbench_wood_bg.jpg`、新增 `24` 张 `*_cutout.webp`（或原地替换为 `.webp` 并更新 `content_catalog.json`）
- **实施细则**：
  1. 在 `build_crazygames.py` `L170–245` 的 `img_pattern` 正则中增加 `webp` 扩展名匹配，`_encode_generated_image` 支持将 `.webp` 按 `data:image/webp;base64,{b64}` 内联打包，并保持单图尺寸 `<= 768x768`、总包体严格 `< 18 MB`。
  2. 利用本机已验证可用的 macOS Vision `VNGenerateForegroundInstanceMaskRequest`（通过 `swift` 脚本）配合 Pillow 对 24 张 `768x768` 藏品图提取主体 Alpha Mask：
     - **特别处理底部黑色展台/绒布底座**（如 `retro_boombox_1984.jpg` 的黑台、`ming_blue_dragon_meiping_1415.jpg` 的绒布桌面）：Vision 前景分割后结合底部亮度/饱和度阈值与边缘羽化（`1.5px`），若个别藏品（如 `impressionist_water_lilies_1899.jpg` 框画、`yuanmingyuan_jade_seal_1790.jpg`）抠图边缘不佳，则单独重新生成纯色/绿幕背景图再精确抠像；
     - 在工坊/清单内统一人工目检全部 24 张透明 `.webp`，要求轮廓干净、无黑边锯齿、透明外缘透明像素占比 `30% ~ 65%`，单张体积控制在 `45–80 KB`。
  3. 生成 1 张 `1280x720` **正俯视（Top-down / High-angle）复古木质修复工作台实景底图** `workbench_wood_bg.jpg`：暖色调胡桃木纹桌面，左/上缘自然分布维修垫、软毛刷/小托盘等氛围静物，中央大块干净皮革操作垫留给主藏品，**严禁任何 AI 文字或水印**。
- **验收标准**：
  - 24 张 `.webp` 透明通道经 `PIL` 检查均含完整 `RGBA` Alpha 通道且中心目标主体占框比合理；
  - `build_crazygames.py` 可正常打包 `.webp`，打包总大小 `< 15 MB`。

#### Task 1.2：`#screen-workshop` 全屏木质工作台重构 & 像素级 Alpha 轮廓遮罩
- **改动文件**：`client/restoration_demo.html`（`#screen-workshop` HTML/CSS 与 `L19949–21085` Canvas 引擎）
- **实施细则**：
  1. **全屏桌台排版**：移除 `#screen-workshop` 两侧宽厚的深蓝网页侧边栏，将 `workbench_wood_bg.jpg` 设为工坊铺满全屏的背景底图，修复物体直接放在桌面中央皮革垫上方，在物体正下方用 `canvas-clean` 实时投影 `ctx.shadowBlur` 接触阴影（随清理进度微微增强立体感）；顶部/角落保留紧凑半透明浮雕徽章与轻量进度环，消除四周大片纯黑留白。
  2. **离线 Alpha 掩码与有效像素计分**：
     - 物品加载完成后，绘制到离屏 `160x160`（或 `500x500`）辅助画布 `alphaMaskCanvas` 上采样 `alpha > 32` 区域，生成 `16x16 = 256` 格的 `validObjectCells` 布尔表（以及每格对应非透明像素权重）；
     - `recomputeGridMetrics()` **只统计 `validObjectCells[i] === true` 的格子**，彻底保证擦物品外部桌面 `0` 计分、不掉泥、不计入 Grade-S 要求；
     - `drawMudLayer()` 与 `drawRustLayer()` 绘制完整污垢与铁锈纹理后，立即执行 `globalCompositeOperation = 'destination-in'` 绘制一次物体图像本身（**按对象 Alpha 轮廓精确裁切**），使泥垢与铁锈只长在器物表面上，背景保持一尘不染。

#### Task 1.3：4 把工具真实物理差异化 + 移除「75% 一键跳过」作弊按钮
- **改动文件**：`client/restoration_demo.html`（`L9974–10072`、`.ws-sidebar-right` CSS、`scrubAt()` `L20672`、`usePowerBuffer()` `L21332`）
- **实施细则**：
  1. 将右侧竖排 `.tool-card` 网页列表改造成木工作台右侧边缘的**拟物工具托盘**（带真实阴影与选中抬起态），桌面悬停光标保留实时跟随的工具图标并随移动速度微微倾斜。
  2. 在 `scrubAt(x, y)` 区分 4 种明确工具物理（同时绑定已有 `ASMRSoundEngine` 音频音高调制）：
     - **`sponge`（泡沫清洁海绵）**：先在笔触位置留下白色半透明泡沫印并伴随软气泡粒子，经过 `0.3s` 渐消后带走泥垢层，连续画圈形成肥皂泡清洗爽感；
     - **`wirebrush`（钢丝刷 / 刮铲）**：沿运动切线方向绘制 **4～6 条平行金属细刮擦路径**（不再用圆点擦除）+ 飞溅棕红铁锈碎屑与微火花；若擦过 `mudGrid[idx] >= 0.45` 的厚泥区域，明确扣减品相并生成表面微划痕提示；
     - **`ultrasonic`（高频脉冲喷头）**：发射扩散脉冲环粒子，同步震碎死角混合泥锈，带脉冲声效反馈；
     - **`polish`（旋转抛光布轮）**：沿擦拭轨迹只在已除锈区域实时擦亮 `canvas-spark` 镜面反射条纹与星光粒子；
  3. **改造 `#btn-power-buffer`**：删除原 `usePowerBuffer()` 在 `75%` 清洁度时直接 `ctxMud.clearRect` / `polishGrid.fill(0.96)` 秒清一切并直接完事的机制；点击该按钮改为开启 **`6 秒「Turbo 高速抛光轮」增益状态`**（鼠标按住划过时抛光半径 `1.6x`、光泽增速 `2.4x`），依然需要玩家亲手把布轮划过器物表面完成最后的镜面高光拉丝，成就感完整保留。（注：需同步保留 `#btn-power-buffer` ID 与测试友好的阈值保护逻辑，具体见 `Task 4.3`。）

#### Task 1.4：废除统一皇冠章 + 手持放大镜 & UV 紫光灯自主鉴伪
- **改动文件**：`client/restoration_demo.html`（`drawStampSeal` `L20001`、`checkWorkshopHotspotClue` `L21183`）与 `client/data/content_catalog.json`
- **实施细则**：
  1. 彻底移除所有文物通用同一个黄色 16 齿锯齿圆印（`drawStampSeal`）；真品改为按照藏品年代材质生成的**内嵌表面微小铭刻/钢印纹理**（`globalCompositeOperation = 'source-atop'` + 浮雕凹凸线框），仿品则隐藏一条**合成树脂补胶缝 / 现代激光误码**（平时极淡，**UV 紫光灯照到时发出高对比度荧光绿/紫显现**）。
  2. 在工作台左上角放两件可开关拖拽的小工具：**光学放大镜（Loupe）**与 **UV 紫光手电**：
     - 当玩家清理掉热点周围 `>= 50%` 泥垢后，**不再主动弹出绿色/红色结果横幅直接告诉玩家真假**，而是出现提示气泡：*“似乎发现可疑标记，拖入放大镜/UV 灯查验”*；
     - 玩家用放大镜或 UV 灯框住热点 `>= 0.5 秒` 后触发高倍局部放大透镜渲染（canvas 局部 `2.2x` 缩放圆框），亲眼看到“原厂年份刻痕”或“荧光假补胶线”后，才解锁真伪认定按钮（或直接点击【确认假货止损回收】）。

---

### Phase 2（P0 · 拆箱去三栏实景化 + 鉴宝/结算三窗合一交易柜台）

> **核心原则**：消除 `#screen-unboxing` 最像管理后台的三栏卡片结构，以及“洗完 1 件物品连续关 3 个文本弹窗”的繁琐节奏。

#### Task 2.1：`#screen-unboxing` 废除 `.haul-three-columns`，重塑单屏盲仓实景开箱舞台
- **改动文件**：`client/restoration_demo.html`（`L9635–9867`、相关 CSS、`L18088–19597`）
- **实施细则**：
  1. 删掉左侧 `290px` 废铁文本文档框 + 中间 4 个 CSS 渐变方格 + 右侧 `290px` 保险箱 4 按钮卡片栏，改为**单张铺满视口的仓库内部实景舞台 `#unboxing-scene-stage`**（复用高精度 `storage_locker_interior_scene.jpg` 作为氛围场景背景）：
     - **左前地面实物区（原废铁堆）**：直接摆放带描边高光的麻袋与金属废料包（`salvage_scrap_crate.jpg` 去背景化或立体包裹框），**直接点击废铁堆爆出飘字金币并飞入顶部余额**，原地翻开隐藏次级小木箱/礼盒；
     - **正中核心堆叠区（4 件具象实物障碍）**：把 4 块 `.debris-box` 改为堆叠错落、带投影和物理微晃的**纸箱 / 旧木板 / 帆布罩 / 生锈工具箱**实体 SVG/贴图，点击向四周物理抛飞散开碎片，逐层露出身后发光的藏品真容及 2～3 口待挑**实体木箱（#heavy-crates-grid 原地开盖表现）**；
     - **右后角落重型保险箱（#safe-slot-wrap）**：把 `antique_heavy_safe.jpg` 直接置于地面角落，点击激活时**直接在保险箱锁栓位置弹出实体撬棍与绿色扭矩弧区**（代替原先脱离画面的网页水平横条 `#qte-needle`），支持点击 / `Space` 物理压弯撬棍弹开保险箱门并喷出金表/现金动画。
  2. 清完杂物选中核心箱体后，底部原地浮现硕大的 **`搬上修复工作台 →`** 主按钮（保留 `#btn-scrap-claim`、`.debris-box`、`#safe-qte-panel`、`#btn-enter-workshop` 等关键 DOM ID 以兼容旧存档和回归脚本挂载）。

#### Task 2.2：鉴宝 / 交易柜台 / 利润汇总「三窗合一」与连续报价滑块
- **改动文件**：`client/restoration_demo.html`（`#modal-appraisal`、`#modal-tv-recap`、`#deal-feedback-popup` 及 `L21368–22050`）
- **生成/复用素材**：新建 `1` 张 `1280x720` **典当古董鉴定柜台实景图** `appraisal_counter_bg.jpg`（暖木柜台 + 绿丝绒布 + 黄铜台秤，零 AI 乱字）
- **实施细则**：
  1. **三窗合一**：洗完点击前往鉴宝后，不再连续弹 `#modal-appraisal` → `#modal-tv-recap` → `#deal-feedback-popup` 三个遮罩，而是进入一体化**收藏家交易柜台界面**（可复用 `#modal-appraisal` 全屏容器并让 `#modal-tv-recap` / `#deal-feedback-popup` 退化为可选快关或不阻塞的直接返回）：
     - 桌面正中陈列刚刚修好的**透明 `.webp` 文物** + 极简品相星级/等级章（将原 15 块文字指标压缩为清晰 3 项：`成色 Grade` / `原厂认证状态` / `净赚估价`）；
     - 桌对面展示当前选中的买家半身立绘（典当老板 / 画廊策展人 / VIP 斯特林爵士）+ 实时情绪微动动画与对话气泡。
  2. **连续报价滑块（Offer Slider）替换“1 次随机赌博”**：
     - 参考 *Appraiser* `9.6/10`：增加 `0.85x ~ 1.35x` 连续滑动报价条 + 买家**3 格耐心心形/怒气槽**。拉高报价有风险掉耐心，顺着买家性格（如急着收货 vs 挑剔品相）最多可与买家来回拉锯 **2～3 轮反报价**，谈崩才压低或拂袖，极大提高交互策略感（同时保留 `attemptBuyerHaggle()` 供兼容性/自动化调用，但交互上走滑块出价）；
     - 新增 **「失误展示架（Mistake Shelf）」**：万一玩家看走眼把高仿赝品买回家，在柜台可选择“低价卖废品”或“挂上工坊失误耻辱墙作纪念”。
  3. **同屏一键结算**：成交或留存博物馆时，右侧底栏直接划出紧凑「本仓收支简表（竞拍成本 `-X` + 废品盲盒 `+Y` + 藏品成交 `+Z` = 净利与 ROI%）」，点击 **`收款并前往下一仓 →`** 直接在画面上爆金币进入下一轮（Full Launch 双倍激励视频按钮同屏保留不缺失）。

---

### Phase 3（P0+P1 · 竞拍去剧透化 + 真看货手电筒 + 动态举牌快捷键）

> **核心原则**：让“开盲盒赌石”的紧张刺激感真正成立——不再用文字告诉你里面是空箱，而是让你拿手电筒亲自看进去猜。

#### Task 3.1：`#screen-warehouse` 改为「三扇卷帘门」外观，移除文字剧透
- **改动文件**：`client/restoration_demo.html`（`#screen-warehouse`、`renderWarehouseWave` `L22193`、`getTrapClue` `L16176`）
- **实施细则**：
  1. 删除选仓卡片上明确写着 *“Movie prop rental return” / “Returned boxes — contents removed”* 的直白陷阱剧透词（保留中性氛围标签，如“仓库湿度较高”“门锁曾被撬动过”）；
  2. 收起或简化过细的美元预测报表，将 3 张候选卡片视觉改版为 **3 扇带门牌号、锁扣质感与模糊门缝微光的卷帘门外观**，点击拉开进入实景竞拍。

#### Task 3.2：`#screen-auction` 多道具可照亮布景 + 真实视觉真伪差 + 取消 AI 自爆剧透
- **改动文件**：`client/restoration_demo.html`（`#screen-auction`、`updateFlashlightBeamAt` `L17233`、`syncBotFoldStates` & `aiPlaceBid` `L17415–17680`）
- **实施细则**：
  1. 在 `.shutter-viewport` 的 `storage_locker_interior_scene.jpg` 内部构建 **4～6 个前后景独立道具热点**（如前排纸箱、蒙尘白布一角、金属反光角、墙边木箱），移动手电筒光束（`115px` 局部聚光遮罩）扫过不同区域时，局部区域才会以高清晰度显示出真实隐藏物件细节（参考 *Bid Boss* `8.9/10`）；
  2. **真视觉差异替代同图诈骗**：当本仓结果为 `empty_junk` 时，仓内露出的是撕裂空纸箱、瘪轮胎与空货架；当为 `counterfeit` 时，藏品半掩局部露出明显塑料注塑合模线、错色廉价反光等外观线索（不弹窗写“这是假货”）；
  3. **禁止 AI 替玩家做决策**：修改 `aiPlaceBid` 与 `syncBotFoldStates`，删除第 `9` 秒 AI 集体退出并大喊 *“那些箱子看着像空心的！快跑！”* 的白给脚本，改为 AI 根据自身盲区猜测各有退让或虚张声势加价，真正把判断权交还给玩家手里的手电筒。

#### Task 3.3：竞拍人物动态表现 & 桌面快捷键流畅节拍
- **改动文件**：`client/restoration_demo.html`（`.bidder-card` CSS、`keydown` 事件 `L19020`、`playerPlaceBid` `L17813`）
- **实施细则**：
  1. 给玩家与 3 名对手角色卡加入 **举牌弹起动画（CSS 关键帧+手持木牌倾斜弹出）**、领先者呼吸浮光、竞价失败后垂头灰阶晃动效果，配合拍卖师随倒计时加速的敲槌摆动动效。
  2. 绑定桌面高频快捷键：`Space` / `1` = 小幅跟价（`+$30` 档），`2` = 大幅跟价（`+$60` 档），`B` = 一口价买断，`P` = 弃拍退出（确保输入框聚焦及弹窗激活时不误触，且屏蔽 `Space` 滚动网页）；当 3 名 AI 对手全部弃拍且玩家领拍时，缩短等待直接 `0.6s` 敲槌成交。

---

### Phase 4（P1 · 分街区新修复工序 + 活体游客博物馆 + 全套测试与媒体同步）

> **核心原则**：解决“第 3 局以后跟第 1 局一模一样”的疲劳问题，让博物馆名副其实。

#### Task 4.1：按街区递进的新修复机制 & 扩展工具/声望特权
- **改动文件**：`client/restoration_demo.html` & `client/data/content_catalog.json`
- **实施细则**：
  1. 按 8 个街区解锁 **3 种增量微工序**（均基于现有工具槽扩展，不增加复杂 UI 弹窗，且必须保证工坊平均操作时长依然紧凑在 `20–35 秒/件`）：
     - **街区 1–2（市郊仓库 & 海港码头）**：基础刮泥 + 泡沫清洁 + 抛光；
     - **街区 3–4（贵族军械 & 外交使馆区）**：开局偶发生锈紧固件——需先用工具轻点拧开 **2～3 颗卡死螺丝/掀开护盖**，才能彻底清出底部暗格；
     - **街区 5–6（欧洲艺库 & 探险公会）**：瓷器/玉玺/画作偶发细微裂纹——新增 **「金缮修补笔」** 沿发光虚线描合裂纹提升 S 级倍率；
     - **街区 7–8（埃及密库 & 硅谷晶圆）**：新增精密部件 **气吹清灰 + 通电点亮测试开关**（晶圆/电子机通电亮起霓虹指示灯反馈）。
  2. **扩展工具与声望上限**：`workshopToolTier` 从 `Lv.3` 扩展至 **`Lv.5`**（增加自动吸附最后 `3%` 边角尘埃、宽幅抛光轮等升级）；**声望 `Lv.5 ~ Lv.8`**（`Guild Baron` 至 `Mythic Magnate`）分别补齐实际玩法特权（例：买家耐心 `+1` 格、UV 灯自动标亮可疑微距范围、起拍价折扣、VIP 到访率提升）。

#### Task 4.2：`#screen-museum` 从静态 3 列清单改造成「可逛展动态游客博物馆」
- **改动文件**：`client/restoration_demo.html`（`#screen-museum`、`renderSanctuaryScreen`、`L16878–17029`）
- **实施细则**：
  1. 上半部（或主视口）重做为**横版 2D 实体画廊走廊舞台（Canvas 或分层场景 DOM）**：
     - 8 个文化分区展位以实体玻璃展柜一字排开，里面摆放玩家修好的 **透明 `.webp` 藏品**（附聚光射灯）；
     - 场上实时生成 **4～8 名带行走/驻足帧动画的看展游客小人**，在展柜之间随机走动、在 S 级稀世藏品前举起相机拍照（闪烁白光），并定期在游客头顶冒出 **`+$80` / `+$140` 门票金币气泡**，点击气泡或 `#btn-collect-museum-tickets` 即可一键吸入余额；
  2. 新增「**镇馆之宝推荐位（Featured Pedestal）**」交互：玩家可点击任意已展藏品将其设为今日焦点，提供额外的游客吸引加成与套装 `+200` 横幅提示；下方保留紧凑收起式图鉴切换（含兼容 `#btn-museum-exit` 与 `#btn-collect-museum-tickets` 的全部已有交互路径）。

#### Task 4.3：自动化测试升级、媒体重录与最终过审预演
- **改动文件**：`client/tests/test_crazygames.py`、`client/tools/create_covers.py`、`client/tools/record_previews.py`、`client/submission/README.md`、`client/submission/CRAZYGAMES_SUBMISSION_CHEATSHEET.md`
- **实施细则**：
  1. 同步更新 `client/tests/test_crazygames.py` 中对旧三栏 DOM / 旧 8x8 网格 / 旧三连弹窗断言的测试用例，并**新增 Check 22 专项验收用例**：
     - 在桌面与移动端视口测试**仅擦拭物体轮廓外透明背景像素**：确认 `mudRemaining` 与 `Grade` 严格纹丝不动（`=== 0%` 进度变化）；
     - 验证三窗合一交易柜台滑块讲价收益与 `playerCash` 增量精确守恒（`exit` / `museum` / `sell` 三分支均零误差）；
     - 验证新版 `client/crazygames_build/index.html` 体积 **`< 18 MB`**、全量 `.webp` 解码无 404/broken image、24 关新工序可正常推进、0 JS 运行时异常。
  2. 新木质工作台与透明藏品上线后，运行 `python3 client/tools/record_previews.py` 重录横竖版 17 秒实机预览视频（确保非分片 MP4 `moof=0`），并视新视觉调性运行 `python3 client/tools/create_covers.py` 更新封面。
  3. 全套运行 `python3 client/tests/test_crazygames.py` 至 **全部检查 `exit code 0` 通过**。

---

## 五、多人 / 多 Agent 并行派单拆分建议（零文件冲突方案）

如你将该计划拆派给多个人或多个 Agent 并行开发，建议严格按下方 **文件所有权隔离方案** 执行，防止多人同时修改 `client/restoration_demo.html` 造成大面积代码覆盖冲突：

| 工单编号 | 角色职责 | 独占负责文件 / 区间 | 依赖顺序 | 交付与验收方式 |
| :--- | :--- | :--- | :--- | :--- |
| **工单 A** | **资源清理与媒体构建工程师** | `Phase 0` 删旧文件；新增 `prepare_workshop_assets.py`、`24` 张 `.webp`、`workbench_wood_bg.jpg`、`appraisal_counter_bg.jpg`；修改 `client/data/content_catalog.json` 与 `client/tools/build_crazygames.py` | **最先开工**（无前置依赖） | 提交所有资产，运行 `build_crazygames.py` 打包通过并截图核对 24 张 `.webp` 抠图无黑边后删除 24 张旧 `.jpg` |
| **工单 B** | **核心修复画布工程师** | `client/restoration_demo.html` **只修改** `#screen-workshop` 区块（CSS + `L9870–10072` HTML + `L19600–21367` Canvas/工具物理/Alpha 掩码/放大镜/UV/分街区新工序 JS） | 资产接口对齐后可与工单 C 并行（建议拆出独立 JS 补丁或在稳定分支依次合入） | 本机独立验证擦背景 `0%` 变化、4 工具粒子差异、放大镜与 UV 照伪 |
| **工单 C** | **场景交互与经济流工程师** | `client/restoration_demo.html` **只修改** `#screen-warehouse`、`#screen-auction`、`#screen-unboxing`、柜台讲价（替代 `#modal-appraisal`/`#modal-tv-recap`）与 `#screen-museum` | 在工单 B 合并进主干后合并，或由 1 人先后完成 B -> C | 验证去三栏开箱、无剧透手电筒多热点、滑块还价、动态游客展厅 |
| **工单 D** | **QA 与提审包装工程师** | `client/tests/test_crazygames.py`、`client/tools/record_previews.py`、`client/submission/*` | 等 **B + C** 合入完毕 | 补齐 Check 22，重录 `1920x1080` 与 `1080x1620` MP4，跑通全部测试并在 7 视口真机检查零报错后签字 |

---

## 六、每次交付必跑验收命令汇总

```bash
cd /Users/dennis/Work/github.com/ProjectStorageHunter

# 1. JS 双脚本语法静态检查
python3 -c "
import re, subprocess, tempfile, os
html = open('client/restoration_demo.html').read()
for i, s in enumerate(re.findall(r'<script(?![^>]*src=)[^>]*>(.*?)</script>', html, re.S)):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f:
        f.write(s); p = f.name
    r = subprocess.run(['node', '--check', p], capture_output=True, text=True)
    os.unlink(p)
    assert r.returncode == 0, f'Script {i} error: {r.stderr}'
print('JS syntax OK')
"

# 2. 打包单文件（强制校验 IP / Emoji / CJK / 体积 < 18 MB）
python3 client/tools/build_crazygames.py

# 3. 重录实机视频（Phase 1-4 全部合入后执行）
python3 client/tools/record_previews.py

# 4. 运行全套浏览器自动化测试
python3 client/tests/test_crazygames.py
```
