# 全量生成素材清单

**状态：140/140 张母图已交付并完成第四轮复查；139 项已接入游戏，封面单独用于提审媒体。**

已替换原 HTML 引用的全部 39 张图片，并接入工具、道具、游客、表面图层及特效。原始母图保存在 `output/imagegen/storage-hunter/`；运行时衍生文件为 `client/assets/resources/items/generated/art_v3_*`。

完整任务共 140 项；`prompts.jsonl` 每行是一项独立任务，包含提示词、参考图角色、依赖和输出规格。它是与供应商无关的任务清单，不能直接视为已执行的 API 批处理。

| 类型 | 任务数 |
| :--- | ---: |
| relic cutout | 24 |
| registered surface layer | 48 |
| environment artwork | 9 |
| character portrait | 6 |
| interactive prop cutout | 14 |
| tool cutout | 9 |
| effect atlas | 16 |
| surface decal atlas | 2 |
| lighting/shadow atlas | 3 |
| museum visitor atlas | 4 |
| scene layer | 3 |
| small illustrated UI icon atlas | 1 |
| loading emblem | 1 |

## 原图片替换映射（接入前引用次数）

| 当前文件 | 引用次数 | 替换任务 |
| :--- | ---: | :--- |
| `storage_locker_interior_scene.jpg` | 7 | `scene.locker` |
| `workbench_wood_refined.jpg` | 1 | `scene.workbench` |
| `appraisal_counter_bg.jpg` | 1 | `scene.counter` |
| `salvage_scrap_crate.jpg` | 4 | `prop.salvage` |
| `ui_gavel_emblem.png` | 1 | `ui.emblem` |
| `char_auctioneer_dan.jpg` | 4 | `character.auctioneer_dan` |
| `retro_boombox_1984.webp` | 5 | `relic.mechanic.clean` |
| `antique_pocket_watch_1888.webp` | 3 | `relic.mansion.clean` |
| `crusader_helmet.webp` | 1 | `relic.collector.clean` |
| `char_player_dennis.jpg` | 2 | `character.player_dennis` |
| `char_rival_dave.jpg` | 4 | `character.rival_dave` |
| `char_rival_mary.jpg` | 5 | `character.rival_mary` |
| `char_rival_darrell.jpg` | 3 | `character.rival_darrell` |
| `antique_heavy_safe.jpg` | 14 | `prop.heavy_safe` |
| `char_vip_collector.jpg` | 2 | `character.vip_collector` |
| `retro_boombox_1984_refined.webp` | 1 | `relic.mechanic.clean` |
| `antique_mystery_chest.jpg` | 14 | `prop.mystery_chest` |
| `crusader_helmet_refined.webp` | 1 | `relic.collector.clean` |
| `victrola_gramophone.webp` | 1 | `relic.gramophone.clean` |
| `leica_m3_camera.webp` | 1 | `relic.leica.clean` |
| `mark_v_diving_helmet.webp` | 1 | `relic.diving.clean` |
| `faberge_imperial_egg.webp` | 1 | `relic.faberge.clean` |
| `arcade_motherboard_1978.webp` | 1 | `relic.arcade.clean` |
| `spanish_gilded_sextant_1720.webp` | 1 | `relic.sextant.clean` |
| `napoleon_cavalry_sabre_1805.webp` | 1 | `relic.sabre.clean` |
| `apollo_chronograph_1969.webp` | 1 | `relic.apollo.clean` |
| `ming_blue_dragon_meiping_1415.webp` | 1 | `relic.ming_vase.clean` |
| `yuanmingyuan_jade_seal_1790.webp` | 1 | `relic.jade_seal.clean` |
| `shang_bronze_taotie_ding_1100bc.webp` | 1 | `relic.bronze_ding.clean` |
| `dutch_golden_age_portrait_1655.webp` | 1 | `relic.rembrandt.clean` |
| `impressionist_water_lilies_1899.webp` | 1 | `relic.water_lilies.clean` |
| `benin_ivory_leopard_mask_1550_refined.webp` | 1 | `relic.benin_mask.clean` |
| `aztec_turquoise_serpent_mask_1480_refined.webp` | 1 | `relic.aztec_mask.clean` |
| `polynesian_tiki_navigators_staff_1770_refined.webp` | 1 | `relic.tiki_totem.clean` |
| `pharaoh_gold_scarab_pectoral_1330bc_refined.webp` | 1 | `relic.scarab_amulet.clean` |
| `genesis_cold_storage_vault.webp` | 1 | `relic.genesis_vault.clean` |
| `intel_4004_wafer_1971.webp` | 1 | `relic.intel_4004.clean` |
| `apple_1_prototype_1976.webp` | 1 | `relic.apple_1.clean` |
| `euv_3nm_ai_wafer.webp` | 1 | `relic.euv_wafer.clean` |

