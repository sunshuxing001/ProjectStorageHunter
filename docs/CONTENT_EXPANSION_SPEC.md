# 《仓库寻宝大亨》内容扩充技术规范与架构设计方案

> [!IMPORTANT]
> **文档目标**：本方案旨在为后续开发人员与策划提供一套标准化、零歧义的**仓库（Districts/Lockers）与物品（Relics/Mystery Crates/Safes）扩充规范**。遵循本规范可在不破坏现有核心玩法、存档兼容性及 CrazyGames 平台性能指标的前提下，将游戏从当前的「7 大赛区 / 20 件重宝」平滑扩展至「20+ 赛区 / 100+ 件重宝 / 300+ 件盲盒物品」。

---

## 一、 现状基线与核心痛点诊断

在动手开发前，接手人员需清楚当前代码库的单文件结构与硬编码边界：

| 模块 | 当前所在文件与位置 | 现状说明 | 扩充时的核心痛点 |
| :--- | :--- | :--- | :--- |
| **重宝与盲仓字典** | [`restoration_demo.html`](../client/restoration_demo.html#L8238-L9425) (`REPOSITORIES`) | 20 个仓库/重宝对象直接硬编码在 HTML 内联脚本中 | 每次新增物品需直接改 1.5 万行的单文件，极易引发合并冲突 |
| **赛区轮换配置** | [`restoration_demo.html`](../client/restoration_demo.html#L9427-L9436) (`WAREHOUSE_WAVES`) | 7 个固定数组，每个固定 3 间候选仓 | 缺乏等级准入（Tier）、解锁条件及赛区分类筛选 |
| **贴图映射表** | [`restoration_demo.html`](../client/restoration_demo.html#L8210-L8236) (`RELIC_TEXTURE_MAP`) | 键名与本地 JPG 路径手动映射 | 新增物品需在多处同步添加键名，容易漏配 |
| **小盲盒池** | [`restoration_demo.html`](../client/restoration_demo.html#L10865-L10915) (`BONUS_SECONDARY_POOL` 等) | 全赛区共用一套通用真品/赝品/空箱随机池 | 新主题赛区（如深海、太空）开出普通车库旧货会产生违和感 |
| **博物馆与图鉴** | [`restoration_demo.html`](../client/restoration_demo.html#L6695-L6726) / [`#modal-museum`](../client/restoration_demo.html#L7555-L7575) | 多处文案与计算硬编码了 `20`（如 `0/20`） | 增加物品数量后，硬编码的 `/20` 计数器与单页网格会失真或溢出 |
| **打包管线** | [`build_crazygames.py`](../client/tools/build_crazygames.py) | 将所有本地图片转成 Base64 内联进单个 `index.html`（当前约 6.75 MB） | 物品扩充到 100 件时，单 HTML 会膨胀至 25 MB+，导致首屏解析卡顿 |

---

## 二、 总体架构演进蓝图

后续开发应采用 **「配置表外置（JSON Schema） + 构建期注入/分包 + 运行时动态渲染」** 的架构，开发与构建链路如下：

```mermaid
flowchart LR
    subgraph 策划与美术配置层 ["1. 策划与美术资产层 (client/data & assets)"]
        D1["districts.json<br/>(赛区与阶级配置)"]
        D2["relics.json<br/>(盲仓与压轴重宝表)"]
        D3["mystery_pools.json<br/>(小盲盒与保险箱池)"]
        D4["debris_themes.json<br/>(障碍物主题表)"]
        A1["assets/resources/items/<br/>(原始图片资产)"]
    end

    subgraph 自动化构建与校验层 ["2. 构建与门禁层 (client/tools)"]
        V1["validate_content.py<br/>(Schema/三语/数值平衡校验)"]
        B1["build_crazygames.py<br/>(WebP转换 + 首包内联 + 懒加载清单)"]
    end

    subgraph 运行时与测试层 ["3. 运行时与回归层 (client/crazygames_build)"]
        R1["index.html<br/>(首屏核心包 ≤ 5MB)"]
        R2["assets/bundles/wave_*.webp<br/>(非首屏赛区按需加载)"]
        T1["test_crazygames.py<br/>(14+ 项全自动回归测试)"]
    end

    D1 & D2 & D3 & D4 & A1 --> V1
    V1 -->|校验通过| B1
    B1 --> R1 & R2
    R1 & R2 --> T1
```

---

## 三、 数据结构与配置规范（Data Schemas）

所有新增内容严禁再硬编码进业务逻辑函数，必须统一收敛至 `client/data/` 目录下的 4 张核心配置表。

### 3.1 赛区配置表（`client/data/districts.json`）

用于替代现有的静态 `WAREHOUSE_WAVES` 数组，支持**分级解锁（Tier）**、**主题小盲盒池绑定**与**工坊专属污垢材质**。

| 字段名 | 类型 | 必填 | 规范说明 |
| :--- | :--- | :---: | :--- |
| `districtId` | `string` | 是 | 全局唯一赛区标识，使用小写蛇形命名，如 `"brooklyn_garage"`、`"sunken_galleon"` |
| `tier` | `1 \| 2 \| 3 \| 4` | 是 | 赛区阶级：`1`=新手民用仓，`2`=专业行家仓，`3`=跨国拍卖金库，`4`=传奇绝密禁区 |
| `unlockRank` | `number` | 是 | 进入该赛区所需的最低玩家头衔等级（`1`~`4`，其中 Tier 1 必须为 `1`） |
| `minCashRecommended` | `number` | 是 | 推荐入场资金线（用于 UI 风险提示，不作死锁拦截） |
| `debrisTheme` | `string` | 是 | 关联的开箱障碍物主题键名（如 `"tech"`, `"royal"`, `"oriental"`, `"marine"`） |
| `mysteryPoolId` | `string` | 是 | 关联的封存小盲盒池 ID（使开出的二手物件符合赛区背景） |
| `setBonusDividend` | `number` | 是 | 集齐本赛区全部真品重宝入馆后，每场额外提供的套装门票分红（默认 `120`~`300`） |
| `relicKeys` | `string[]` | 是 | 本赛区包含的盲仓/重宝 ID 数组（标准为 **3 间/赛区**，以适配 3 列式选仓卡片布局与套装收集） |
| `title` | `I18nText` | 是 | 赛区标题，含 `en` / `es` / `zh` 三语，严禁出现开发术语 |
| `desc` | `I18nText` | 是 | 赛区背景描述，含 `en` / `es` / `zh` 三语 |

### 3.2 盲仓与压轴重宝表（`client/data/relics.json`）

每条记录对应一间可竞拍的盲仓及其压轴重宝（即原 `REPOSITORIES[unitKey]`）：

```json
{
  "unitKey": "sunken_astrolabe",
  "districtId": "sunken_galleon",
  "category": "marine",
  "texture": "assets/resources/items/generated/sunken_astrolabe_1622.jpg",
  "startBid": 680,
  "baseVal": 2400,
  "salvageVal": 190,
  "dividendPerRound": 110,
  "workshopProfile": {
    "mudTint": "#1e3a2f",
    "rustTint": "#7c2d12",
    "stampPosition": { "x": 0.68, "y": 0.72 }
  },
  "unitTitle": {
    "en": "Salvaged Shipwreck Hold (#402)",
    "es": "Bodega de Naufragio Rescatada (#402)",
    "zh": "深海打捞沉船底舱 (#402)"
  },
  "name": {
    "en": "1622 Spanish Galleon Brass Astrolabe",
    "es": "Astrolabio de Galeón Español de 1622",
    "zh": "1622 西班牙大帆船航海星盘"
  },
  "clue": {
    "en": "Barnacle-encrusted oak chest smelling of sea salt",
    "es": "Cofre de roble cubierto de percebes con olor a sal marina",
    "zh": "覆满藤壶的橡木箱，透出浓烈海盐气息"
  },
  "tag": {
    "en": "Key West Marine Salvage Authority Seal",
    "es": "Sello de Rescate Marítimo de Cayo Hueso",
    "zh": "基韦斯特海事打捞局铅封"
  },
  "stampText": {
    "en": "👑 Seville Royal House of Trade Mark (+55%)",
    "es": "👑 Sello Real de Contratación de Sevilla (+55%)",
    "zh": "👑 塞维利亚皇家贸易署官印 (+55%)"
  },
  "mysterySafe": {
    "name": {
      "en": "Captain's Ironbound Strongbox",
      "es": "Arca Blindada del Capitán",
      "zh": "船长室包铁秘银箱"
    },
    "desc": {
      "en": "Heavy naval lockbox corroded by seawater.",
      "es": "Caja fuerte naval corroída por el agua salada.",
      "zh": "被海水侵蚀的厚重船长私库锁箱。"
    },
    "blindFlipVal": 260,
    "loot": {
      "name": {
        "en": " Pouch of Spanish Silver Doubloons",
        "es": "Bolsa de Doblones de Plata Españoles",
        "zh": "一袋西班牙双柱银币"
      },
      "baseVal": 620,
      "desc": {
        "en": "Genuine 17th-century cob coins in readable condition!",
        "es": "¡Monedas macuquinas auténticas del siglo XVII!",
        "zh": "保存完好的17世纪手工打制银币！"
      }
    }
  }
}
```

### 3.3 小盲盒池配置表（`client/data/mystery_pools.json`）

- 按 `mysteryPoolId` 分组（如 `"pool_vintage_tech"`、`"pool_imperial_east"`、`"pool_fine_art"`、`"pool_marine_space"`）。
- 每个分组下必须包含三个子数组：
  1. `authentic`（真品小物件，不少于 6 种，含 `name: {en, es, zh}` 与基准价值系数）。
  2. `counterfeit`（高仿小物件，不少于 4 种，残值固定在 `$10`~`$25`）。
  3. `empty`（空箱描述，不少于 3 种，价值 `$0`）。

---

## 四、 经济数值平衡规范（Economy & Balance Invariants）

为防止后续新增仓库破坏游戏的盈亏博弈节奏，所有新增盲仓的数值必须严格遵守以下数学约束（由校验脚本自动检查）：

### 4.1 核心比例公式

设某盲仓的起拍底价为 $B_{\text{start}}$（即 `startBid`），压轴重宝基础估值为 $V_{\text{base}}$（即 `baseVal`）：

$$
\begin{aligned}
\text{废品清运保底 } (V_{\text{salvage}}) &= \text{round}\big(B_{\text{start}} \times [0.22,\; 0.32]\big) \\
\text{盲盒原封转卖价 } (V_{\text{blind}}) &= \text{round}\big(B_{\text{start}} \times [0.35,\; 0.45]\big) \\
\text{保险箱完美开锁大奖 } (V_{\text{safe}}) &= \text{round}\big(B_{\text{start}} \times [0.75,\; 1.15]\big) \\
\text{压轴重宝基础估值 } (V_{\text{base}}) &= \text{round}\big(B_{\text{start}} \times [2.80,\; 3.80]\big)
\end{aligned}
$$

### 4.2 强制盈亏红线（必须通过自动化测试验证）

1. **首轮可负担性不变量（Turn-1 Affordability）**：
   - Tier 1（新手赛区）的起拍底价 $B_{\text{start}}$ 必须满足 $B_{\text{start}} \le \$650$，确保玩家在初始资金 `$1,250` 或应急救济金后永远买得起。
2. **真品 S 级必赚红线（Authentic Grade-S Profit Guarantee）**：
   - 当玩家以正常竞拍价（$\le 1.35 \times B_{\text{start}}$）拍下真品仓，且打磨达到 S 级（发现金印 $+55\%$）时，总净利必须满足：
     $$\text{NetProfit}_{\text{S}} \ge +0.85 \times B_{\text{start}}$$
3. **赝品与高溢价 D 级必亏红线（Counterfeit & Overbid Loss Guarantee）**：
   - 当仓库为 `counterfeit`（高仿赝品，估值折算为 $8\%$ 残值）或玩家以 $\ge 1.75 \times B_{\text{start}}$ 高溢价拍下却只打磨出 D 级（未清污、无金印）时，总结算必须产生**真实亏损**（$\text{NetProfit} < 0$），维持盲仓博弈的刺激感。

---

## 五、 美术与多语言文案规范（Art & Localization Standards）

### 5.1 美术资产规格

| 资产类别 | 尺寸与比例 | 格式与体积预算 | 视觉规范要求 |
| :--- | :--- | :--- | :--- |
| **压轴重宝贴图** | `512×512 px` (1:1) | `.webp` / `.jpg` ($\le 85\text{ KB}$) | 居中构图，四周留白 $10\%\sim15\%$，暗色工作室背景（`#090d16`~`#1e293b`），高光质感强烈，确保在工坊 500×500 画布内缩放不变形 |
| **保险箱贴图** | `400×300 px` (4:3) | `.webp` / `.jpg` ($\le 60\text{ KB}$) | 突出锁具结构与沧桑金属/木纹质感 |
| **竞拍暗室剪影** | 复用重宝贴图 + CSS 滤镜 | 无需额外资产 | 保持主体外轮廓清晰，便于手电筒光斑扫过时呈现局部细节 |

### 5.2 多语言文案红线（Localization Guardrails）

- **三语同步必填**：所有文本字段必须同时具备 `en`（英语）、`es`（西班牙语）、`zh`（简体中文）。
- **严禁开发腔调（Zero PRD Jargon）**：
  - 玩家可见文案中**严禁出现**：`双选主界面`、`逻辑规则`、`NPC`、`QTE`、`UI`、`弹窗`、`状态机`、`测试`、`Demo` 等内部开发词汇。
  - 替代用词示例：用 `竞拍对手 / 寻宝同行` 替代 `NPC`，用 `看准绿区精准撬锁` 替代 `QTE 小游戏`。

---

## 六、 UI 与系统适配规范（当仓库 > 7 个、物品 > 20 件时）

### 6.1 动态上限替代硬编码 `20`

接手开发时，需将代码中所有硬编码的 `20` 统一替换为 `Object.keys(REPOSITORIES).length`（或封装为辅助函数 `getTotalRelicCount()`）：

- **涉及改造点**：
  1. 顶部导航栏图鉴计数：`#txt-vault-count`（如 `0/20` $\rightarrow$ `0/${getTotalRelicCount()}`）。
  2. 大厅与博物馆徽章：`sanctuary.in_hall`、`hub.card2_pill_relics`、`vault.title`。
  3. 洲际套装计数：`WAREHOUSE_WAVES.length` 动态计算（如 `0/7` $\rightarrow$ `0/${WAREHOUSE_WAVES.length}`）。

### 6.2 博物馆「分馆展翼（Museum Wings）」分页机制

当重宝数量超过 24 件时，[`#screen-museum`](../client/restoration_demo.html#L6695-L6726) 的展柜网格不应无限向下滚动，而应启用已预留样式的 `.sanctuary-wing-chip` 分馆标签栏：
- **按赛区或按大类分馆**：顶部提供「全部在展」「工业与复古」「东方文博」「欧洲艺术」「秘境与太空」等分馆切换 Chip。
- **每页展示上限**：单屏网格保持 6~9 个展台（3 列 × 2~3 行），保障在 `907×510`（CrazyGames 默认嵌入式尺寸）和 `844×390`（移动端横屏）下零横向溢出、零文字裁切。

### 6.3 仓库大厅赛区选择器

当赛区从 7 个增加到 15+ 个时，仅靠右上角【切换寻宝分区】单向循环点击会过于繁琐：
- 保留右上角【切换寻宝分区】一键轮换的同时，点击赛区标题栏可展开**「全球赛区快速跳转面板」**，显示各赛区的解锁状态、已收集进度（如 `2/3`）及套装加成状态。

### 6.4 存档向下兼容规范（Save Compatibility）

- 存档键名保持 `storage-hunter.progress.v1` 不变。
- `unlockedRelics`、`relicRecords`、`scannedLockers`、`lockerOutcomes` 均采用以 `unitKey` 为键的哈希对象存储。
- **兼容准则**：
  - **禁止修改或删除已有 20 件重宝的 `unitKey`**，否则老玩家存档中的已收集藏品会丢失。
  - 新增仓库/重宝只需使用全新的 `unitKey`；老存档加载时，未见过的 `unitKey` 默认视为未解锁，100% 自动兼容。

---

## 七、 构建管线与分包加载规范（Build & Lazy-Loading）

针对 CrazyGames 平台的包体与首屏启动速度要求，[`client/tools/build_crazygames.py`](../client/tools/build_crazygames.py) 按以下两阶段演进：

1. **规模 $\le 35$ 件重宝（单文件模式）**：
   - 构建脚本在打包时自动将 `assets/resources/items/generated/*.jpg` 压缩转换为 WebP（`quality=80`）后再进行 Base64 内联，可将单文件体积控制在 `8 MB` 以内。
2. **规模 $> 35$ 件重宝（混合按需加载模式）**：
   - **首屏内联白名单（Tier-0 Inline）**：UI 图标、4 位竞拍角色头像、保险箱通用图、以及第 1 赛区（新手引导赛区）的 3 件重宝贴图继续 Base64 内联进 `index.html`，确保首屏 **0 网络请求、1 秒秒开**。
   - **其余赛区外置（On-Demand Bundles）**：第 2 赛区及后续赛区的重宝贴图输出至 `crazygames_build/assets/items/<unitKey>.webp`，一并打入发布 ZIP 包；当玩家切换至某赛区时，前端通过 `preloadDistrictAssets(waveIdx)` 异步预加载对应 3 张贴图。

---

## 八、 接手开发人员的标准作业SOP（新增 1 个赛区 + 3 件重宝只需 5 步）

后续开发人员每次迭代新内容时，严格按以下 5 步执行：

1. **准备贴图**：将 3 张 `512×512` 的新重宝贴图放入 `client/assets/resources/items/generated/`。
2. **登记数据**：在 `districts.json` 追加 1 个赛区对象（含 3 个新 `unitKey`），并在 `relics.json` 追加对应的 3 条重宝与盲仓配置（配齐 `en`/`es`/`zh` 三语文案与门缝线索）。
3. **运行静态校验**：执行校验脚本，检查多语言完整性、敏感开发词过滤及数值盈亏公式。
4. **执行构建打包**：运行 `python3 client/tools/build_crazygames.py` 生成发布目录与 ZIP 包。
5. **运行自动化回归测试**：运行 `python3 client/tests/test_crazygames.py`，确保全部 14+ 项测试用例（含全部 12 种分辨率无溢出测试、新手引导测试、真假盈亏测试）100% 通过后再提交代码。