## 代码绘图替换入口

| 当前入口 | 目标素材 |
| :--- | :--- |
| `drawSurfaceDeposits` / `drawMudLayer` / `drawRustLayer` | 24 对已对齐的泥垢、腐蚀图层 |
| `TOOL_SVG_ICONS` / `drawToolCursor` / `PROCESS_TOOLS_HTML` | 9 件工具实物图 |
| `CUSTOM_PROP_SVGS` / `.debris-icon` / 手电道具 | 14 件仓库道具图 |
| `ensureWorkshopFXLoop` / `drawPersistentPolishGloss` / 扫光 | 泡沫、雾滴、锈屑、抛光等生成序列帧 |
| `spawnMoneyFX` / `spawnDebrisFX` | 金币旋转、扬尘及碎片图集 |
| `drawStampSeal` / UV 补胶缝 | 材质刻痕贴花、UV 荧光缝图集 |
| `renderRestorationProcess` | 金缮、螺丝状态、气吹与通电图集 |
| `renderMuseumGallery` / `animateMuseumVisitors` | 4 套游客动作、玻璃与展柜分层、相机闪光 |
| `.unit-card` / 卷帘绘制 | 实拍质感卷帘与空白门牌图层 |
| `UI_ICONS` / `GOLD_COIN_SVG` / 加载图标 | 生成图标图集、金币序列、拍卖锤图 |

## 实测构建与复现

- 游戏内 139 项图片共 11,729,951 字节；封面不入游戏包。24 件藏品每件包含 clean / mud / corrosion 三层，完整归一化画框保持一致。
- 最终单文件 HTML 为 17,293,027 字节（16.49 MiB），小于 18,874,368 字节硬上限，剩余 1,581,341 字节。原 15 MiB 工作预算未达成；以已通过校验的实际包体和硬上限为准。
- `pack_generated_art.py` 保留母图，输出 WebP/JPEG 与逐项源/成品哈希；`build_crazygames.py` 用共享表只内联每张图片一次，完整保留图集网格尺寸。
- 接入记录与当前验收：[`integration-review/REVIEW.md`](integration-review/REVIEW.md)、[`integration-validation.json`](integration-validation.json)。历史外包复查结论保留在各轮目录。

```sh
python3 client/tools/pack_generated_art.py
python3 client/tools/check_js.py
python3 client/tools/build_crazygames.py
python3 client/tools/create_covers.py
python3 client/tools/record_previews.py
python3 client/tests/test_crazygames.py
```

## 生成与接入顺序

1. 先出工作台、收音机、泡沫、抛光 4 项，检查统一光线、质感和手机可读性；质量达标后沿用该风格。
2. 生成全部 24 件干净藏品；每件确认后，以其原始输出作为泥垢/腐蚀编辑目标，禁止另起构图。
3. 生成场景、人物、仓库道具、工具；生成并逐格复查特效与游客动作。
4. 保存原始输出；仅做裁切、透明通道修整、配准、压缩与图集整理。不得再用程序噪声、圆点或临时矢量图补画缺失资产。
5. 接入图片和图集播放。代码负责命中、擦除遮罩、帧切换、位移和真实局部放大；美术内容取自生成素材。
6. 四条红线保持有效；按第六节运行 JS 检查、单文件打包、预览重录与全部浏览器验收，再复查 7 视口。
