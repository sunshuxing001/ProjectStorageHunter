#!/usr/bin/env python3
"""Generate client/v2/data/catalog_v2.json and catalog_data.js.

Expands V2 from 24 to 40 relics across 8 chapters (5 per chapter) and embeds
the combinatorial 3-hour system tables: provenanceAffixes, hiddenCaches,
auctionMutators, and commissionTemplates.
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC_CATALOG = ROOT / "data" / "content_catalog.json"
OUT_CATALOG = ROOT / "v2" / "data" / "catalog_v2.json"

MATERIAL_FAMILY = {
    "gramophone": "mechanical",
    "leica": "mechanical",
    "diving": "mechanical",
    "sextant": "mechanical",
    "mansion": "mechanical",
    "collector": "mechanical",
    "sabre": "mechanical",
    "apollo": "mechanical",
    "ming_vase": "ceramic_jade",
    "jade_seal": "ceramic_jade",
    "bronze_ding": "ceramic_jade",
    "faberge": "ceramic_jade",
    "aztec_mask": "ceramic_jade",
    "scarab_amulet": "ceramic_jade",
    "euv_wafer": "ceramic_jade",
    "rembrandt": "canvas_wood",
    "water_lilies": "canvas_wood",
    "benin_mask": "canvas_wood",
    "tiki_totem": "canvas_wood",
    "mechanic": "electronics",
    "arcade": "electronics",
    "genesis_vault": "electronics",
    "intel_4004": "electronics",
    "apple_1": "electronics",
    # 16 Batch-B 3-hour pack relics
    "pinball_glass": "mechanical",
    "folk_guitar": "canvas_wood",
    "ship_chronometer": "mechanical",
    "whaler_scrimshaw": "ceramic_jade",
    "royal_chess_clock": "mechanical",
    "cipher_rotor": "electronics",
    "celadon_incense": "ceramic_jade",
    "lacquer_screen": "canvas_wood",
    "cremona_violin": "canvas_wood",
    "artdeco_tiara": "ceramic_jade",
    "inca_sun_disk": "mechanical",
    "persian_astrolabe": "mechanical",
    "alchemist_codex": "canvas_wood",
    "lunar_seismometer": "electronics",
    "magnetic_core_plane": "electronics",
    "quantum_cryo_stage": "mechanical",
    # 20 Hook & Chapters 8-9 Relics
    "buried_proto_cart": "electronics",
    "sunken_watch_0220": "mechanical",
    "trick_padlock_puzzle": "mechanical",
    "nine_dragon_cup": "ceramic_jade",
    "lumiere_cinema_cam": "mechanical",
    "amber_dino_tail": "ceramic_jade",
    "antikythera_orrery": "mechanical",
    "cyber_glove_proto": "electronics",
    "illusionist_chest": "canvas_wood",
    "submini_brass_camera": "mechanical",
    "automaton_bird": "mechanical",
    "emerald_mariner_compass": "ceramic_jade",
    "rosewood_puzzle_sphere": "canvas_wood",
    "jeweled_kaleidoscope": "canvas_wood",
    "meteorite_star_medallion": "mechanical",
    "lunar_dust_canister": "mechanical",
    "mirror_codex_leaf": "canvas_wood",
    "peacock_clock_egg": "ceramic_jade",
    "mars_stereo_cam": "electronics",
    "platonic_orrery": "mechanical",
}

ECONOMY_CURVE = {
    # Ch 0: Suburban ($220-$410 -> $520-$1,120)
    "mechanic": (0, 220, 520, 45),
    "pinball_glass": (0, 250, 610, 75),
    "arcade": (0, 290, 720, 60),
    "folk_guitar": (0, 330, 860, 95),
    "gramophone": (0, 360, 950, 75),
    "buried_proto_cart": (0, 410, 1120, 120),
    # Ch 1: Seaport ($600-$1,080 -> $1,500-$2,850)
    "leica": (1, 600, 1500, 120),
    "ship_chronometer": (1, 680, 1720, 210),
    "diving": (1, 760, 1920, 150),
    "whaler_scrimshaw": (1, 860, 2180, 260),
    "sextant": (1, 950, 2400, 190),
    "sunken_watch_0220": (1, 1080, 2850, 310),
    # Ch 2: Armory / Heritage Estate ($1,600-$2,750 -> $4,200-$7,400)
    "mansion": (2, 1600, 4200, 320),
    "royal_chess_clock": (2, 1780, 4700, 540),
    "collector": (2, 1980, 5250, 400),
    "cipher_rotor": (2, 2200, 5900, 660),
    "sabre": (2, 2400, 6500, 480),
    "trick_padlock_puzzle": (2, 2750, 7400, 820),
    # Ch 3: Silk-Road Merchant Vault ($4,000-$6,400 -> $10,500-$18,200)
    "ming_vase": (3, 4000, 10500, 820),
    "celadon_incense": (3, 4450, 11800, 1350),
    "jade_seal": (3, 4900, 13200, 980),
    "lacquer_screen": (3, 5400, 14600, 1620),
    "bronze_ding": (3, 5800, 16000, 1180),
    "nine_dragon_cup": (3, 6400, 18200, 1920),
    # Ch 4: Freeport ($9,500-$15,200 -> $26,000-$42,500)
    "rembrandt": (4, 9500, 26000, 1950),
    "cremona_violin": (4, 10600, 29000, 3200),
    "water_lilies": (4, 11800, 32000, 2400),
    "artdeco_tiara": (4, 12900, 35000, 3900),
    "faberge": (4, 14000, 38000, 2850),
    "lumiere_cinema_cam": (4, 15200, 42500, 4500),
    # Ch 5: Explorer Guild ($18,000-$26,500 -> $48,000-$74,000)
    "benin_mask": (5, 18000, 48000, 3600),
    "inca_sun_disk": (5, 19500, 52500, 5850),
    "aztec_mask": (5, 21000, 57000, 4200),
    "persian_astrolabe": (5, 22500, 61500, 6750),
    "tiki_totem": (5, 24000, 66000, 4800),
    "amber_dino_tail": (5, 26500, 74000, 7900),
    # Ch 6: Supreme Archive ($30,000-$40,500 -> $82,000-$118,000)
    "scarab_amulet": (6, 30000, 82000, 6000),
    "alchemist_codex": (6, 32000, 89000, 9600),
    "apollo": (6, 34000, 96000, 6800),
    "lunar_seismometer": (6, 36000, 103000, 10800),
    "genesis_vault": (6, 38000, 110000, 7600),
    "antikythera_orrery": (6, 40500, 118000, 12000),
    # Ch 7: Silicon Archive ($42,000-$57,500 -> $120,000-$182,000)
    "intel_4004": (7, 42000, 120000, 8400),
    "magnetic_core_plane": (7, 45000, 132000, 13500),
    "apple_1": (7, 48000, 146000, 9600),
    "quantum_cryo_stage": (7, 52000, 162000, 15600),
    "euv_wafer": (7, 55000, 175000, 11000),
    "cyber_glove_proto": (7, 57500, 182000, 17200),
    # Ch 8: Grand Automaton & Curio Vault ($64,000-$88,000 -> $195,000-$280,000)
    "illusionist_chest": (8, 64000, 195000, 19200),
    "submini_brass_camera": (8, 68000, 210000, 20400),
    "automaton_bird": (8, 73000, 228000, 21900),
    "emerald_mariner_compass": (8, 78000, 245000, 23400),
    "rosewood_puzzle_sphere": (8, 83000, 262000, 24900),
    "jeweled_kaleidoscope": (8, 88000, 280000, 26400),
    # Ch 9: Celestial & Mythic Reliquary ($96,000-$145,000 -> $310,000-$500,000)
    "meteorite_star_medallion": (9, 96000, 310000, 28800),
    "lunar_dust_canister": (9, 106000, 345000, 31800),
    "mirror_codex_leaf": (9, 116000, 380000, 34800),
    "peacock_clock_egg": (9, 126000, 420000, 37800),
    "mars_stereo_cam": (9, 135000, 455000, 40500),
    "platonic_orrery": (9, 145000, 500000, 43500),
}

DISTRICT_EXTRA_RELICS = {
    "suburban": ["pinball_glass", "folk_guitar", "buried_proto_cart"],
    "seaport": ["ship_chronometer", "whaler_scrimshaw", "sunken_watch_0220"],
    "beverly_vault": ["royal_chess_clock", "cipher_rotor", "trick_padlock_puzzle"],
    "legation_1900": ["celadon_incense", "lacquer_screen", "nine_dragon_cup"],
    "louvre_freeport": ["cremona_violin", "artdeco_tiara", "lumiere_cinema_cam"],
    "explorer_guild": ["inca_sun_disk", "persian_astrolabe", "amber_dino_tail"],
    "supreme_archive": ["alchemist_codex", "lunar_seismometer", "antikythera_orrery"],
    "silicon_archive": ["magnetic_core_plane", "quantum_cryo_stage", "cyber_glove_proto"],
}

EXTRA_DISTRICTS = [
    {
        "id": "oddities_bunker",
        "chapterIndex": 8,
        "accent": "#f97316",
        "bg": "radial-gradient(circle at 50% 20%, #431407 0%, #140702 100%)",
        "badge": {
            "en": "GRAND AUTOMATON & CURIO VAULT",
            "es": "BÓVEDA DE AUTÓMATAS Y CURIOSIDADES",
            "zh": "奇珍巧器与机关秘藏库"
        },
        "desc": {
            "en": "Private clockwork vaults packed with stage illusionist chests, matchbox cameras, singing-bird boxes & brass kaleidoscopes.",
            "es": "Bóvedas de coleccionistas con cofres mágicos, cámaras miniatura, autómatas y caleidoscopios.",
            "zh": "机关师与老藏家的私人库房，存有舞台魔术箱、火柴盒相机、机械鸣鸟盒与黄铜万花筒。"
        },
        "wingMeta": {
            "ico": "ODD",
            "en": "Curios & Automatons",
            "es": "Autómatas y Joyas",
            "zh": "奇珍机关厅"
        },
        "relicKeys": [
            "illusionist_chest",
            "submini_brass_camera",
            "automaton_bird",
            "emerald_mariner_compass",
            "rosewood_puzzle_sphere",
            "jeweled_kaleidoscope"
        ],
        "unlockRule": {"rank": 9, "gallery": 32},
    },
    {
        "id": "celestial_reliquary",
        "chapterIndex": 9,
        "accent": "#eab308",
        "bg": "radial-gradient(circle at 50% 20%, #422006 0%, #090602 100%)",
        "badge": {
            "en": "CELESTIAL & MYTHIC RELIQUARY",
            "es": "RELICARIO CELESTIAL Y MÍTICO",
            "zh": "天外陨星与古今奇珍库"
        },
        "desc": {
            "en": "Top-tier vaults holding meteoric medallions, lunar dust canisters, Renaissance flight folios & imperial sky spheres.",
            "es": "Bóvedas supremas con medallones meteóricos, polvo lunar, códices espejo y esferas reales.",
            "zh": "高阶藏家的终极金库，藏有陨铁星盘、月壤样本罐、文艺复兴飞翼手稿与黄金天体仪。"
        },
        "wingMeta": {
            "ico": "MYTH",
            "en": "Celestial Apex",
            "es": "Ápice Celestial",
            "zh": "天穹传奇厅"
        },
        "relicKeys": [
            "meteorite_star_medallion",
            "lunar_dust_canister",
            "mirror_codex_leaf",
            "peacock_clock_egg",
            "mars_stereo_cam",
            "platonic_orrery"
        ],
        "unlockRule": {"rank": 10, "gallery": 40},
    },
]

CHAPTER_UNLOCK_RULES = [
    {"rank": 1, "gallery": 0},
    {"rank": 2, "gallery": 2},
    {"rank": 3, "gallery": 5},
    {"rank": 4, "gallery": 9},
    {"rank": 5, "gallery": 13},
    {"rank": 6, "gallery": 18},
    {"rank": 7, "gallery": 23},
    {"rank": 8, "gallery": 28},
]

MATERIAL_FAMILY_META = {
    "mechanical": {
        "surgeryLabel": {
            "en": "Penetrating Oil & Latch Test",
            "es": "Aceite Penetrante y Prueba Mecánica",
            "zh": "精密点油与机构测试",
        },
        "patinaLabel": {
            "en": "Oxidation & Rust",
            "es": "Óxido y Pátina",
            "zh": "锈蚀与包浆",
        },
        "deepTool": {
            "en": "Brass Brush",
            "es": "Cepillo de Latón",
            "zh": "黄铜刷",
        },
    },
    "ceramic_jade": {
        "surgeryLabel": {
            "en": "Kintsugi Seam Join",
            "es": "Reparación Kintsugi",
            "zh": "金缮裂纹描合",
        },
        "patinaLabel": {
            "en": "Calcified Crust",
            "es": "Costra Mineral",
            "zh": "钙化水垢层",
        },
        "deepTool": {
            "en": "Micro Scalpel",
            "es": "Bisturí Fino",
            "zh": "精细刮刀",
        },
    },
    "canvas_wood": {
        "surgeryLabel": {
            "en": "Solvent Varnish Strip",
            "es": "Retirada de Barniz",
            "zh": "溶剂除黄清漆",
        },
        "patinaLabel": {
            "en": "Aged Yellow Varnish",
            "es": "Barniz Envejecido",
            "zh": "泛黄老清漆",
        },
        "deepTool": {
            "en": "Archival Swab",
            "es": "Hisopo de Archivo",
            "zh": "脱脂棉签",
        },
    },
    "electronics": {
        "surgeryLabel": {
            "en": "Point Solder & Power-On",
            "es": "Soldadura y Encendido",
            "zh": "补焊触点与通电",
        },
        "patinaLabel": {
            "en": "Flux & Carbon Film",
            "es": "Residuo y Carbón",
            "zh": "助焊剂与碳膜",
        },
        "deepTool": {
            "en": "Contact Brush",
            "es": "Cepillo Técnico",
            "zh": "防静电毛刷",
        },
    },
}

DEFAULT_HOTSPOTS = [
    {"x": 0.28, "y": 0.62, "kind": "tarp"},
    {"x": 0.54, "y": 0.48, "kind": "crate"},
    {"x": 0.77, "y": 0.67, "kind": "tag"},
]


def _extra_relic(
    key: str,
    category: str,
    title: tuple[str, str, str],
    origin: tuple[str, str, str],
    lore: tuple[str, str, str],
    fake_title: tuple[str, str, str],
    fake_desc: tuple[str, str, str],
    fake_flaw: tuple[str, str, str],
    stamp_name: tuple[str, str, str],
    clue_door: tuple[str, str, str],
    clue_tag: tuple[str, str, str],
    salvage_name: tuple[str, str, str],
    sec1: tuple[str, str, str],
    sec2: tuple[str, str, str],
    stamp_pos: tuple[int, int, int, int],
    flaw_pos: tuple[int, int, int, int],
) -> dict:
    return {
        "category": category,
        "texture": f"assets/v2/relic_{key}_clean.webp",
        "titles": {"en": title[0], "es": title[1], "zh": title[2]},
        "origins": {"en": origin[0], "es": origin[1], "zh": origin[2]},
        "lores": {"en": lore[0], "es": lore[1], "zh": lore[2]},
        "fakeTitle": {"en": fake_title[0], "es": fake_title[1], "zh": fake_title[2]},
        "fakeDesc": {"en": fake_desc[0], "es": fake_desc[1], "zh": fake_desc[2]},
        "fakeFlaw": {"en": fake_flaw[0], "es": fake_flaw[1], "zh": fake_flaw[2]},
        "stampName": {"en": stamp_name[0], "es": stamp_name[1], "zh": stamp_name[2]},
        "clueDoors": {"en": clue_door[0], "es": clue_door[1], "zh": clue_door[2]},
        "clueTags": {"en": clue_tag[0], "es": clue_tag[1], "zh": clue_tag[2]},
        "stampPos": {"x": stamp_pos[0], "y": stamp_pos[1], "w": stamp_pos[2], "h": stamp_pos[3]},
        "flawPos": {"x": flaw_pos[0], "y": flaw_pos[1], "w": flaw_pos[2], "h": flaw_pos[3]},
        "startBid": ECONOMY_CURVE[key][1],
        "salvageJunk": {
            "name": {"en": salvage_name[0], "es": salvage_name[1], "zh": salvage_name[2]},
            "desc": {
                "en": "Sorted spare hardware sent straight to salvage.",
                "es": "Material auxiliar liquidado al instante.",
                "zh": "整理拆解出的零散杂件，可直接当场变现。",
            },
            "val": max(45, round(ECONOMY_CURVE[key][1] * 0.24 / 5) * 5),
            "icon": "SCRAP",
        },
        "secondaryItems": [
            {
                "id": f"sec_{key}_1",
                "name": {"en": sec1[0], "es": sec1[1], "zh": sec1[2]},
                "val": max(35, round(ECONOMY_CURVE[key][1] * 0.22 / 5) * 5),
                "icon": "FIND",
                "desc": {
                    "en": "Bonus accessory tucked inside the side drawer.",
                    "es": "Accesorio extra hallado en el compartimento lateral.",
                    "zh": "藏在木箱暗格旁的配套小件，顺手即可翻倍变现。",
                },
            },
            {
                "id": f"sec_{key}_2",
                "name": {"en": sec2[0], "es": sec2[1], "zh": sec2[2]},
                "val": max(40, round(ECONOMY_CURVE[key][1] * 0.28 / 5) * 5),
                "icon": "CASE",
                "desc": {
                    "en": "Original manual & brass hardware pouch intact.",
                    "es": "Manual original y herrajes intactos.",
                    "zh": "原装说明书与黄铜零配件包，品相极好。",
                },
            },
        ],
    }


NEW_RAW_RELICS = {
    "pinball_glass": _extra_relic(
        "pinball_glass", "tech",
        ("1977 Cosmic Backglass Marquee", "Cristal Retro de Pinball (1977)", "1977 星空弹珠机彩绘玻璃"),
        ("Era: 1977 · Origin: Chicago, USA", "Año: 1977 · Origen: Chicago", "年代：1977 · 产地：美国芝加哥"),
        ("Reverse-painted mirrored arcade cabinet marquee sealed in solid walnut.", "Vidrio pintado al revés en marco de nogal macizo.", "胡桃木框反面手工丝网印彩绘玻璃，当年游艺厅的核心门面。"),
        ("2010 Acrylic Print Sign", "Cartel Acrílico 2010", "2010 亚克力喷绘复制牌"),
        ("Cheap UV-printed plastic sheet glued inside modern plywood.", "Lámina plástica impresa sobre contrachapado moderno.", "现代亚克力板UV喷绘贴片，毫无镜面铝镀层光泽。"),
        ("Halftone inkjet dots & plastic glare along frame seam", "Puntos de impresión moderna y brillo plástico", "边框下可见现代喷绘网点与轻飘亚克力反光"),
        ("1977 Silkscreen Silvered Mirror Layer", "Capa Plateada Serigrafiada 1977", "1977 原厂镜面银镀层与手工套印叠边"),
        ("Doorway Clue: Cobalt mirror glass framed in dark oak trim", "Pista: Reflejo de espejo cobalto y roble", "门缝线索：木箱边缘漏出深蓝反光玻璃与胡桃木角铁"),
        ("Locker Tag: Amusement Hall Salvage Lot #77", "Etiqueta: Lote Sala Recreativa #77", "遗留标签：77号游艺厅拆机保留牌"),
        ("Loose Relay Coils & Coin Mech", "Bobinas y Monedero Suelto", "老式弹珠机继电器与投币器"),
        ("Spare Steel Pinballs Set", "Juego de Bolas de Acero", "一盒老式抛光钢制弹珠"),
        ("Bronze Flipper Linkage", "Palanca Mecánica de Bronce", "原厂黄铜弹板连杆组件"),
        (260, 290, 90, 50), (140, 150, 100, 60),
    ),
    "folk_guitar": _extra_relic(
        "folk_guitar", "luxury",
        ("1968 Hand-Voiced Dreadnought Guitar", "Guitarra Acústica Artesanal 1968", "1968 手工单板民谣木吉他"),
        ("Era: 1968 · Origin: Nazareth Workshop", "Año: 1968 · Origen: Taller Artesanal", "年代：1968 · 产地：北美手工琴坊"),
        ("Aged Sitka spruce top and solid rosewood ribs with scalloped bracing.", "Tapa de abeto envejecido y aros de palisandro macizo.", "陈化云杉面板配玫瑰木背侧板，琴腔共鸣极佳的黄金年代手工琴。"),
        ("Factory Laminated Stage Prop", "Atrezzo Laminado de Fábrica", "现代合板压制练习琴"),
        ("Painted softwood veneer with warped truss rod.", "Chapa pintada con mástil torcido sin alma.", "表面喷漆的三合板琴箱，毫无实木音梁结构。"),
        ("Polyurethane thick gloss crack & printed rosette sticker", "Barniz grueso moderno y roseta pegada", "音孔圈实为纸质贴画，漆面呈厚重聚氨酯塑料感"),
        ("Mother-of-Pearl Herringbone Rosette & Bone Saddle", "Roseta Nácar Espiga y Cejuela de Hueso", "鱼骨纹手工贝母音孔圈与天然牛骨琴枕"),
        ("Doorway Clue: Velvet-lined curved timber instrument case", "Pista: Estuche curvo forrado en terciopelo", "门缝线索：露出弧形天鹅绒乐器琴盒与黄铜搭扣"),
        ("Locker Tag: Studio Session Case '68", "Etiqueta: Estuche de Grabación '68", "遗留标签：68年录音棚登记乐器箱"),
        ("Vintage Brass Capo & Tuners", "Cejilla y Clavijas de Latón", "黄铜移调夹与老式弦钮盒"),
        ("Silk-Wrapped Brass Strings Pack", "Juego de Cuerdas Vintage", "未拆封老牌丝缠黄铜琴弦组"),
        ("Carved Tortoiseshell Pick Tin", "Caja Metálica de Púas", "铁盒装老式琥珀拨片收藏套"),
        (230, 260, 86, 54), (240, 315, 92, 54),
    ),
    "ship_chronometer": _extra_relic(
        "ship_chronometer", "maritime",
        ("1892 Brass Gimballed Marine Chronometer", "Cronómetro Marino con Cardán (1892)", "1892 远洋铜框万向平衡航海天文钟"),
        ("Era: 1892 · Origin: Greenwich Dockyard", "Año: 1892 · Origen: Astillero Greenwich", "年代：1892 · 产地：格林威治船厂"),
        ("Dual-axis brass gimballed navigation timepiece with fusee chain movement.", "Reloj naval sobre suspensión cardán de doble eje.", "红木方箱镶嵌万向黄铜平衡环，专为远洋经度测算打造的芝麻链机芯天文钟。"),
        ("Modern Quartz Ship Desk Clock", "Reloj de Cuarzo Moderno", "现代石英机芯工艺摆件"),
        ("Battery-driven ticking quartz module in lacquered brass plate.", "Módulo de cuarzo a pilas en carcasa ligera.", "打开后盖可见廉价石英电池盒，毫无芝麻链平衡摆轮。"),
        ("Crisp stepper-tick dial glue & chrome battery door screw", "Pegamento moderno y tapa de pila cromada", "表盘刻度印刷发虚且底座带现代十字螺丝电池盖"),
        ("Blued-Steel Helical Hairspring & Up/Down Reserve Dial", "Espiral Azul Pavonado e Indicador de Reserva", "烤蓝游丝摆轮与上链动力存储副表盘"),
        ("Doorway Clue: Dovetail mahogany cube with brass corner plates", "Pista: Cubo de caoba con esquineras de latón", "门缝线索：燕尾榫红木方箱，四角包有厚实防撞黄铜片"),
        ("Locker Tag: Merchant Captain Estate #92", "Etiqueta: Patrimonio Capitán #92", "遗留标签：老船长遗产查封号 #92"),
        ("Spare Brass Sextant Mirrors", "Espejos de Sextante Sueltos", "备用航海反射镜片与测微器"),
        ("Oak-Handle Winding Key", "Llave de Cuerda en Roble", "原装硬木柄黄铜上链钥匙"),
        ("Dividers & Parallel Ruler Case", "Estuche de Compás Naval", "船用黄铜海图分规组"),
        (228, 220, 96, 62), (245, 292, 92, 54),
    ),
    "whaler_scrimshaw": _extra_relic(
        "whaler_scrimshaw", "maritime",
        ("1848 Engraved Mariner Boxwood Clipper Arc", "Tallado Naval en Boj 1848", "1848 远洋水手微雕黄杨木航海弧牌"),
        ("Era: 1848 · Origin: New Bedford Port", "Año: 1848 · Origen: Puerto New Bedford", "年代：1848 · 产地：新贝德福德老港"),
        ("Finely stippled period tall-ship voyage scene in aged boxwood rubbed with lampblack ink.", "Escena naval punzonada a mano con tinta de hollín sobre boj antiguo.", "老水手用航行闲暇时以针点刻、烟灰填色的古帆船远航图，黄杨木弧牌包浆温润泛黄。"),
        ("Cast Polyester Resin Replica Arc", "Réplica en Resina Poliéster", "当代波丽树脂模具浇铸仿品"),
        ("Hollow synthetic resin cast lacking natural close-grained boxwood hatching.", "Molde hueco de resina sin veta orgánica.", "轻飘无沉手感，在紫光灯下整件呈强荧光反应。"),
        ("Uniform mold parting seam & synthetic pigment pooling", "Línea de molde y pigmento plástico uniforme", "底部合模线笔直生硬，无天然细密黄杨木微纹"),
        ("Fine Organic Grain & Hand-Stippled Lampblack Dots", "Veta Fina Natural y Punzonado Manual", "细密天然木质纹理与手工微距针刺烟墨点画"),
        ("Doorway Clue: Felt-wrapped curved pale boxwood parcel", "Pista: Paquete curvo envuelto en fieltro marino", "门缝线索：帆布绒袋里露出温润米黄弧面刻纹摆件"),
        ("Locker Tag: Port Custom House Hold 1848", "Etiqueta: Retención Aduanera 1848", "遗留标签：老港海关典藏托管杂物包"),
        ("Tarred Hemp Rigging Cord", "Cuerda Náutica Alquitranada", "柏油防腐帆船缆绳与滑轮"),
        ("Pocket Brass Compass & Magnifier", "Brújula Naval de Latón", "袖珍黄铜航海小罗盘"),
        ("Cedar Carved Tobacco Box", "Caja de Tabaco Tallada", "船长木雕防潮纪念小盒"),
        (230, 210, 92, 52), (170, 260, 96, 52),
    ),
    "royal_chess_clock": _extra_relic(
        "royal_chess_clock", "luxury",
        ("1885 Grandmaster Twin-Dial Brass Chess Clock", "Reloj de Ajedrez Gran Maestro 1885", "1885 伦敦双面黄铜象棋钟"),
        ("Era: 1885 · Origin: London Chess Congress", "Año: 1885 · Origen: Congreso de Londres", "年代：1885 · 产地：英国伦敦"),
        ("Burled walnut tournament timer fitted with twin brass seesaw escapements & blued hands.", "Temporizador de torneo en nogal y latón con doble esfera mecánica.", "雀眼胡桃木盒搭配纯手工黄铜跷跷板止动杆，双表盘红宝石微调擒纵机芯走时滴答清脆。"),
        ("Quartz Wooden Tournament Souvenir Clock", "Reloj Cuarzo Decorativo de Ajedrez", "当代石英机芯棋社工艺摆件"),
        ("Molded plywood box driven by two battery quartz ticking modules behind glued dials.", "Caja de contrachapado con módulos de cuarzo a pilas.", "撬开后盖赫然是两节七号电池与廉价石英机芯，跷跷板连动拨片也是粘死的！"),
        ("Pitted painted metal lever & battery compartment hatch", "Palanca falsa y tapa de pilas", "铜杆实为锌合金喷漆浇铸，底座露出现代十字螺丝电池盖"),
        ("Dual Fusee Escapements & Tournament Guild Punches", "Doble Escape Mecánico y Punzón del Gremio", "双路串联手工擒纵微调齿轮与伦敦大师棋联年份钢印"),
        ("Doorway Clue: Baize-lined case corner showing twin brass dials", "Pista: Esquina de estuche con doble esfera de latón", "门缝线索：绿呢衬里木匣滑开露出精致胡桃木外壳与成对黄铜小表盘"),
        ("Locker Tag: Tournament Vault Lot #1885", "Etiqueta: Lote Torneo #1885", "遗留标签：百年维多利亚棋联保管箱 #1885"),
        ("Weighted Boxwood Staunton Chessmen", "Piezas de Ajedrez en Boj", "加铅加重古老黄杨木国际象棋残副"),
        ("Leather Travel Folding Game Board", "Tablero Plegable de Cuero", "老牛皮烫金折叠便携棋盘"),
        ("Sterling Silver Championship Lapel Pin", "Insignia de Plata Campeonato", "19世纪纯银国际象棋赛事纪念胸针"),
        (164, 240, 90, 56), (346, 240, 90, 56),
    ),
    "cipher_rotor": _extra_relic(
        "cipher_rotor", "tech",
        ("1941 Vintage Telegraph Three-Rotor Box", "Máquina de Rotores Telegráfica 1941", "1941 电报局三转子机电编码箱"),
        ("Era: 1941 · Origin: Transatlantic Cable Office", "Año: 1941 · Origen: Oficina de Telégrafos", "年代：1941 · 产地：跨大西洋商业电报档案库"),
        ("Three-wheel electromechanical stepping telegraph encoder inside olive-grey steel dispatch case.", "Unidad telegráfica de tres rotores en caja metálica.", "灰绿烤漆铁壳内嵌三枚黄铜触点转轮，曾用于越洋商贸密电自动编码，机械手感精密扎实。"),
        ("Restored Film Prop Typewriter Shell", "Carcasa Falsa de Cine", "影视道具仿制打字机空箱"),
        ("Repainted vintage portable typewriter dressed with dummy brass wheels.", "Máquina de escribir repintada con ruedas falsas.", "借旧式打字机改装外壳，黄铜转轮并无独立触点引脚。"),
        ("Dummy fixed rotor teeth & glued modern bulb sockets", "Dientes fijos falsos y portalámparas pegados", "转轮实为不可拆卸固定件，灯泡座为热熔胶黏合"),
        ("26-Contact Brass Rotor Pins & Embossed Wiring", "Pines de Latón y Cableado Original", "26 针弹簧镀金触点转轮与原厂蜡封编织线束"),
        ("Doorway Clue: Olive-grey steel crate with leather carry strap", "Pista: Caja de acero con correa de cuero", "门缝线索：重型铁盒露出老旧皮提手与三颗精致铜锁扣"),
        ("Locker Tag: Telegraph Archive Box #41", "Etiqueta: Archivo Telégrafos #41", "遗留标签：老电报局机电设备封存箱 #41"),
        ("Bakelite Desk Telegraph Key", "Manipulador Telegráfico Bakelita", "老式电木越洋电报敲击电键"),
        ("Aluminum Frequency Spare Box", "Caja Metálica de Repuestos", "铝制备用信号灯泡防震盒"),
        ("Leather Dispatch Registry Folio", "Carpeta de Registros en Cuero", "牛皮越洋电报登记手账本"),
        (178, 128, 108, 60), (240, 224, 110, 56),
    ),
    "celadon_incense": _extra_relic(
        "celadon_incense", "oriental",
        ("Song-Kiln Ge-Glaze Tripod Censer", "Incensario Celadón de la Dinastía Song", "宋窑哥釉金丝铁线三足鼎式香炉"),
        ("Era: 13th C. · Origin: Longquan Imperial Kiln", "Año: S. XIII · Origen: Horno Longquan", "年代：南宋 · 产地：龙泉窑官作遗址"),
        ("Lustrous celadon jade glaze covered with natural golden-thread and iron-wire crackle.", "Esmalte verde jade con craquelado natural oro y hierro.", "釉质肥润如堆脂，开片呈现自然错落的“金丝铁线”官窑气韵。"),
        ("20th-Century Tea-Dyed Tourist Censer", "Copia Teñida con Té del S. XX", "近代茶水浸泡做旧仿古炉"),
        ("Artificial chemical crackle stained with dark tea tannins and glued lid.", "Craquelado químico teñido y tapa pegada.", "开片均匀刻板如渔网，釉光贼亮浮燥，底部圈足未见火石红。"),
        ("Uniform acid-etched crackle & raw synthetic foot paste", "Craquelado uniforme al ácido", "开片呈生硬人工等距网格，胎足刷涂现代土黄泥浆"),
        ("Natural Golden-Iron Dual Crackle & Sesame Firing Spurs", "Craquelado Dual y Marcas de Cocción", "自然大小双层金丝铁线开片与原窑支钉铁足"),
        ("Doorway Clue: Yellow silk brocade lining beneath cedar lid", "Pista: Seda amarilla bajo tapa de cedro", "门缝线索：楠木盒缝隙隐约可见明黄锦缎囊匣"),
        ("Locker Tag: Old Legation Crate 'Celadon'", "Etiqueta: Caja Diplomática 'Celadón'", "遗留标签：老外交官私藏瓷器樟木箱"),
        ("Carved Rosewood Censer Stand", "Base Tallada en Palisandro", "原装酸枝木镂空雕花底座"),
        ("Brass Ash Tamper & Scoop", "Juego de Paleta y Prensa Latón", "黄铜篆香灰压与小香匙套"),
        ("Silk-Bound Porcelain Catalogue", "Catálogo Antiguo en Seda", "清末线装古陶瓷图录残卷"),
        (240, 240, 100, 62), (166, 228, 96, 56),
    ),
    "lacquer_screen": _extra_relic(
        "lacquer_screen", "oriental",
        ("1760 Coromandel Cinnabar Lacquer Screen", "Biombo de Laca Cinabrio (1760)", "1760 乾隆款剔红嵌螺钿四扇围屏"),
        ("Era: 1760 · Origin: Yangzhou Lacquer Guild", "Año: 1760 · Origen: Gremio Yangzhou", "年代：1760 · 产地：扬州漆器作坊"),
        ("Four-panel carved cinnabar lacquer folding table screen inlaid with mother-of-pearl.", "Biombo de laca roja tallada con nácar.", "朱红厚漆堆剔山水楼阁，点缀幻彩螺钿云霞，原为公使馆书斋雅玩。"),
        ("Molded Polyester Lacquer Knockoff", "Imitación en Resina Moldeada", "当代模压树脂涂红工艺屏"),
        ("Cast plastic panels painted brick-red over MDF core.", "Paneles de resina sobre tablero moderno.", "立体感全由塑料模具压出，刀口钝圆无手工雕漆层次。"),
        ("Bubble pinholes in red resin ridges & flat foil pearl", "Burbujas en relieve de resina", "紫光灯下可见红色树脂反光与贴纸假螺钿"),
        ("Hundred-Layer Carved Cinnabar Strata & Iridescent Shell", "Capas Talladas de Cinabrio y Nácar", "百层剔红剖面叠漆纹与天然贝母五彩反光"),
        ("Doorway Clue: Gilt brass hinge against deep red lacquer", "Pista: Bisagra de latón dorado y laca roja", "门缝线索：立框边缘可见朱红漆底与错金铜合页"),
        ("Locker Tag: Treaty Port Curio Chest", "Etiqueta: Arcón de Puerto Antiguo", "遗留标签：旧租界洋行托运红木箱"),
        ("Patinated Brass Cabinet Hinges", "Bisagras de Latón Patinado", "拆余旧铜活合页与挂钩组"),
        ("Bamboo Scholar Brush Stand", "Portapinceles de Bambú Tallado", "老包浆竹刻文房笔山"),
        ("Inkstone in Rosewood Box", "Tintero en Caja de Madera", "端砚素面方砚（附木盖）"),
        (210, 210, 104, 58), (110, 260, 92, 54),
    ),
    "cremona_violin": _extra_relic(
        "cremona_violin", "fineart",
        ("1718 Northern Italian Master Violin", "Violín Maestro Italiano 1718", "1718 克雷莫纳古制名家小提琴"),
        ("Era: 1718 · Origin: Lombardy Luthier", "Año: 1718 · Origen: Lombardía", "年代：1718 · 产地：意大利伦巴第名坊"),
        ("Flamed maple back with hand-rubbed amber oil varnish and parchment interior label.", "Arce flameado con barniz ámbar al aceite.", "虎皮纹枫木背板配琥珀天然油性清漆，F孔优雅凌厉，音色浑厚。"),
        ("1920 Factory Trade Violin", "Violín Comercial Alemán 1920", "二十世纪初流水线贴标练习琴"),
        ("Mass-produced conservatory fiddle carrying a later pasted reproduction label.", "Violín de estudio con etiqueta falsa añadida.", "批量机削内腹音柱粗糙，里面贴着一张字体偏新的翻印纸签。"),
        ("Laser-crisp paper grain in inner label & thick factory edge", "Etiqueta moderna y borde mecánico", "通过音孔照入可见纸签边缘裁剪太齐、侧板漆层厚呆"),
        ("Hand-Carved Purfling Corner & Laid-Paper Luthier Stamp", "Fileteado Artesanal y Sello Antiguo", "手工镶嵌黑白黑三线护边与手工麻纸老墨签章"),
        ("Doorway Clue: Crocodile-grain oblong wooden instrument box", "Pista: Estuche alargado vintage", "门缝线索：鳄鱼纹老皮盒露出一截琥珀色琴头卷首"),
        ("Locker Tag: Freeport Vaulted Instrument Lot", "Etiqueta: Bóveda Musical Freeport", "遗留标签：日内瓦/阿姆斯特丹自由港乐器封存单"),
        ("Pernambuco Silver-Mounted Bow", "Arco de Pernambuco y Plata", "老红木镶银小提琴名弓"),
        ("Antique Ebony Chinrest & Rosin Cake", "Barbada de Ébano y Resina", "乌木腮托与老松香铁盒"),
        ("Gilt Brass Music Stand Clip", "Pinza de Atril de Latón", "黄铜古典谱架夹一对"),
        (228, 286, 86, 54), (242, 372, 92, 50),
    ),
    "artdeco_tiara": _extra_relic(
        "artdeco_tiara", "luxury",
        ("1926 Platinum & Sapphire Jazz Tiara", "Tiara de Platino y Zafiros (1926)", "1926 装饰艺术风格铂金蓝宝冕冠"),
        ("Era: 1926 · Origin: Place Vendôme Atelier", "Año: 1926 · Origen: Taller Parisino", "年代：1926 · 产地：巴黎老牌高定珠宝坊"),
        ("Geometric platinum millegrain lattice set with old-mine cut sapphires.", "Platino geométrico con zafiros talla antigua.", "几何放射状铂金细珠边工艺，镶嵌旧式枕形切割克什米尔色蓝宝石。"),
        ("1980s Rhodium-Plated Paste Crown", "Corona Plateada con Vidrio", "上世纪镀铑合金水钻戏服冠"),
        ("Foil-backed blue glass stones glued onto stamped brass frame.", "Cristales pegados sobre latón bañado.", "背面带锡箔衬底的玻璃仿钻，用透明胶黏在冲压空心铜托上。"),
        ("Foil-backed paste glue ring & yellow base-metal wear", "Pegamento en cristales y desgaste amarillo", "放大镜下宝石亭部可见银箔背衬与卡爪溢出残胶"),
        ("Open-Back Azurage Piercing & French Eagle Platinum Mark", "Calado Posterior y Punzón Platino", "开放式透光蜂巢底托与巴黎鹰头铂金检验暗印"),
        ("Doorway Clue: Crushed navy silk box with tiny brass clasp", "Pista: Estuche de seda azul con cierre de latón", "门缝线索：深蓝丝绒首饰盒口透出冷冽铂金几何锐角"),
        ("Locker Tag: Estate Jewelry Freeport Hold", "Etiqueta: Joyería de Bóveda", "遗留标签：欧洲银行保税箱私人首饰匣"),
        ("Mother-of-Pearl Opera Glasses", "Gemelos de Ópera en Nácar", "贝母镶铜歌剧院观剧望远镜"),
        ("Sterling Silver Evening Minaudiere", "Bolso de Mano en Plata", "老式纯银玑镂纹晚宴手包"),
        ("Silk-Tassel Velvet Cushion", "Cojín Exhibidor de Seda", "原装丝绸冠冕展示垫底座"),
        (232, 128, 86, 52), (254, 184, 92, 48),
    ),
    "inca_sun_disk": _extra_relic(
        "inca_sun_disk", "tribal",
        ("1510 Hammered Andean Gold Sun Disk", "Disco Solar Andino de Oro (1510)", "1510 安第斯捶揲纯金太阳神圆盘"),
        ("Era: 1510 · Origin: Highland Ceremonial Sanctuary", "Año: 1510 · Origen: Santuario Andino", "年代：1510 · 产地：安第斯高地太阳神庙遗存"),
        ("High-karat alluvial gold disk hammered with 20 radiant solar rays.", "Disco ceremonial martillado en oro aluvial.", "纯手工捶揲而成的安第斯高纯度沙金太阳圆盘，镶嵌天然绿松石眼珠。"),
        ("Electroformed Brass Museum Souvenir", "Copia Galvanoplástica de Museo", "电铸镀金黄铜纪念盘"),
        ("Thin electroplated copper shell backed with dark resin weight.", "Capa fina electroformada con relleno oscuro.", "极薄电铸铜壳背面灌注现代黑树脂增重，毫无捶揲锻打锤痕。"),
        ("Smooth electro-cast rim & lack of hammer planishing marks", "Borde liso sin marcas de martillado", "盘缘平滑如机械车削，背面不见手工敲击凹痕"),
        ("Hand-Planished Hammer Dimples & Natural Gold Patina", "Marcas de Martillado Manual y Pátina", "背板均匀分布细密手工石锤敲击凹痕与古红金氧化膜"),
        ("Doorway Clue: Dull warm-amber metal edge protruding from cloth", "Pista: Borde metálico dorado mate bajo tela", "门缝线索：麻布包裹下露出锯齿状温润赤金太阳射线边缘"),
        ("Locker Tag: Explorer Society Trunk #1510", "Etiqueta: Baúl Explorador #1510", "遗留标签：皇家地理学会探险木箱 #1510"),
        ("Carved Andes Obsidian Blade", "Cuchillo Ceremonial de Obsidiana", "安第斯黑曜石礼仪短刀"),
        ("Woven Camelid Ceremonial Textile", "Fragmento Textil Ceremonial", "古老羊驼毛双面织锦残片"),
        ("Brass Expedition Measuring Scale", "Balanza Portátil de Expedición", "维多利亚时期野外科考铜天平"),
        (222, 224, 96, 56), (176, 174, 96, 54),
    ),
    "persian_astrolabe": _extra_relic(
        "persian_astrolabe", "ancient",
        ("1680 Engraved Planispheric Brass Astrolabe", "Astrolabio Planisférico de Latón (1680)", "1680 波斯星盘黄铜天体测算仪"),
        ("Era: 1680 · Origin: Isfahan Workshop Guild", "Año: 1680 · Origen: Gremio de Isfahán", "年代：1680 · 产地：伊斯法罕古典仪器作坊"),
        ("Multi-plate engraved celestial brass instrument with ornate pierced rete star pointer.", "Instrumento astronómico con placas y araña calada.", "附带多枚可替换不同纬度星图铜盘的古典天文星盘，刻工精细入微。"),
        ("1970s Acid-Etched Bazaar Tourist Copy", "Copia Ácida de Bazar 1970", "现代强酸蚀刻市集工艺品"),
        ("Etched spun-brass sheet lacking beveled sight vane and precision altitude arcs.", "Latón estampado con grabado ácido plano.", "纯手工药水咬花，线槽浅浮且中心轴钉过于纤细松垮。"),
        ("Shallow chemical-etched grooves & crude stamped shackle", "Surcos químicos poco profundos", "放大镜下刻线呈蜂窝状酸蚀毛边，无手工錾刀锐角"),
        ("Crisp Chisel-Burin Engraving & Hand-Fitted Climate Plates", "Grabado a Buril y Placas Ajustadas", "V形锐利手工錾刀刻线与贴合严密的纬度替换星盘"),
        ("Doorway Clue: Pierced brass fretwork dial visible in velvet slot", "Pista: Esfera calada de latón en funda de terciopelo", "门缝线索：皮套开口处透出精致镂空黄铜黄道星圈"),
        ("Locker Tag: Astronomic Survey Crate 1680", "Etiqueta: Caja Astronómica 1680", "遗留标签：古天文学考据器材专箱"),
        ("Spare Latitude Bronze Tympans", "Placas de Latitud en Bronce", "备用双面黄铜纬度星图板三枚"),
        ("Pocket Brass Dividers & Plumb", "Compás y Plomada de Latón", "古典天文黄铜测角分规"),
        ("Leather Star Ephemeris Codex", "Libreta Astronómica en Cuero", "皮面手抄旧星历计算残册"),
        (230, 260, 96, 56), (168, 222, 92, 54),
    ),
    "alchemist_codex": _extra_relic(
        "alchemist_codex", "ancient",
        ("1598 Illuminated Vellum Star Geometry Codex", "Códice Celestial Iluminado en Vitela 1598", "1598 羊皮纸金箔天体几何星图典"),
        ("Era: 1598 · Origin: Prague Court Scriptorium", "Año: 1598 · Origen: Scriptorium de Praga", "年代：1598 · 产地：布拉格古典宫廷抄书房"),
        ("Pigskin-bound rag & vellum codex with burnished 23k gold-leaf astronomical & botanical plates.", "Manuscrito en vitela con diagramas estelares en pan de oro.", "小羊皮精装原抄本，内绘多幅贴金箔天体运行与古典植物星图，装帧保存完好。"),
        ("19th-Century Lithographed Fakery Folio", "Litografía Falsificada S. XIX", "十九世纪做旧石印翻版孤本"),
        ("Wood-pulp paper artificially foxed with chicory wash and brass-foil ink.", "Papel de pulpa teñido con tinta metálica.", "底纸实为机制木浆纸染咖啡渍做旧，金圈无真实金箔凹凸肌理。"),
        ("Flat bronze powder print & crisp machine sheet watermark", "Polvo bronce plano y papel mecánico", "紫光灯下纸基泛强漂白蓝光，金墨呈扁平铜粉反光"),
        ("Laid Calfskin Chain Lines & Raised Gesso Gold Leaf", "Líneas de Vitela y Pan de Oro en Relieve", "纯天然羊皮毛孔纹理与高浮雕石膏底真金箔贴片"),
        ("Doorway Clue: Blind-tooled pigskin spine with brass corner bosses", "Pista: Lomo de cuero con esquineras de latón", "门缝线索：盲压纹古典皮脊书函露出重金属铜书扣"),
        ("Locker Tag: Star Observatory Archive Vault #1598", "Etiqueta: Archivo Astronómico #1598", "遗留标签：古典天文星象善本档案柜 #1598"),
        ("Carved Boxwood Page Turner", "Plegadera de Boj Tallado", "古黄杨木雕花分书刀"),
        ("Goose-Quill Gilding Brush Set", "Pincel Dorado Pluma de Ganso", "古典书房贴金玛瑙磨光棒"),
        ("Wax-Sealed Linen Bookmark", "Marcapáginas Sellado con Lacre", "亚麻线带红火漆印章书签"),
        (140, 198, 96, 56), (310, 200, 96, 56),
    ),
    "lunar_seismometer": _extra_relic(
        "lunar_seismometer", "space",
        ("1970 Lunar Seismometer Qualification Unit", "Sismómetro Lunar de Calificación 1970", "1970 登月计划月震仪工程备份机"),
        ("Era: 1970 · Origin: Pasadena Flight Test Lab", "Año: 1970 · Origen: Laboratorio Aeroespacial", "年代：1970 · 产地：帕萨迪纳航天实验室"),
        ("Gold-foil Kapton-wrapped seismic telemetry core built as flight-qualified ground twin.", "Núcleo sísmico en lámina Kapton de prueba espacial.", "披覆聚酰亚胺黄金隔热箔的登月科学载荷地面全尺寸备份样机。"),
        ("Museum Exhibition Mylar Mockup", "Maqueta de Exhibición en Mylar", "科技馆展览用聚酯膜外饰模型"),
        ("Empty anodized drum wrapped in crinkled party gold foil.", "Tambor vacío envuelto en papel dorado.", "空心铝罐缠绕聚酯金色包装纸，焊点粗大无航空密封口。"),
        ("Plastic heat-shrink tape & unpainted aluminum flange", "Cinta plástica y brida sin tratar", "黄金箔片实为普通装饰纸，法兰盘无航空镀金插针"),
        ("Aerospace Gold Circular Connector & Engraved Inspection Tag", "Conector Dorado Espacial y Placa", "航天多芯纯金航空插头与工程备份号暗记"),
        ("Doorway Clue: Shock-mount flight crate lined with gold Kapton foil", "Pista: Caja de vuelo con reflejo de lámina dorada", "门缝线索：重型防震航空运输箱内泛出金色热防护膜反光"),
        ("Locker Tag: Flight Hardware Archive Lot #70", "Etiqueta: Hardware Espacial #70", "遗留标签：航天工程归档备件箱 #70"),
        ("Beryllium Balance Calibration Weights", "Pesas de Calibración Berilio", "实验室级铜铍合金校准砝码套"),
        ("Thermal Blanket Kapton Swatches", "Muestras de Lámina Térmica", "备用航空多层黄金隔热膜卷"),
        ("Gold-Pin Telemetry Test Harness", "Arnés de Pruebas Pin Dorado", "原厂镀金航插遥测测试线束"),
        (230, 230, 92, 56), (92, 232, 86, 48),
    ),
    "magnetic_core_plane": _extra_relic(
        "magnetic_core_plane", "tech",
        ("1964 Hand-Strung Ferrite Core Memory Plane", "Matriz de Memoria de Ferrita (1964)", "1964 手工穿线铁氧体磁芯存储矩阵"),
        ("Era: 1964 · Origin: Cambridge Computer Lab", "Año: 1964 · Origen: Laboratorio Cambridge", "年代：1964 · 产地：剑桥早期大型机实验室"),
        ("Microscopic copper X/Y/Sense wires hand-threaded by artisans through thousands of ferrite rings.", "Cables de cobre tejidos a mano por anillos de ferrita.", "计算机早期由熟练技师用显微针手工一根根穿行于数千颗微米磁环中的存储平面。"),
        ("Etched Decorative Wall-Art Grid Replica", "Réplica Decorativa Grabada", "近代蚀刻装饰用墙面工艺盘"),
        ("Blank phenolic frame fitted with glued plastic beads on coarse copper mesh.", "Cuentas plásticas sobre malla gruesa.", "表面是粘贴上去的塑料黑珠子，铜线根本没有垂直交叉感应线。"),
        ("Glued plastic beads & single-layer coarse wire weave", "Cuentas pegadas sobre tejido simple", "放大镜下珠环未穿孔，仅有两根单向假铜线粘死"),
        ("True 45-Degree Diagonal Sense Wire & Gold Turret Solders", "Hilo Sensor Diagonal y Pines Dorados", "清晰穿透每个磁芯的 45° 斜向感应铜线与镀金炮塔焊柱"),
        ("Doorway Clue: Phenolic lab tray with rows of gold turret pins", "Pista: Bandeja fenólica con filas de pines dorados", "门缝线索：精密实验室防静电盒露出成排金亮焊针"),
        ("Locker Tag: Mainframe Archival Plane '64", "Etiqueta: Memoria Central '64", "遗留标签：早期大型机记忆体退役档案馆 #64"),
        ("Ceramic Vacuum Triode Tube Pair", "Par de Válvulas Cerámicas", "军工级陶瓷高可靠电子管一对"),
        ("Silver-Tipped Wire-Wrap Gun", "Herramienta Wire-Wrap Antiga", "老式手工绕线笔与镊子"),
        ("Punched Card Calibration Deck", "Tarjetas Perforadas de Calibración", "一盒未开封系统自检穿孔卡片"),
        (220, 220, 98, 58), (150, 150, 96, 56),
    ),
    "quantum_cryo_stage": _extra_relic(
        "quantum_cryo_stage", "tech",
        ("2022 Gold-Plated Cryogenic Dilution Stage", "Etapa Criogénica Dorada 2022", "2022 镀金稀释制冷机量子吊篮盘"),
        ("Era: 2022 · Origin: Zurich Cryo Lab", "Año: 2022 · Origen: Laboratorio Zúrich", "年代：2022 · 产地：苏黎世低温物理实验室"),
        ("Oxygen-free copper flange plated in 24k gold to house superconducting qubit dies at millikelvin.", "Brida de cobre sin oxígeno chapada en oro 24k.", "无氧高导铜表面精密电镀 24K 纯金的超导量子芯片极低温实验核心托盘。"),
        ("Machined Aluminum Trade-Show Demo Plate", "Placa Demo de Aluminio para Ferias", "展会用阳极氧化铝宣传模型盘"),
        ("Lightweight gold-anodized aluminum replica milled without cryo vacuum feedthroughs.", "Aluminio anodizado hueco sin conectores criogénicos.", "重量远轻于实心无氧铜，表面是廉价黄色阳极氧化膜而非纯金电镀。"),
        ("Brushed aluminum thread galling & fake SMA brass plugs", "Roscas de aluminio y conectores falsos", "接头螺纹发白露出铝本色，射频线实为无芯铜丝"),
        ("OFHC Gold-Plate Mirror Finish & Superconducting Coax Matrix", "Oro sobre Cobre Puro y Coaxiales", "无氧铜镀金沉重质感与成组精密非磁性射频同轴座"),
        ("Doorway Clue: Heavy vacuum flange plated in 24k gold", "Pista: Brida pesada de oro 24k", "门缝线索：重型洁净室真空密封桶里漏出刺眼纯金多孔圆盘"),
        ("Locker Tag: Research Auction Lot · Cryo Lab", "Etiqueta: Lote Laboratorio Criogénico", "遗留标签：前沿物理研究所破产清算设备 #Q01"),
        ("Sapphire Optical Attenuator Set", "Atenuadores Ópticos de Zafiro", "低温蓝宝石同轴衰减器一套"),
        ("Indium Vacuum Gasket Wire Spool", "Rollo de Sellado de Indio", "高纯度真空密封铟丝盘"),
        ("Shielded Niobium Magnet Cylinder", "Cilindro Blindado de Niobio", "铌钛超导磁屏蔽套筒"),
        (228, 228, 92, 54), (168, 178, 96, 52),
    ),
    # === 20 Imaginative Hook & Chapters 8-9 Relics ===
    "buried_proto_cart": _extra_relic(
        "buried_proto_cart", "tech",
        ("1982 Desert-Buried Gold Prototype Cartridge", "Cartucho Dorado Enterrado 1982", "1982 沙漠掩埋事件黄金测试游戏卡带"),
        ("Era: 1982 · Origin: Mojave Landfill Dig", "Año: 1982 · Origen: Excavación Mojave", "年代：1982 · 产地：美国莫哈韦沙漠"),
        ("Uncrushed development gold ROM cartridge rescued from the famous 1983 desert burial pit.", "Cartucho prototipo dorado rescatado del famoso entierro en el desierto.", "1983 年沙漠填埋场挖出的黄金工程试作卡带，壳缝里还夹着干涸砂粉。"),
        ("3D-Printed Metallic Spray Shelf Dummy", "Maqueta Impresa 3D Pintada", "当代 3D 打印喷金工艺仿制摆件"),
        ("Hollow plastic shell with molded non-conducting gold-painted bottom pins.", "Carcasa hueca con pines pintados no conductores.", "底部金手指实为油漆涂黄的塑料牙槽，内部毫无当年掩埋版双 EPROM 芯片。"),
        ("3D print layer lines & painted yellow plastic edge fingers", "Líneas 3D y pines plásticos pintados", "底座可见 3D 打印层纹，金手指毫无铜箔磨损反光"),
        ("Hand-Labeled Masked ROM Window & Raw Desert Cement Trace", "Ventana ROM Original y Cemento Seco", "手写工程标签槽与卡缝间夹带的莫哈韦干涸砂浆痕"),
        ("Doorway Clue: Gold anodized shell dusted in pale desert sand", "Pista: Reflejo dorado cubierto de arena pálida", "门缝线索：破旧纸箱露出沾满沙漠细砂的暗金色方形卡壳"),
        ("Locker Tag: Urban Legend Salvage · Lot 1983", "Etiqueta: Leyenda Urbana · Lote 1983", "遗留标签：都市传说挖掘物证袋 #1983"),
        ("Bent Vintage Aluminum Joystick", "Palanca de Aluminio Vintage", "80年代老式单键铝杆街机摇杆"),
        ("Sun-Bleached Manual Fragment", "Folleto Antiguo Decolorado", "沙漠出土残损工程手册纸页"),
        ("Loose Socketed EPROM Chip Pair", "Par de Chips EPROM Sueltos", "原配陶瓷窗双 EPROM 存储颗粒"),
        (210, 228, 96, 56), (174, 396, 98, 48),
    ),
    "sunken_watch_0220": _extra_relic(
        "sunken_watch_0220", "maritime",
        ("1912 Ocean-Liner Salvaged 02:20 Gold Pocket Watch", "Reloj Oceánico 1912 Parado a las 02:20", "1912 沉船停摆 02:20 纯金怀表"),
        ("Era: 1912 · Origin: North Atlantic Recovery", "Año: 1912 · Origen: Atlántico Norte", "年代：1912 · 产地：北大西洋打捞区"),
        ("Salt-water mineral-ringed 18k open-face watch whose balance halted at exact salvage record 02:20.", "Reloj de bolsillo detenido con marca mineral marina a las 02:20.", "乳白珐琅盘左下留着柔和海蓝海水矿化晕痕，烤蓝指针永远定格在凌晨 02:20 的远洋时刻。"),
        ("Engraved Harbour Novelty Quartz Reproduction", "Copia Cuarzo Conmemorativa de Puerto", "旅游港口售卖的做旧石英纪念怀表"),
        ("Modern battery timepiece intentionally stopped at two-twenty to mimic provenance.", "Reloj moderno detenido adrede sin óxido salino.", "机芯实为现代廉价黄铜片，绿锈也是药水滴涂上去的。"),
        ("Artificially brushed verdigris dye & modern quartz crown shaft", "Pátina artificial y tija de cuarzo moderna", "表盘绿渍浮于釉面之上，毫无百年海水盐晶渗入釉裂纹理"),
        ("Enamel Hairline Salt Intrusion & 1912 Marine Salvage Hallmark", "Infiltración Salina Natural y Sello 1912", "海水顺表壳缝隙渗透釉面的自然渐变线与船票局暗戳"),
        ("Doorway Clue: Sealed glass jar with wet wool & golden watch bow", "Pista: Frasco sellado con aro dorado", "门缝线索：蜡封盐水缓冲玻璃罐内隐现纯金表环轮廓"),
        ("Locker Tag: Deep Ocean Salvage Archive #1912", "Etiqueta: Rescate Oceánico #1912", "遗留标签：深海打捞保险残件封袋 #1912"),
        ("Tarnished Sterling Telegraph Coin", "Moneda Naval de Plata", "同期老邮轮纯银纪念船徽章"),
        ("Braided Copper Fob Watch Chain", "Cadena Trenzada de Reloj", "原配粗编古铜背心怀表链"),
        ("Salted Brass Bosun Whistle", "Silbato Marinero de Latón", "航海铜哨与救生艇编号牌"),
        (206, 226, 98, 56), (260, 316, 98, 52),
    ),
    "trick_padlock_puzzle": _extra_relic(
        "trick_padlock_puzzle", "oddity",
        ("1914 Seven-Spring Brass Trick Challenge Lock", "Candado Secreto de Siete Resortes 1914", "1914 大师手作七簧迷宫黄铜机关锁"),
        ("Era: 1914 · Origin: Boston Vaudeville Stage", "Año: 1914 · Origen: Teatro de Boston", "年代：1914 · 产地：波士顿百年杂耍舞台魔术坊"),
        ("Heavy rotary brass puzzle vault padlock concealing an eccentric dual-dial spring release under its cap.", "Candado teatral pesado con mecanismo oculto de siete muelles.", "厚重黄铜机关锁，旋动底盖两枚隐蔽同心小齿轮即可滑开暗闩。"),
        ("Museum Gift-Shop Cast Iron Lock Copy", "Copia Decorativa de Tienda", "景区地牢主题店铸铁装饰挂锁"),
        ("Ordinary cast steel block lock milled with fake static decorative wheels.", "Candado macizo sin mecanismo interno.", "实心生铁模具一体浇铸，正面同心圆轮是焊死装饰片，根本转不动。"),
        ("Solid peened fake rivets & rough black spray paint", "Remaches macizos falsos y pintura negra", "铆钉头敲扁焊死，缺乏舞台机构特有的偏心细槽"),
        ("Micro-Spring Concealed Shim Slot & Vaudeville Maker Punch", "Ranura Secreta de Muelle y Marca Teatral", "隐藏在铜锁背板下的精密偏心发条释放槽与工匠钢印"),
        ("Doorway Clue: Clink of heavy brass puzzle lock wrapped in velvet", "Pista: Sonido metálico pesado bajo terciopelo", "门缝线索：舞台戏箱绒布间露出沉重泛金光的七角迷宫大铜锁"),
        ("Locker Tag: Grand Theater Property Trunk 1914", "Etiqueta: Baúl de Ilusionismo 1914", "遗留标签：大剧院奇物道具专封箱 #1914"),
        ("Brass Twin Skeleton Puzzle Keys", "Llaves Secretas de Latón", "一对暗藏旋转机关顶针的双牙黄铜秘钥"),
        ("Steel Trick Torsion Pick Pins", "Varillas de Precisión en Acero", "特制细调发条张力演示铜微针套"),
        ("Silk Secret Sleeve Pocket Ribbon", "Cinta de Seda Teatral", "双层夹缝特制魔术师袖袋丝带"),
        (256, 210, 90, 56), (256, 330, 92, 56),
    ),
    "nine_dragon_cup": _extra_relic(
        "nine_dragon_cup", "oriental",
        ("1750 Imperial Nine-Dragon Siphon Trick Jade Cup", "Copa Sifón de Nueve Dragones (1750)", "1750 御制九龙倒流机关公道杯"),
        ("Era: 1750 · Origin: Jingdezhen Palace Kiln", "Año: 1750 · Origen: Horno Imperial", "年代：1750 · 产地：景德镇督陶官窑"),
        ("Cobalt-blue porcelain goblet with an internal siphon spire; overfill by a drop and the whole cup drains.", "Copa imperial con sifón oculto que vacía todo el vino si se llena de más.", "内柱藏有虹吸瓷管的青花公道杯，酌至八分刚好，贪满便会整杯漏尽。"),
        ("2015 Souvenir Ceramic Siphon Mug", "Taza Sifón Turística Moderna", "现代旅游区机器灌浆公道杯"),
        ("Slip-cast modern porcelain pierced with a straight silicone straw.", "Porcelana de molde con tubo moderno.", "胎壁厚呆青白，底部灌浆孔粗糙，里面粘了一节透明胶管冒充瓷心。"),
        ("Slip-cast interior mold seam & bright cobalt chemical tint", "Costura de molde interior y azul químico", "内柱底部可见现代注浆接缝，钴蓝青花发紫漂浮"),
        ("Hand-Carved Hollow Siphon Dragon Core & Firing Foot", "Sifón Tallado a Mano y Pie Imperial", "手工拉坯嵌套全瓷虹吸龙柱与细润糯米胎圈足"),
        ("Doorway Clue: Yellow silk-wrapped imperial round bowl case", "Pista: Caja redonda envuelta en seda imperial", "门缝线索：褪色明黄锦盒里露出青花瓷圆润碗沿"),
        ("Locker Tag: Forbidden Courtyard Curio Hold #1750", "Etiqueta: Porcelana Sifón #1750", "遗留标签：老外交官私人雅玩专箱 #1750"),
        ("Porcelain Dragon Sauce Spoon", "Cuchara Imperial de Porcelana", "同窑青花缠枝龙纹瓷小匙"),
        ("Carved Jade Wine Saucer Tray", "Platillo de Jade Tallado", "白玉琢雕云纹配对小茶托"),
        ("Silk Brocade Scroll Box Liner", "Estuche Antiguo en Brocado", "老苏绣祥云纹瓷器内胆衬匣"),
        (216, 216, 84, 60), (140, 146, 92, 54),
    ),
    "lumiere_cinema_cam": _extra_relic(
        "lumiere_cinema_cam", "fineart",
        ("1896 Walnut & Brass Pioneer Cinematograph", "Cinematógrafo Pionero de Nogal y Latón (1896)", "1896 银幕先驱胡桃木黄铜手摇电影放映机"),
        ("Era: 1896 · Origin: Lyon Film Atelier", "Año: 1896 · Origen: Taller de Lyon", "年代：1896 · 产地：法国里昂初代胶片工坊"),
        ("French polished walnut hand-cranked silent-era motion projector with dual brass 35mm spools.", "Proyector cinematográfico manual de 1896 con bobinas de latón.", "1896 年里昂工坊出品的手摇 35 毫米电影放映机，胡桃木机身配黄铜双卷片盘与马尔他十字间歇机构。"),
        ("Gift-Shop Tin Movie Camera Model", "Modelo Decorativo de Cine en Hojalata", "文创铁皮怀旧电影机模型摆件"),
        ("Hollow painted pine box glued with stamped tin plates and plastic lens rings.", "Caja de pino pintada con lente de plástico.", "看似油亮胡桃木，实则空心轻木壳配亚克力假镜头片，摇把根本带不动棘轮。"),
        ("Fixed stamped tin film sprockets & painted lacquer veneer", "Engranajes falsos y madera chapada", "拉近放大镜可见亚克力玻璃镜片与胶水固定的死卷片轴"),
        ("Hand-Cut Geneva Drive Maltese Cross & French Serial Plate", "Cruz de Malta Mecánica y Placa", "高精度手工切磨铜制马尔他间歇棘轮组与 1896 巴黎工坊暗刻铭牌"),
        ("Doorway Clue: Polished walnut cabinet and twin brass 35mm spools", "Pista: Caja de nogal con dos bobinas de latón", "门缝线索：贴着老电影胶片标的丝绒箱内显出双黄铜卷盘轮廓"),
        ("Locker Tag: Silent Cinema Studio Lot '96", "Etiqueta: Estudio Cine Mudo '96", "遗留标签：百年老制片厂典藏道具室 #96"),
        ("Nickel-Plated 35mm Film Rewinder", "Rebobinador 35mm Niquelado", "老式手摇 35 毫米胶卷倒带铜曲柄"),
        ("Hand-Tinted Glass Magic Lantern Slides", "Placas de Vidrio Pintadas a Mano", "19世纪手工彩绘玻璃幻灯片一盒"),
        ("Brass Lens Cap & Oil Bottle", "Tapa de Latón y Aceitera", "原配精车黄铜镜头盖与微型润滑油滴瓶"),
        (246, 260, 92, 56), (390, 276, 86, 54),
    ),
    "amber_dino_tail": _extra_relic(
        "amber_dino_tail", "ancient",
        ("Cretaceous Feathered Plume in Burmese Honey Amber", "Pluma Prehistórica en Ámbar Birmano", "白垩纪羽翎琥珀标本"),
        ("Era: 99M Years · Origin: Hukawng Valley Specimen", "Año: 99M años · Origen: Valle Hukawng", "年代：九千九百万年前 · 产地：缅甸克钦邦古矿床"),
        ("Honey-colored fossil amber preserving prehistoric feathered filaments and plant debris.", "Ámbar dorado con filamentos emplumados prehistóricos auténticos.", "通透蜜色缅甸天然琥珀，内部封存着清晰可见的史前羽状纤维与植物碎屑。"),
        ("Cooked Pine-Resin Insect Forgery Slab", "Resina Moderna con Pluma Incrustada", "当代柯巴树脂加热镶嵌现代鸟毛伪造块"),
        ("Soft modern copal resin containing a trimmed pigeon feather dyed brown.", "Copal blando con pluma moderna teñida.", "整块紫光灯下呈刺眼乳蓝浑浊光，内部那根实为染棕色的现代鸽子绒毛，根部有机械剪断截面！"),
        ("Clipped modern feather shaft & cloudy UV copal halo", "Tallo cortado moderno y halo azul UV", "紫光灯下呈强烈现代表层荧光，放大镜下羽轴末端明显是被斜口剪剪断"),
        ("Micro-Pyrite Prehistoric Inclusions & Saltwater Float Density", "Inclusiones de Pirita y Densidad Natural", "天然古微裂流纹、伴生原始蚋虫碎屑与真品黄铁矿结晶星点"),
        ("Doorway Clue: Velvet museum cube with honey-amber glow", "Pista: Estuche con brillo ámbar miel", "门缝线索：丝绒标本盒内透出蜜色通透的琥珀矿石"),
        ("Locker Tag: Paleontology Private Vault Lot #99", "Etiqueta: Paleontología Privada #99", "遗留标签：古生物私人标本保险箱封件 #99"),
        ("Brass Gemological Polarization Filter", "Filtro Polarizador de Gemólogo", "便携式古宝石鉴定偏光黄铜小镜片"),
        ("Kachin Slate Matrix Companion Stone", "Matriz Mineral de Yacimiento", "伴生白垩纪原矿层暗灰色页岩切片"),
        ("Glass Slide Fossil Thin-Section", "Portaobjetos Fósil Delgado", "微距切片标本玻璃收藏匣"),
        (208, 224, 92, 58), (274, 152, 86, 56),
    ),
    "antikythera_orrery": _extra_relic(
        "antikythera_orrery", "ancient",
        ("80 BC Aegean Bronze Eclipse Gear Calculator", "Mecanismo Astronómico de Bronce 80 a.C.", "前80年 爱琴海青铜天文齿盘"),
        ("Era: 80 BC · Origin: Mediterranean Deep Recovery", "Año: 80 a.C. · Origen: Mar Egeo", "年代：公元前80年 · 产地：爱琴海沉船遗址"),
        ("Corroded triangular bronze geared celestial computer predicting solar eclipses & Olympiad cycles.", "Computadora mecánica antigua de engranajes para eclipses.", "沉没两千年的古代青铜天文计算残件，覆盖海盐绿锈的三角形齿盘曾用来推算日食与历法周期。"),
        ("Modern Museum Electrotype Copper Cast", "Copia Moderna de Bronce Museo", "现代科研复原展品电铸仿古青铜盘"),
        ("Uniform brown patinated modern bronze with laser-cut 21st-century gear teeth.", "Bronce moderno con dientes cortados por máquina.", "齿轮模数极其工整均匀，锯齿内侧清晰可见现代数控机床铣刀螺旋纹！"),
        ("CNC milled uniform involute gear teeth & chemical wax patina", "Dientes CNC uniformes y pátina de cera", "放大镜下每个齿轮牙尖弧度完全一模一样，为现代 CNC 渐开线齿形"),
        ("Hand-Filed 223-Tooth Prime Gear & Mineralized Seabed Crust", "Engranaje Tallado a Mano y Costra Marina", "手工错落锉磨的素数大齿轮与天然两千年深海铜矿共生结晶层"),
        ("Doorway Clue: Encrusted triangular olive-green bronze plate", "Pista: Placa triangular de bronce verdoso", "门缝线索：防震丝绵盒里露出海蚀孔洞遍布的三角形青铜齿盘"),
        ("Locker Tag: Aegean Marine Antiquity Hold #80BC", "Etiqueta: Antigüedad Marina #80aC", "遗留标签：地中海古老水下考古保密托管箱"),
        ("Ancient Corinthian Amphora Neck Shard", "Fragmento Ánfora Corintia", "同时期沉船出水的双耳陶罐残片"),
        ("Salt-Crystallized Lead Sounding Weight", "Plomada Naval Antigua", "古代地中海帆船测水深铅锤"),
        ("Treated Oak Marine Cradle Stand", "Soporte de Roble Tratado", "博物馆特制海洋考古有机玻璃展示架"),
        (216, 216, 94, 58), (156, 156, 92, 52),
    ),
    "cyber_glove_proto": _extra_relic(
        "cyber_glove_proto", "tech",
        ("1989 Fiber-Optic Cybernetic VR Data-Glove", "Guante de Realidad Virtual con Fibra Óptica (1989)", "1989 元祖级光纤姿态感应虚拟现实手套"),
        ("Era: 1989 · Origin: Palo Alto Research Lab", "Año: 1989 · Origen: Laboratorio Palo Alto", "年代：1989 · 产地：帕罗奥图前瞻交互实验室"),
        ("Early virtual reality tactile controller sewn with hair-thin optical bend sensors.", "Controlador temprano de realidad virtual con sensores de fibra óptica.", "1989 年前瞻交互实验室的早期虚拟现实手套，尼龙指背手缝五根测弯光纤，配空间追踪接口。"),
        ("Plastic Toy Motion-Control Accessory Shell", "Accesorio Juguete de Plástico Ochentero", "当年批量零售的塑料玩具感应手套壳"),
        ("Molded hard grey consumer toy lacking glass-core fiber sensors.", "Plástico rígido de consumo sin fibra óptica real.", "硬质廉价灰塑料玩具壳，背面的电线只是印了白线的普通铜皮线。"),
        ("Cast plastic knuckle bridge & missing optical transceiver box", "Puente plástico rígido sin caja óptica", "指节处实为一体注塑塑料条，毫无真实玻璃纤芯光束通道"),
        ("Precision Micro-Bent Fiber Leads & Aerospace Telemetry Plug", "Fibras Ópticas y Conector Aeroespacial", "原厂手缝激光微弯传感器通道与军工级 D 型多针空间追踪插头"),
        ("Doorway Clue: Matte black cybernetic glove wired in blue fiber", "Pista: Guante negro cableado en fibra azul", "门缝线索：防静电袋里透出一只缀满细蓝光纤的黑尼龙手套"),
        ("Locker Tag: Spatial Lab Archive · Batch '89", "Etiqueta: Laboratorio Espacial '89", "遗留标签：人机交互先驱实验室清理封条 #89"),
        ("LED Ultrasonic Head-Tracking Bar", "Barra Ultrasónica de Rastreo", "同期配套超声波空间头部定位发射棒"),
        ("3D Stereoscopic Shutter Goggles", "Gafas Estéreo Ochenta", "早期液晶交错快门 VR 分光老眼镜"),
        ("RS-232 Telemetry Calibrator Box", "Caja Calibradora RS-232", "原配串口数据手套零点校准铁盒"),
        (208, 286, 98, 56), (174, 150, 88, 54),
    ),
    "illusionist_chest": _extra_relic(
        "illusionist_chest", "oddity",
        ("1888 Grand Stage Illusionist Velvet Coffret", "Cofre de Ilusionismo en Terciopelo 1888", "1888 维多利亚大魔术师紫绒机关百宝箱"),
        ("Era: 1888 · Origin: Budapest Illusion Guild", "Año: 1888 · Origen: Gremio de Budapest", "年代：1888 · 产地：中欧皇家魔术幻术行会"),
        ("Period ebony & royal purple velvet performer trunk inlaid with linking brass rings, coin cylinders & secret mirrors.", "Cofre teatral en ébano y terciopelo púrpura con cilindros y espejos secretos.", "黑檀木紫绒魔术师道具箱，内嵌连环金属魔术环、弹簧硬币铜柱与斜边水银幻觉镜。"),
        ("1990s Plastic Kids Magic Trick Set", "Juego de Magia Infantil Moderno", "近代儿童塑料魔术礼盒仿装件"),
        ("Stained pine tray holding hollow plastic rings and tin-foil painted tubes.", "Bandeja de pino teñido con aros huecos plásticos.", "底木其实是涂黑漆的白松木，所谓纯银魔术环重量极轻且有明显注塑合模边！"),
        ("Stained pine tray & electroplated plastic stage rings", "Pino teñido y aros plásticos cromados", "紫绒背面胶水印粗糙，金属圆环实为轻飘塑料电镀件"),
        ("Weighted Brass Coin Slides & Hand-Beveled Stage Mirrors", "Cilindros de Latón y Espejos Biselados", "重力阻尼微音弹簧硬币暗滑道与手工斜磨银背水银幻觉反射镜"),
        ("Doorway Clue: Brass-cornered ebony coffret lined in royal purple velvet", "Pista: Cofre con esquineras de latón y terciopelo púrpura", "门缝线索：舞台铁箱角落放着一具雕花铜角紫丝绒机关箱"),
        ("Locker Tag: Grand Illusion Society Lot #88", "Etiqueta: Sociedad Ilusionismo #88", "遗留标签：百年舞台幻术收藏家托管密箱 #88"),
        ("Silvered Mirror Pocket Rosette", "Espejo de Bolsillo en Plata", "随箱附赠的纯银水银斜边幻觉袖珍圆镜"),
        ("Boxwood Turned Magician Wand", "Varita Torneada de Boj y Latón", "原配黄杨木镶纯铜端头精密机关手杖"),
        ("Hand-Illustrated Trick Mechanic Sketch", "Folio Ilustrado de Ilusiones", "老石印版舞台光学暗门结构手绘示意图纸"),
        (228, 260, 88, 56), (112, 196, 84, 52),
    ),
    "submini_brass_camera": _extra_relic(
        "submini_brass_camera", "tech",
        ("1958 Clockwork Matchbox Brass Pocket Camera", "Cámara Miniatura Mecánica de Latón 1958", "1958 精密发条火柴盒黄铜袖珍相机"),
        ("Era: 1958 · Origin: Zurich Optical Micro-Works", "Año: 1958 · Origen: Taller Óptico Zúrich", "年代：1958 · 产地：瑞士苏黎世微机械光学作坊"),
        ("Palm-sized clockwork precision brass matchbox camera with 16mm silent focal-plane optics.", "Cámara de relojería tamaño caja de cerillas en latón.", "火柴盒大小的瑞士发条黄铜袖珍相机，旋开暗盖可见五片式静音微距快门与 16 毫米胶片仓。"),
        ("Pocket Novelty Brass Lighter Shell", "Encendedor Decorativo de Latón", "复古纪念店改造黄铜火机模型壳"),
        ("Hollow brass case fitted with dead plastic magnifier lens and zero shutter leaves.", "Lente plástica sin láminas de obturador reales.", "里面只有一片塑料透镜，毫无瑞士级五片式微金属静音光圈与卷片齿轮！"),
        ("Hollow brass shell & glued dummy plastic iris disc", "Caja hueca sin obturador funcional", "镜头环实为固定涂黑塑料片，胶片槽无高精度抓片齿"),
        ("5-Blade Silent Brass Leaf Shutter & 16mm Sprocket Drive", "Obturador Silencioso y Arrastre 16mm", "超微距 5 叶片无声黄铜帘幕快门与原厂微缩胶卷精密棘轮"),
        ("Doorway Clue: Velvet tray with brass matchbox camera & tiny cassette", "Pista: Bandeja con cámara dorada y microcarrete", "门缝线索：丝绒暗盒露出一只黄铜微型相机与袖珍 16mm 胶卷匣"),
        ("Locker Tag: Precision Micro-Optics Archive #58", "Etiqueta: Archivo Micro-Óptica #58", "遗留标签：精密微型光学工程档案馆遗件 #58"),
        ("Sterling Hinged Loupe Lens Cap", "Tapa de Lupa en Plata", "配套折叠式纯银超微距放大取景护盖"),
        ("Brass Pocket Film Exposure Disk", "Disco Calculador de Exposición", "袖珍转盘双层光线对算黄铜刻度盘"),
        ("Optical Microfilm Reading Loop", "Lupa para Microfilme", "高倍微缩底片阅读光学目镜"),
        (256, 200, 96, 56), (256, 340, 96, 52),
    ),
    "automaton_bird": _extra_relic(
        "automaton_bird", "luxury",
        ("1785 Geneva Jeweled Singing-Bird Automaton Box", "Cajita de Pájaro Autómata (1785)", "1785 日内瓦珐琅机械鸣鸟盒"),
        ("Era: 1785 · Origin: Geneva Master Horologists", "Año: 1785 · Origen: Maestros de Ginebra", "年代：1785 · 产地：瑞士日内瓦"),
        ("Royal blue guilloché gold snuffbox; slide the pearl catch and a feathered miniature bird rises to whistle.", "Cajita de oro y esmalte con colibrí mecánico cantor real.", "蓝珐琅金雕鼻烟盒，拨动珍珠暗扣后椭圆形盖片弹开，内藏羽毛机械鸣鸟并由微型风箱发声。"),
        ("1970s Repro Wind-Up Music Tin Box", "Cajita Musical Moderna Años 70", "七十年代仿制普通八音盒金属盒"),
        ("Stamped sheet brass box driven by an off-the-shelf 18-note comb music movement.", "Mecanismo común de peine musical moderno.", "发条拧响后只会叮当响普通八音片旋律，小鸟也是塑料片压死不会扇翅膀！"),
        ("Stamped thin sheet rim & rigid painted plastic bird wings", "Borde estampado y alas plásticas fijas", "机械鸟实为塑料硬壳涂漆，体内无微型蛇皮拉风箱机关"),
        ("Chamois Mini-Bellows Piston & True Iridescent Plumage", "Fuelle de Gamuza y Plumaje Auténtico", "纯手工微型麂皮活塞鸣笛风箱与真蜂鸟虹彩羽毛翅膀"),
        ("Doorway Clue: Royal blue enamel box wrapped in quilted silk", "Pista: Esmalte azul real envuelto en seda", "门缝线索：软羊皮囊内隐现蓝宝珐琅金雕细盒"),
        ("Locker Tag: Palatine Estate Treasure #1785", "Etiqueta: Tesoro Palatino #1785", "遗留标签：日内瓦皇室银行百年托管首饰箱 #1785"),
        ("Gold-Tipped Bird Key Pin", "Llave de Oro para Cuerda", "带蓝宝尖顶的原装黄铜上链小钥匙"),
        ("Spare Hummingbird Feather Vial", "Frasco de Plumas de Repuesto", "瑞士工坊原藏备用天然彩羽密封小玻璃管"),
        ("Quilted Chamois Travel Slipcase", "Funda Acolchada de Gamuza", "法式手工绗缝软羊皮随身防刮锦套"),
        (214, 224, 92, 54), (274, 240, 86, 52),
    ),
    "emerald_mariner_compass": _extra_relic(
        "emerald_mariner_compass", "maritime",
        ("1715 Sunken Galleon Emerald Sunburst Compass", "Brújula de Galeón con Esmeraldas (1715)", "1715 沉船宝库祖母绿镶金太阳纹航海罗盘"),
        ("Era: 1715 · Origin: Lisbon Maritime Fleet Archive", "Año: 1715 · Origen: Flota Marítima Lisboa", "年代：1715 · 产地：大航海时代远洋旗舰船长库"),
        ("Sunburst 18k gold maritime azimuth compass rimmed with emerald cabochons & deep malachite dial.", "Brújula dorada marítima engastada con esmeraldas naturales.", "18K 太阳纹金框嵌八颗哥伦比亚祖母绿，孔雀石盘面中央以红宝石轴承托起母贝罗盘针。"),
        ("Fantasy Film Cast Pewter Compass Replica", "Brújula de Peltre Fantasía", "奇幻电影主题商城锡合金工艺模型"),
        ("Hollow blackened zinc shell painted gold with fake glued resin compass card.", "Aleación peltre hueca con tarjeta pegada.", "外壳只是锡铝浇铸涂金漆，珍珠母星花居然是塑料贴纸！"),
        ("Plastic emerald resin beads & paper compass rose sticker", "Cuentas plásticas y rosa de papel", "边框绿宝石实为绿色玻璃塑料粘胶，星盘背面留有合模浇口砂粒"),
        ("Natural Jardin Emerald Flaws & Hand-Lapped Magnetite Needle", "Esmeraldas Naturales y Aguja de Magnetita", "天然祖母绿包裹体微裂、螺钿母贝虹彩与红宝石轴承指针"),
        ("Doorway Clue: Gold compass bezel rimmed with green cabochons", "Pista: Anillo dorado engastado con gemas verdes", "门缝线索：盐碱木盒里露出镶有绿宝石的太阳纹金罗盘"),
        ("Locker Tag: Spanish Fleet Salvage Charter #1715", "Etiqueta: Salvamento Flota #1715", "遗留标签：大航海打捞船长遗物清单 #1715"),
        ("Wreckage Silver Cob Mint Coin", "Moneda Antigua de Plata Recortada", "同期大航海打捞手工剁切古银币"),
        ("Carved Boxwood Chart Marker Divider", "Compás de Cartografía en Boj", "古代海图黄杨木镶铜精细分规"),
        ("Leather Spyglass Cuff Grip", "Funda de Catalejo en Piel", "老牛皮镶金单筒望远镜护套"),
        (220, 220, 94, 56), (156, 152, 92, 52),
    ),
    "rosewood_puzzle_sphere": _extra_relic(
        "rosewood_puzzle_sphere", "oddity",
        ("1850 Rosewood & Gold Zodiac Puzzle Sphere", "Esfera Rompecabezas de Palisandro y Oro (1850)", "1850 紫檀嵌金丝十二星宫鲁班机关球"),
        ("Era: 1850 · Origin: Kyoto & Suzhou Curio Guild", "Año: 1850 · Origen: Gremio de Ebanistería", "年代：1850 · 产地：京都·苏州作坊"),
        ("Twelve interlocking rosewood wedges concealing a solid gold astrolabe gear core inside.", "Doce piezas entrelazadas de palisandro que ocultan engranajes de oro.", "十二块紫檀燕尾榫拼合的机关球，按顺序推滑错位后露出内藏的纯金天文齿轮芯。"),
        ("Hollow Glue-Joined Mahogany Craft Ball", "Esfera Decorativa Moderna Encolada", "普通机器车制粘合仿古木工艺球"),
        ("Cheap lacquered cherry-wood sphere glued shut over plastic clock wheels.", "Madera moderna sellada con engranajes falsos.", "看似精巧的榫卯缝隙实为雕刻机刻出的假凹槽，里面只是粘死的塑料齿轮片！"),
        ("CNC chisel grooves & white wood-glue traces inside seam", "Surcos CNC y restos de cola blanca", "内部无顺滑燕尾木隼滑道，紫光灯下接缝处露出白乳胶反光"),
        ("Zero-Clearance Rosewood Dovetails & Solid Gold Inner Ring", "Ensamblaje Perfecto y Anillo de Oro Macizo", "毫厘不差的紫檀榫卯错位滑槽与实心纯金天文内齿圈"),
        ("Doorway Clue: Dark rosewood orb showing a thin gold inner ring", "Pista: Esfera de palisandro con brillo dorado", "门缝线索：丝绒方盒里一颗紫檀圆球缝隙透出金色内环"),
        ("Locker Tag: Master Cabinetmaker Treasury #1850", "Etiqueta: Tesoro Ebanista #1850", "遗留标签：宫廷奇巧木工鲁班藏品箱 #1850"),
        ("Boxwood Puzzle Unlocking Pin Key", "Llave de Boj para Apertura", "原配细磨黄杨木微推机关解榫小棒"),
        ("Handmade Silk Cushion Display Ring", "Cojín Anular de Seda", "手工盘龙锦缎圆球防滚底座环"),
        ("Miniature Brass Gear Calipers", "Calibrador Miniatura en Latón", "袖珍黄铜齿距微距校验游标尺"),
        (256, 256, 94, 56), (176, 176, 90, 52),
    ),
    "jeweled_kaleidoscope": _extra_relic(
        "jeweled_kaleidoscope", "oddity",
        ("1872 Victorian Stained-Glass Brass Kaleidoscope", "Caleidoscopio Victoriano con Gemas (1872)", "1872 维多利亚宝石花窗棱镜万花筒"),
        ("Era: 1872 · Origin: Brewster Optical Salon, Edinburgh", "Año: 1872 · Origen: Salón Óptico Edimburgo", "年代：1872 · 产地：爱丁堡皇家光学沙龙"),
        ("Hand-engraved walnut & brass dual-wheel optical kaleidoscope filled with natural ruby, emerald & sapphire chips.", "Caleidoscopio óptico en nogal y latón con gemas auténticas.", "胡桃木配雕花黄铜双转盘万花筒，物镜舱内装有天然红蓝宝石碎粒与威尼斯彩玻璃片。"),
        ("Cardboard Toy Mirror Tube Reproduction", "Caleidoscopio de Cartón Moderno", "当代纪念馆纸筒贴金箔万花筒工艺品"),
        ("Paperboard cylinder wrapped in faux walnut vinyl containing plastic beads and aluminum mirrors.", "Tubo de cartón con cuentas de plástico y espejo común.", "端头里摇晃的是普通彩色亚克力塑料珠，内部镜面实为普通铝膜片！"),
        ("Rolled paper seam & foggy plastic acrylic confetti chips", "Junta de cartón y virutas plásticas", "紫光灯下物镜舱泛起塑料珠强烈荧光，金属底座为轻锌镀漆"),
        ("Three-Mirror First-Surface Silver Prisms & Natural Gem Cell", "Prismas de Plata Real y Celda de Gemas", "三面全表面高反镀银玻璃棱镜与油封天然宝石碎片微调转盘"),
        ("Doorway Clue: Twin stained-glass gem wheels on heavy brass stand", "Pista: Ruedas de cristal teñido y latón pesado", "门缝线索：锦布滑开露出黄铜雕花望远筒与双片彩宝转轮"),
        ("Locker Tag: Optical Salon Collection #1872", "Etiqueta: Salón Óptico #1872", "遗留标签：维多利亚皇家光学沙龙拍卖箱 #1872"),
        ("Turned Mahogany Saddle Cradle Stand", "Base Cuna de Caoba Torneada", "原装手工车制桃花心木底座托架"),
        ("Spare Glass Oil-Chamber Gem Capsule", "Cápsula Óptica de Repuesto", "备用天然石榴石油封替换透明物镜盒"),
        ("Chamfered Velvet Lens Cleaning Cloth", "Paño Antiguo de Terciopelo", "古董级绒布银边光学拭镜手帕"),
        (206, 256, 94, 54), (376, 256, 94, 56),
    ),
    "meteorite_star_medallion": _extra_relic(
        "meteorite_star_medallion", "ancient",
        ("Ancient Meteoric Iron & Gold Sunburst Medallion", "Medallón de Hierro Meteórico y Oro", "前1350年 陨铁纯金星盘坠"),
        ("Era: 1350 BC · Origin: Royal Tomb Observatory", "Año: 1350 a.C. · Origen: Colección Real", "年代：公元前1350年 · 产地：古近东王室墓藏"),
        ("Forged from meteoric iron before Iron Age smelting and set in granulated 24k gold.", "Forjado directamente de un meteorito antes de la fundición del hierro.", "早于铁器冶炼时代以天外陨铁锻制的圆盘，外镶 24K 金粒边框，表面可见天然交错星花晶纹。"),
        ("Acid-Etched Pattern Steel Museum Replica", "Copia Acero Grabada al Ácido", "现代强酸蚀刻图案不锈钢仿制胸章"),
        ("Standard nickel-steel medallion chemically etched with artificial geometric hatch lines.", "Acero níquel grabado químicamente al ácido.", "用磁铁和镍分析就能露馅：所谓陨铁花纹完全浮于浅表，毫无天然太空缓冷百万年的深层晶界。"),
        ("Shallow chemical acid etch & cast modern copper bezel glue", "Grabado ácido superficial y pegamento", "放大镜下晶纹浅如印染，金框背脊处溢出当代焊锡熔流线"),
        ("Natural Octahedrite Widmanstätten Grain & Granulated Gold", "Grano Natural Octaedrita y Oro Granulado", "天外陨石特有的交错八面体天然星花铁镍晶纹与黄金微粒焊球"),
        ("Doorway Clue: Granulated gold celestial rim framing silvery-blue iron", "Pista: Marco de oro granulado e hierro azulado", "门缝线索：雪松宝箱边缘露出一枚金粒嵌宝石星盘胸坠"),
        ("Locker Tag: Supreme Relic Clearing #1350BC", "Etiqueta: Reliquia Suprema #1350aC", "遗留标签：跨世纪古天文王室遗物保险柜"),
        ("Matching Fallen Chondrite Pebble", "Fragmento Condrita Meteorítica", "同源落星坠落带原始黑色球粒陨石标本"),
        ("Carved Lapis Lazuli Star Cabochon", "Cabujón Tallado en Lapislázuli", "原配阿富汗青金石雕纹中心星珠"),
        ("Gold-Thread Brocade Cushion Pad", "Cojín Antiguo Bordado en Oro", "古金线刺绣宫廷绒面托垫残存碎片"),
        (256, 264, 92, 56), (146, 200, 90, 52),
    ),
    "lunar_dust_canister": _extra_relic(
        "lunar_dust_canister", "space",
        ("1971 Vacuum-Sealed Lunar Regolith Canister", "Cápsula Sellada de Polvo Lunar (1971)", "1971 真空月壤样本钛罐"),
        ("Era: 1971 · Origin: Aerospace Cleanroom Archive", "Año: 1971 · Origen: Sala Limpia Espacial", "年代：1971 · 产地：深空探月工程洁净室遗档"),
        ("Machined pure titanium vacuum canister containing basalt regolith grains behind quartz glass.", "Contenedor de titanio al vacío con regolito lunar real.", "纯钛高真空密封样本罐，厚石英视窗后封存着未曾接触地球大气的暗灰色月面玄武岩尘。"),
        ("Pumice-Filled Aluminum Training Cylinder", "Cilindro Aluminio Entrenamiento con Pómez", "早期宇航员地面模拟测试加火山灰浮石罐"),
        ("Earthbound basalt dust sealed inside brushed aluminum demo canister.", "Polvo terrestre en aluminio de demostración.", "外圈居然用铝合金而非纯钛合金密封，里面的灰沙经放大颗粒圆润如地球风化砂！"),
        ("Rounded terrestrial wind-worn silica grains & aluminum flange", "Granos redondeados terrestres en aluminio", "放大镜下砂粒棱角磨圆，非零大气微陨石撞击形成的尖锐月壤微珠"),
        ("Knife-Edge Copper Vacuum Seal & Jagged Glassy Impact Dust", "Sello Cobre Cuchilla y Regolito Angular", "超高真空无氧铜刃口密封圈与微距呈熔融玻璃棱角的月尘微粒"),
        ("Doorway Clue: Titanium octagonal flange & dark grey dust behind glass", "Pista: Brida octogonal de titanio con polvo oscuro", "门缝线索：抗磁防震桶露出一座布满金螺栓的厚石英观察窗圆罐"),
        ("Locker Tag: Deep Space Sample Custody #1971", "Etiqueta: Muestra Espacial #1971", "遗留标签：深空样品保密库托管编号 #71"),
        ("Titanium Vacuum Torque Wrench", "Llave Dinamométrica de Titanio", "无尘室专用防脱落纯钛六角真空锁紧扳手"),
        ("Sapphire Optical Microscope Disk", "Disco Microscopio de Zafiro", "随罐配发蓝宝石微尘观察光学滤盘"),
        ("Zero-G Silicone Tongs Pair", "Pinzas de Muestreo Espaciales", "航天员手套适配加大环纯钛采集镊子"),
        (216, 216, 86, 56), (144, 160, 86, 52),
    ),
    "mirror_codex_leaf": _extra_relic(
        "mirror_codex_leaf", "fineart",
        ("1506 Mirror-Script Flying Machine Codex Folio", "Folio del Códice Espejo de Vuelo (1506)", "1506 文艺复兴左手镜像飞翼手稿珍页"),
        ("Era: 1506 · Origin: Florence Workshop Vault", "Año: 1506 · Origen: Archivo de Florencia", "年代：1506 · 产地：意大利佛罗伦萨"),
        ("Authentic iron-gall ink sketches of articulated ornithopter wings accompanied by backward mirror-script notes.", "Bocetos en tinta de alas mecánicas con escritura en espejo.", "文艺复兴时期的亚麻手稿残页，以铁胆墨水绘有鸟翼机械结构图，旁注左手镜像倒写文字。"),
        ("1960s Museum Facsimile Lithograph Print", "Litografía Facsímil de Museo 1960", "上世纪美术馆精印纪念铜版复刻手稿"),
        ("High-resolution offset print artificially tea-stained and framed behind UV glass.", "Impresión offset teñida artificialmente.", "放大镜下所谓墨水线条竟由细微印刷网点构成，纸纤维表面平滑发冷！"),
        ("Lithographic screen dots & flat modern chemical paper sheen", "Puntos litográficos y brillo papel químico", "放大镜下墨迹无自然羽毛渗透毛细现象，可见规则平印网点"),
        ("Corrosive Iron-Gall Ink Bite & Laid Mould Watermark Wire", "Mordida Tinta Ferrogálica y Verjura Antigua", "百年铁胆墨水微微蚀透纸背的真迹笔痕与手抄麻纸水印帘纹"),
        ("Doorway Clue: Archival leather folio with ochre vellum leaves", "Pista: Carpeta de cuero con papel ocre antiguo", "门缝线索：防潮密封夹展露两页满是飞行齿轮线稿的古老褐纸"),
        ("Locker Tag: Old Master Codex Vault #1506", "Etiqueta: Bóveda Maestros #1506", "遗留标签：跨国老牌私人珍本库托管令 #1506"),
        ("Silverpoint Metal Stylus Pencil", "Estilete de Punta de Plata", "文艺复兴大师素描专用复古纯银线笔"),
        ("Hand-Carved Magnifying Inspection Mirror", "Espejo de Inspección Tallado", "方便正读镜像古文的配套雕刻铜框小镜"),
        ("Lead-Weight Brass Folio Clamps", "Abrazaderas de Latón para Folio", "手稿展阅用纯铜铅重镇纸夹一对"),
        (134, 198, 92, 54), (316, 200, 92, 54),
    ),
    "peacock_clock_egg": _extra_relic(
        "peacock_clock_egg", "luxury",
        ("1902 Rock-Crystal & Gold Mechanical Peacock Egg", "Huevo de Cristal de Roca con Pavo Real (1902)", "1902 冬宫御制白水晶开屏金孔雀钟蛋"),
        ("Era: 1902 · Origin: Northern Capital Goldsmith Guild", "Año: 1902 · Origen: Gremio Imperial Norte", "年代：1902 · 产地：俄国圣彼得堡"),
        ("Transparent carved rock crystal ovoid housing a wind-up 24k gold peacock that fans emerald-set plumage.", "Huevo de cristal transparente con pavo real mecánico de oro.", "整块白水晶雕磨而成的卵形钟壳，内藏 24K 黄金与祖母绿机械孔雀，上链后可展开尾屏报时。"),
        ("Bohemian Leaded Glass Costume Egg", "Huevo Cristal Plomo Decorativo", "现代铅玻璃粘镶廉价绿玻璃碎水钻工艺蛋"),
        ("Split molded glass shell glued at equator holding static plated brass bird.", "Vidrio moldeado partido con ave fija.", "把蛋壳合缝仔细照一照就能发现胶水溢出痕，而且水晶体内完全不见天然棉絮冰裂与时钟主发条盒！"),
        ("Equatorial epoxy glue ring & dead static crystal beads", "Anillo de pegamento en ecuador e imitación", "接缝藏胶且孔雀尾羽是焊死的铁皮，内部毫无机械擒纵轮组"),
        ("Natural Rock-Crystal Needle Veils & Enamel Plume Joints", "Vetas Cristal de Roca y Bisagras Esmalte", "纯天然水晶内部丝状微晶絮纹与孔雀每片尾羽独立铰链工艺"),
        ("Doorway Clue: Carved rock-crystal egg nested in an emerald case", "Pista: Huevo de cristal tallado en estuche esmeralda", "门缝线索：深绿绒宝匣中心透出水晶卵壳与翡翠光泽"),
        ("Locker Tag: Imperial Treasury Private Claim #1902", "Etiqueta: Tesoro Imperial #1902", "遗留标签：冬宫流散皇室绝品秘密委托箱"),
        ("Rose-Cut Diamond Key Brooch", "Broche Llave con Diamante", "原配玫瑰切割小钻饰黄金报时拨针钥匙"),
        ("Guilloche Pearl Ring Base Stand", "Base de Anillo Perlas y Oro", "镶小天然珍珠的紫金四爪卵壳托圈"),
        ("Crimson Morocco Palace Case", "Estuche Marroquí Real", "百年小牛皮烫花原厂带锁宫廷宝匣"),
        (216, 216, 86, 56), (176, 174, 88, 52),
    ),
    "mars_stereo_cam": _extra_relic(
        "mars_stereo_cam", "space",
        ("1997 Mars Lander Stereo Mast-Camera Spare", "Cámara Estéreo Marciana de Reserva 1997", "1997 火星车双目相机备机"),
        ("Era: 1997 · Origin: Deep Space Vision Lab", "Año: 1997 · Origen: Laboratorio Visión Espacial", "年代：1997 · 产地：行星际深空光学工程组"),
        ("Twin radiation-hardened titanium optical cameras built as the ground spare for the first Mars rover panoramas.", "Doble cámara óptica espacial de titanio idéntica a la de Marte.", "两颗防辐射纯钛广角光学镜头，曾作为火星着陆器地面同步测试备机使用。"),
        ("Painted Aluminum Studio Props Rig", "Maqueta Aluminio de Estudio Cine", "好莱坞火星题材剧组铝合金木头改造拍摄模型"),
        ("Twin security-camera lenses screwed inside machined foam-core housing.", "Lentes comunes en carcasa cinematográfica.", "外壳看似航天级涂白漆，拆看插头竟是普通监视器 BNC 同轴线！"),
        ("Common commercial glass lens threads & missing aero harness", "Rosca comercial común sin cableado espacial", "镜筒内部无特殊防赤铁尘磁铁圈与航天温控加热陶瓷环"),
        ("Dust-Magnet Titanium Bezel & Aerospace Gold Umbilical Socket", "Bisel Anti-Polvo y Conector Espacial Oro", "独家防氧化铁吸附磁环与航天纯金伞状通信接口"),
        ("Doorway Clue: Cleanroom thermal box housing twin matte titanium optics", "Pista: Caja térmica con doble óptica espacial", "门缝线索：恒温洁净航空桶里卧着一架双目白钛镜头模组"),
        ("Locker Tag: Planetary Rover Engineering Lot #97", "Etiqueta: Ingeniería Planetaria #97", "遗留标签：深空探测工程大学科研资产拍卖品 #97"),
        ("Martian Chromatic Color Calibration Sundial", "Reloj Solar Calibración Cromática", "著名的火星彩色标靶校准小日晷工程试样"),
        ("Gold-Coated Optical Sapphire Filter Pair", "Filtros Ópticos Dorados de Zafiro", "原装防强太阳辐射镀金红外滤色片一对"),
        ("Aerogel Insulation Sample Tile", "Placa Aislante de Aerogel", "航天级极轻透明气凝胶绝热测试块"),
        (228, 224, 92, 54), (112, 214, 92, 52),
    ),
    "platonic_orrery": _extra_relic(
        "platonic_orrery", "luxury",
        ("1612 Imperial Nested Platonic Celestial Sphere", "Esfera Platónica Celestial de Oro 1612", "1612 柏拉图多面体纯金天体仪"),
        ("Era: 1612 · Origin: Prague Imperial Kunstkammer", "Año: 1612 · Origen: Kunstkammer Praga", "年代：1612 · 产地：布拉格皇家奇珍室"),
        ("Solid 24k gold zodiac rings nesting faceted polyhedral orbs uniting Renaissance astronomy and sacred math.", "Anillos zodiacales en oro macizo anidando poliedros sagrados.", "24K 实心纯金黄道十二宫浑天圈层层相套，内部托起象征古典天文学比例的正多面体星环。"),
        ("Brass Tourist Desk Globe Reproduction", "Globo Decorativo de Latón Moderno", "现代家居店售卖的空心镀铜地球仪"),
        ("Spun-brass hollow rings soldered poorly around dyed blue agate bead.", "Anillos huecos de latón sobre ágata teñida.", "圈环一捏轻微变形，所谓实心黄金不过是薄黄铜片涂电泳金漆，转轴生涩卡顿！"),
        ("Lead-tin modern solder blobs & electroplated brass tarnish", "Soldadura plomo moderna y latón bañado", "星环焊点发暗显出现代锡铅疤痕，星座刻槽浅滑如机印"),
        ("24k Fire-Gilt Engraved Zodiac Glyphs & Hidden Gear Escapement", "Zodiaco Grabado al Fuego y Escape Oculto", "真品水银鎏金极锐手工錾刀黄道刻符与核心内藏微发条擒纵齿列"),
        ("Doorway Clue: Nested golden planetary rings resting inside an ebony box", "Pista: Anillos planetarios dorados en caja de ébano", "门缝线索：铁杉宝箱开启后露出层层相套的纯金天球仪"),
        ("Locker Tag: Kunstkammer Private Estate #1612", "Etiqueta: Colección Real Praga #1612", "遗留标签：中欧古王室秘密珍宝库终极拍号 #1612"),
        ("Carved Boxwood Zodiac Tuning Key", "Llave de Boj para Esfera", "黄杨木雕星座微调小扳手与发条钥匙"),
        ("Lapis Celestial Star Chart Disk", "Disco Estelar de Lapislázuli", "阿富汗青金石镶金星座对照基座底盘"),
        ("Vellum Astrological Gear Chart", "Pergamino de Engranajes Astronómicos", "当年钟表师计算行星齿比的羊皮纸手绘算稿"),
        (216, 216, 92, 56), (168, 166, 94, 54),
    ),
}

PROVENANCE_AFFIXES = {
    "standard_issue": {
        "id": "standard_issue",
        "mult": 1.0,
        "weight": 0.34,
        "minChapter": 0,
        "xpBonus": 0,
        "grantsChip": False,
        "buyerBias": None,
        "label": {"en": "Unmarked Vintage Lot", "es": "Lote Vintage Estándar", "zh": "无落款常规藏品"},
        "note": {"en": "Clean provenance with no special estate marks.", "es": "Procedencia limpia sin marcas de colección.", "zh": "出身清白但未见名家背书，全看修护成色说话。"},
    },
    "estate_crest": {
        "id": "estate_crest",
        "mult": 1.42,
        "weight": 0.14,
        "minChapter": 0,
        "xpBonus": 20,
        "grantsChip": True,
        "buyerBias": None,
        "label": {"en": "Noble Estate Wax Crest", "es": "Escudo de Lacre Nobiliario", "zh": "名门庄园火漆家徽"},
        "note": {"en": "Wax heraldic seal boosts base provenance valuation by +42%.", "es": "El sello heráldico eleva la tasación base un +42%.", "zh": "暗藏家族庄园火漆纹章，基准估值直接跃升 42%。"},
    },
    "prototype_serial": {
        "id": "prototype_serial",
        "mult": 1.68,
        "weight": 0.10,
        "minChapter": 1,
        "xpBonus": 30,
        "grantsChip": True,
        "buyerBias": "arthur",
        "label": {"en": "Pre-Series #003 Stamp", "es": "Sello Prototipo #003", "zh": "试制原型编号 #003"},
        "note": {"en": "Pre-production serial number! Collectors pay +68% for this rarity.", "es": "Serie prototipo previa a producción (+68%).", "zh": "量产前内部试验 003 号试作品！估值暴涨 +68%。"},
    },
    "master_signed": {
        "id": "master_signed",
        "mult": 1.55,
        "weight": 0.10,
        "minChapter": 0,
        "xpBonus": 25,
        "grantsChip": True,
        "buyerBias": "victoria",
        "label": {"en": "Artisan Signed Plate", "es": "Placa Firmada por Maestro", "zh": "大师亲笔铭牌签押"},
        "note": {"en": "Engraved workshop signature uncovered during deep clean (+55%).", "es": "Firma original revelada bajo la pátina (+55%).", "zh": "洗净氧化层后显出工匠亲签刻字，身价上涨 +55%。"},
    },
    "museum_archive": {
        "id": "museum_archive",
        "mult": 1.48,
        "weight": 0.08,
        "minChapter": 2,
        "xpBonus": 40,
        "grantsChip": True,
        "buyerBias": "helena",
        "label": {"en": "1952 Exhibition Tag", "es": "Etiqueta de Museo 1952", "zh": "馆藏老编目纸签"},
        "note": {"en": "Archived exhibition provenance adds +48% value & bonus Reputation XP.", "es": "Registro de exhibición añade +48% de valor y fama.", "zh": "曾入公立展馆借展的铁证！身价 +48% 且额外暴涨声望经验。"},
    },
    "expedition_tag": {
        "id": "expedition_tag",
        "mult": 1.36,
        "weight": 0.08,
        "minChapter": 1,
        "xpBonus": 20,
        "grantsChip": True,
        "buyerBias": None,
        "label": {"en": "Expedition Field Brass Tag", "es": "Placa de Expedición", "zh": "远征科考随行铜牌"},
        "note": {"en": "Surviving voyage inventory tag grants +36% historical story bonus.", "es": "Etiqueta de travesía añade +36% de historia.", "zh": "传奇科考船队随行吊牌，自带 +36% 历史故事溢价。"},
    },
    "rare_misstrike": {
        "id": "rare_misstrike",
        "mult": 1.95,
        "weight": 0.05,
        "minChapter": 2,
        "xpBonus": 45,
        "grantsChip": True,
        "buyerBias": None,
        "label": {"en": "Double-Die Error Mark", "es": "Error de Acuñación Raro", "zh": "绝版错版叠打印记"},
        "note": {"en": "Famous factory misstrike! Nearly doubles collector appraisal (1.95x).", "es": "¡Error de fábrica célebre! Casi duplica la tasación.", "zh": "罕见的原厂错版重打标记，藏家追捧（1.95x）。"},
    },
    "amateur_patch": {
        "id": "amateur_patch",
        "mult": 0.88,
        "fixedMult": 1.34,
        "weight": 0.06,
        "minChapter": 1,
        "xpBonus": 25,
        "grantsChip": True,
        "buyerBias": None,
        "label": {"en": "Sloppy Old Glue Repair", "es": "Reparación Chapucera Antigua", "zh": "前人拙劣补胶暗病"},
        "note": {"en": "Starts at -12%, but completing Micro-Surgery reverses it to +34%!", "es": "Empieza en -12%, pero tu Microcirugía lo revierte a +34%.", "zh": "原本遭老店主拙劣修补折价 -12%，但只要亲手完成精修反而翻升至 +34%！"},
    },
    "grey_provenance": {
        "id": "grey_provenance",
        "mult": 1.15,
        "weight": 0.05,
        "minChapter": 2,
        "xpBonus": 10,
        "grantsChip": True,
        "buyerBias": "raven",
        "label": {"en": "Filed-Off Syndicate Serial", "es": "Número de Serie Limado", "zh": "被磨平的神秘暗线编号"},
        "note": {"en": "Museum Curator distrusts grey papers (-18%), but Shadow Broker pays +52%!", "es": "La curadora desconfía (-18%), ¡pero el mercado gris paga +52%!", "zh": "白道馆长嫌出身不明砍价，但前店神秘地下经纪【鸦先生】却愿出 +52% 高价横扫！"},
    },
    "eccentric_tycoon": {
        "id": "eccentric_tycoon",
        "mult": 1.72,
        "weight": 0.06,
        "minChapter": 2,
        "xpBonus": 35,
        "grantsChip": True,
        "buyerBias": "victoria",
        "label": {"en": "Reclusive Inventor's Vault Lot", "es": "Colección Secreta de Inventor", "zh": "隐世发明家秘藏 (+72%)"},
        "note": {"en": "From a reclusive horologist's private vault—drives collector bids up +72%!", "es": "Procedencia de bóveda secreta que dispara el interés un +72%.", "zh": "出自隐世钟表发明家的私人库房，藏家愿出 +72% 溢价。"},
    },
    "heist_recovery": {
        "id": "heist_recovery",
        "mult": 1.85,
        "weight": 0.04,
        "minChapter": 4,
        "xpBonus": 50,
        "grantsChip": True,
        "buyerBias": "raven",
        "label": {"en": "Unclaimed Cold-Case Vault Recovery", "es": "Botín Recuperado de Caso Sin Resolver", "zh": "陈年失窃档案重现 (+85%)"},
        "note": {"en": "Long-lost heirloom missing for decades—fetches 1.85x headline value!", "es": "Pieza desaparecida durante décadas; multiplica su valor x1.85.", "zh": "失踪数十年的档案失物重现市场，估值提升至 1.85 倍。"},
    },
    "cinema_hero_prop": {
        "id": "cinema_hero_prop",
        "mult": 1.62,
        "weight": 0.06,
        "minChapter": 1,
        "xpBonus": 30,
        "grantsChip": True,
        "buyerBias": "marcus",
        "label": {"en": "Verified Classic Screen Hero-Piece", "es": "Pieza Original de Rodaje Clásico", "zh": "影史经典实拍认证英雄道具 (+62%)"},
        "note": {"en": "Confirmed close-up film provenance triples Prop Dealer Marcus's enthusiasm (+62%)!", "es": "Procedencia cinematográfica verificada entusiasma a Marcus (+62%).", "zh": "经手查证曾出现在大银幕特写镜头中的真家伙，全场估值劲升 +62%！"},
    },
}

HIDDEN_CACHES = {
    "cipher_ledger": {
        "id": "cipher_ledger",
        "texture": "assets/v2/cache_cipher_ledger.webp",
        "bonusRatio": 0.34,
        "title": {"en": "Micro-Coded Leather Ledger", "es": "Libro Cifrado Oculto", "zh": "暗格夹层密码账本"},
        "desc": {"en": "Tucked behind the false backing plate!", "es": "¡Escondido detrás de la tapa falsa!", "zh": "撬开背板精修时掉出半本发黄加密老账本！"},
    },
    "bullion_coin": {
        "id": "bullion_coin",
        "texture": "assets/v2/cache_bullion_coin.webp",
        "bonusRatio": 0.42,
        "title": {"en": "Forgotten Gold Sovereign Coin", "es": "Moneda de Oro Olvidada", "zh": "夹缝遗落古金币"},
        "desc": {"en": "Rattled loose from the hollow pedestal cavity!", "es": "¡Sonó dentro de la cavidad hueca!", "zh": "点油清理空腔时滚出一枚货真价实的旧金币！"},
    },
    "microfilm_capsule": {
        "id": "microfilm_capsule",
        "texture": "assets/v2/cache_microfilm_capsule.webp",
        "bonusRatio": 0.30,
        "title": {"en": "Brass Microfilm Blueprint Capsule", "es": "Cápsula de Microfilme de Latón", "zh": "微型胶卷密封黄铜管"},
        "desc": {"en": "Sealed neatly inside the lower chassis seam!", "es": "¡Sellada dentro del chasis inferior!", "zh": "补焊清理底盘接缝时发现原装图纸缩微胶卷管！"},
    },
    "wax_signet": {
        "id": "wax_signet",
        "texture": "assets/v2/cache_wax_signet.webp",
        "bonusRatio": 0.36,
        "title": {"en": "Heraldic Gold Wax Signet Ring", "es": "Sello Anular Heráldico", "zh": "贵族纹章火漆印章"},
        "desc": {"en": "Concealed beneath old varnish beside the mounting lug!", "es": "¡Oculto bajo el barniz junto al marco!", "zh": "拭去陈年老清漆后从木框卡槽跌出的配套印章！"},
    },
    "meteor_shard": {
        "id": "meteor_shard",
        "texture": "assets/v2/cache_meteor_shard.webp",
        "bonusRatio": 0.44,
        "title": {"en": "Gemstone Olivine Meteorite Slice", "es": "Fragmento de Meteorito Palasita", "zh": "伴生橄榄陨铁星石碎片"},
        "desc": {"en": "Rattled out from inside the padded inner lining!", "es": "¡Salió del forro interior acolchado!", "zh": "揭开衬垫夹缝时掉出一块闪烁翠绿橄榄石晶的太空陨石片！"},
    },
    "silk_cipher_scroll": {
        "id": "silk_cipher_scroll",
        "texture": "assets/v2/cache_silk_cipher_scroll.webp",
        "bonusRatio": 0.38,
        "title": {"en": "Vintage Mulberry-Silk Cipher Scroll", "es": "Pergamino de Seda Cifrado", "zh": "复古桑蚕丝暗纹密卷"},
        "desc": {"en": "Sewn inside the false satin seam under 2.5x inspection!", "es": "¡Cosido dentro de la costura oculta!", "zh": "清理缝隙时挑出一段缀满精密几何暗码图纹的老桑蚕丝卷轴！"},
    },
}

AUCTION_MUTATORS = {
    "standard": {
        "id": "standard",
        "weight": 0.46,
        "minChapter": 0,
        "label": {"en": "Standard Yard Rules", "es": "Subasta Estándar", "zh": "常规拍场规则"},
        "desc": {"en": "Normal beam radius & 15s hammer clock.", "es": "Linterna normal y reloj de 15s.", "zh": "标准手电视野与 15 秒标准落槌节奏。"},
    },
    "blackout": {
        "id": "blackout",
        "weight": 0.16,
        "minChapter": 1,
        "label": {"en": "Power-Outage Vault (-12% Rebate)", "es": "Bóveda Sin Luz (-12%)", "zh": "断电暗仓（拍中返佣 12%）"},
        "desc": {"en": "Narrow flashlight cone, but Yard credits 12% of winning bid!", "es": "Haz reducido, pero reembolsa 12% al ganar.", "zh": "手电筒电量受限光束收窄，但成功吃仓后返还 12% 拍费！"},
    },
    "fast_gavel": {
        "id": "fast_gavel",
        "weight": 0.15,
        "minChapter": 1,
        "label": {"en": "Blitz Gavel (9s · 1.8x Scrap)", "es": "Mazo Rápido (9s · 1.8x Chatarra)", "zh": "闪电快槌（9秒倒计时 · 废铁 1.8x）"},
        "desc": {"en": "9-second rapid clock and 1.8x salvage bonus under the tarp.", "es": "Reloj de 9s y chatarra multiplicada x1.8.", "zh": "9 秒超快节奏落槌，帆布下清运废品额外翻 1.8 倍变现！"},
    },
    "estate_sealed": {
        "id": "estate_sealed",
        "weight": 0.12,
        "minChapter": 2,
        "label": {"en": "VIP Estate Lot (+Sleeper Odds)", "es": "Lote VIP (+Prob. Joya)", "zh": "遗产封存精仓（必出捡漏/传世货）"},
        "desc": {"en": "Rivals bid fiercer, yet genuine items roll Sleeper or Mythic.", "es": "Rivales más duros, pero las piezas auténticas garantizan joya rara.", "zh": "对手预算更凶猛，但只要开出真品必定为罕见捡漏或传世大漏！"},
    },
    "double_haul": {
        "id": "double_haul",
        "weight": 0.11,
        "minChapter": 0,
        "label": {"en": "Stacked Side-Crate Bonus", "es": "Caja Lateral Extra", "zh": "双拼连环仓（必爆暗格附赠品）"},
        "desc": {"en": "Includes an extra intact secondary item upon winning the bay.", "es": "Incluye un objeto secundario extra al ganar.", "zh": "货架后藏有第二件完整小古玩，掀开帆布立享双倍收获！"},
    },
}

COMMISSION_TEMPLATES = [
    {
        "id": "mat_mechanical",
        "kind": "material_sale",
        "targetFamily": "mechanical",
        "targetCount": 2,
        "minGrade": "B",
        "minChapter": 0,
        "rewardCashMult": 1.45,
        "rewardSeals": 1,
        "title": {"en": "Horology & Precision Mechanics", "es": "Mecánica de Precisión", "zh": "精密机械定向急单"},
        "desc": {"en": "Sell 2 genuine Mechanical relics at Grade B+.", "es": "Vende 2 reliquias mecánicas auténticas de grado B+.", "zh": "向柜台售出 2 件 B 级以上【精密机械】认证真品。"},
    },
    {
        "id": "mat_ceramic_jade",
        "kind": "material_sale",
        "targetFamily": "ceramic_jade",
        "targetCount": 2,
        "minGrade": "A",
        "minChapter": 1,
        "rewardCashMult": 1.65,
        "rewardSeals": 2,
        "title": {"en": "Museum Porcelain & Jade Request", "es": "Porcelana y Jade de Museo", "zh": "馆长急收瓷玉御窑器"},
        "desc": {"en": "Deliver 2 genuine Ceramic/Jade relics at Grade A+.", "es": "Entrega 2 piezas auténticas de cerámica o jade de grado A+.", "zh": "精修并售出 2 件 A 级以上【陶瓷玉器】真品。"},
    },
    {
        "id": "mat_canvas_wood",
        "kind": "material_sale",
        "targetFamily": "canvas_wood",
        "targetCount": 2,
        "minGrade": "B",
        "minChapter": 0,
        "rewardCashMult": 1.50,
        "rewardSeals": 1,
        "title": {"en": "Fine Woodwork & Canvas Restorer", "es": "Artesanía y Lienzos", "zh": "传世木雕书画修复单"},
        "desc": {"en": "Sell or display 2 genuine Canvas/Wood pieces at Grade B+.", "es": "Vende o expón 2 obras auténticas de madera o lienzo de grado B+.", "zh": "成功修复并成交或入馆 2 件 B 级以上【书画木作】真品。"},
    },
    {
        "id": "mat_electronics",
        "kind": "material_sale",
        "targetFamily": "electronics",
        "targetCount": 2,
        "minGrade": "B",
        "minChapter": 0,
        "rewardCashMult": 1.45,
        "rewardSeals": 1,
        "title": {"en": "Retro Signal Hardware Hunter", "es": "Cazador de Electrónica Retro", "zh": "复古电子仪器寻宝单"},
        "desc": {"en": "Power on & sell 2 genuine Electronics units at Grade B+.", "es": "Enciende y vende 2 equipos electrónicos auténticos de grado B+.", "zh": "点亮并成交 2 件 B 级以上【复古电子】真品。"},
    },
    {
        "id": "zero_scratch",
        "kind": "zero_scratch",
        "targetCount": 2,
        "minGrade": "A",
        "minChapter": 0,
        "rewardCashMult": 1.75,
        "rewardSeals": 2,
        "title": {"en": "Zero-Scratch Archival Standard", "es": "Estándar Cero Arañazos", "zh": "无痕零损伤大师委托"},
        "desc": {"en": "Finish & sell 2 genuine relics with 0 scratches and Grade A+.", "es": "Vende 2 piezas auténticas de grado A+ con 0 arañazos.", "zh": "连续达成 2 件【0 划伤 + A 级以上】真品完美交货。"},
    },
    {
        "id": "honest_replica",
        "kind": "honest_replica",
        "targetCount": 1,
        "minGrade": "C",
        "minChapter": 0,
        "rewardCashMult": 1.35,
        "rewardSeals": 1,
        "title": {"en": "Film Studio Honest Prop Scout", "es": "Atrezzo Honesto para Cine", "zh": "剧组急购高仿教学道具"},
        "desc": {"en": "Spot a counterfeit, stamp Replica honestly & sell cleanly.", "es": "Detecta una falsificación, séllala como Réplica y véndela.", "zh": "识别一件高仿赝品，诚实盖【仿品章】后卖给道具商。"},
    },
    {
        "id": "bluff_hunter",
        "kind": "bluff_trap",
        "targetCount": 1,
        "minGrade": "D",
        "minChapter": 0,
        "rewardCashMult": 1.30,
        "rewardSeals": 1,
        "title": {"en": "Outsmart the Speculator", "es": "Trampa al Especulador", "zh": "设局钓鱼反杀行家单"},
        "desc": {"en": "Pass while a rival holds the top bid on a suspect locker.", "es": "Pasa cuando un rival lidere un lote sospechoso.", "zh": "在拍场识破对手诈唬或问题仓，成功弃拍赚取止损赏金。"},
    },
]


def _build_field_guide(relic: dict, family: str) -> dict:
    stamp = relic["stampName"]
    flaw = relic["fakeFlaw"]
    family_tip = {
        "mechanical": {
            "en": "Check forged or stamped metal joints under 2.5x magnification.",
            "es": "Revisa juntas metálicas y grabados bajo lupa 2.5x.",
            "zh": "使用 2.5 倍放大镜查验金属锻压铭文或结构接缝。",
        },
        "ceramic_jade": {
            "en": "Inspect glaze/mineral luster and recessed seal calligraphy with UV.",
            "es": "Inspecciona el esmalte y el sello bajo lupa y luz UV.",
            "zh": "切换放大镜与紫光灯观察釉面光泽与暗刻款识。",
        },
        "canvas_wood": {
            "en": "Examine natural pigment/carving lines vs chemical aging under UV.",
            "es": "Compara pigmento y talla natural frente a resina bajo luz UV.",
            "zh": "在紫光灯下排查现代树脂荧光反应或喷绘网点。",
        },
        "electronics": {
            "en": "Check period solder joints, serial plate & housing seams.",
            "es": "Verifica soldaduras de época, placa de serie y uniones.",
            "zh": "检查老式焊点工艺、原厂铭牌与外壳接缝。",
        },
    }[family]

    return {
        "authenticRule": {
            "en": f"Look for: {stamp['en']}. {family_tip['en']}",
            "es": f"Clave auténtica: {stamp['es']}. {family_tip['es']}",
            "zh": f"真品特征：{stamp['zh']}。{family_tip['zh']}",
        },
        "replicaRule": {
            "en": f"Red flag: {flaw['en']}.",
            "es": f"Señal de alerta: {flaw['es']}.",
            "zh": f"常见破绽：{flaw['zh']}。",
        },
    }


def _build_auction_clues(key: str, relic: dict, family: str) -> dict:
    idx = sum(ord(c) * (i + 1) for i, c in enumerate(key))
    door = relic["clueDoors"]
    tag = relic["clueTags"]

    crate_authentic_pools = {
        "mechanical": [
            {
                "en": "Heavy oiled timber crate; dull brass hardware under the canvas.",
                "es": "Caja pesada de madera aceitada; herrajes de latón bajo la lona.",
                "zh": "油纸木箱分量沉手，帆布下露出暗哑铜件。",
            },
            {
                "en": "Dense wooden case with dovetail corners and faint machine-oil scent.",
                "es": "Caja de madera con esquinas en cola de milano y olor a aceite.",
                "zh": "燕尾榫厚木箱，缝隙飘出陈年机油气味。",
            },
            {
                "en": "Reinforced crate bolted with slotted iron screws and waxed twine.",
                "es": "Caja reforzada con tornillos ranurados de hierro y cordel encerado.",
                "zh": "旧一字铁钉加固的木箱，麻绳打着老式蜡结。",
            },
            {
                "en": "Padded transit box; solid mechanical heft shifts slowly inside.",
                "es": "Caja de transporte acolchada; el peso interior apenas cede al moverla.",
                "zh": "衬垫运输箱手感压手，内里机件重心极稳。",
            },
        ],
        "ceramic_jade": [
            {
                "en": "Straw-packed export crate; cool glazed rim visible through the slats.",
                "es": "Caja de exportación con paja; se asoma un borde esmaltado frío.",
                "zh": "稻草防震老木箱，木条缝间可见温润釉面。",
            },
            {
                "en": "Silk-lined cedar box resting heavy on its base; dry wood aroma.",
                "es": "Caja de cedro forrada en seda, pesada en la base.",
                "zh": "旧锦缎衬里的楠木匣，底盘沉实稳重。",
            },
            {
                "en": "Tightly lashed camphor crate cushioned with aged rice paper.",
                "es": "Arcón de alcanfor atado con fuerza y acolchado con papel viejo.",
                "zh": "樟木箱绑扎紧实，夹层垫着发黄老棉纸。",
            },
            {
                "en": "Double-walled shipping crate; dense mineral chill radiates from inside.",
                "es": "Caja de doble pared; se percibe un interior mineral denso y frío.",
                "zh": "双层护壁旧箱，凑近透出玉石瓷器的清凉质感。",
            },
        ],
        "canvas_wood": [
            {
                "en": "Sealed timber crate; faint scent of old cedar and linseed oil.",
                "es": "Caja sellada de madera; ligero olor a cedro viejo y linaza.",
                "zh": "密封红木框箱，隐约闻到老木与亚麻籽油气味。",
            },
            {
                "en": "Felt-padded art crate with aged linen backing visible at one corner.",
                "es": "Caja de arte acolchada; se distingue lino envejecido en una esquina.",
                "zh": "毛毡护角画箱，一角露出泛黄老亚麻衬布。",
            },
            {
                "en": "Bespoke hardwood case joined with wooden pegs and tarnished latches.",
                "es": "Estuche de madera noble unido con clavijas y cierres oscurecidos.",
                "zh": "木销榫接的硬木专箱，铜扣已自然发黑。",
            },
            {
                "en": "Climate-wrapped timber frame; darkened wax cord along the lid.",
                "es": "Marco de madera protegido; cordón de lacre oscurecido en la tapa.",
                "zh": "防潮旧木框包装，盖沿留着发暗的老封蜡绳。",
            },
        ],
        "electronics": [
            {
                "en": "Anti-static foam crate; heavy iron transformer shifts near the base.",
                "es": "Caja con espuma antiestática; peso sólido de transformador al fondo.",
                "zh": "防静电泡沫箱，箱底沉重如带老式变压器。",
            },
            {
                "en": "Bench-tested lab case with yellowed poly wrap and braided cabling.",
                "es": "Maletín de laboratorio con plástico amarillento y cables trenzados.",
                "zh": "仪器老箱内垫发黄防尘袋，可见旧编织线束。",
            },
            {
                "en": "Metal flight case with worn foam cutouts and stamped asset plate.",
                "es": "Maleta metálica con espuma gastada y placa de inventario troquelada.",
                "zh": "金属机箱内衬泡沫发黄，侧面铆着旧资产铭牌。",
            },
            {
                "en": "Heavy insulated chassis carton; faint smell of vintage rosin flux.",
                "es": "Caja aislante pesada; ligero olor a resina de soldadura antigua.",
                "zh": "厚重防震纸箱，细闻有老松香助焊剂气味。",
            },
        ],
    }

    crate_counterfeit_pools = {
        "mechanical": [
            {
                "en": "Crate shifts too easily; bright zinc screws hold the back panel.",
                "es": "La caja cede demasiado fácil; tornillos brillantes de zinc atrás.",
                "zh": "木箱轻飘易晃，背板拧着亮闪闪的现代镀锌螺丝。",
            },
            {
                "en": "Fresh spray-lacquer odor clings to the burlap wrap.",
                "es": "Un olor a laca en aerosol recién aplicada se pega a la arpillera.",
                "zh": "旧麻布缝里透出一股刺鼻的新喷漆味。",
            },
            {
                "en": "Thin plywood crate; metallic rattle sounds hollow and tinny.",
                "es": "Caja de contrachapado fino; el ruido metálico suena a lata.",
                "zh": "薄胶合板木箱，晃动时里头传出单薄铁皮声。",
            },
        ],
        "ceramic_jade": [
            {
                "en": "Slightly warped lid; sweet epoxy resin scent near the wax seal.",
                "es": "Tapa algo combada; ligero olor dulce a resina cerca del precinto.",
                "zh": "箱盖略微轻飘，封蜡边闻得到淡淡现代树脂味。",
            },
            {
                "en": "Modern bubble wrap tucked carelessly beneath decorative straw.",
                "es": "Plástico de burbujas moderno asomando bajo la paja.",
                "zh": "防震稻草底下不小心露出一角现代气泡膜。",
            },
            {
                "en": "Packing foam shavings cling to a suspiciously glossy rim.",
                "es": "Virutas de espuma blanca pegadas a un borde demasiado brillante.",
                "zh": "箱沿沾着白色泡沫碎屑，器表釉光显得浮亮。",
            },
        ],
        "canvas_wood": [
            {
                "en": "Strong chemical stain smell; shiny steel staples along the frame.",
                "es": "Olor fuerte a tinte químico; grapas de acero brillantes en el marco.",
                "zh": "框边飘出刺鼻染色剂味，背面钉着亮锃锃的钢订书钉。",
            },
            {
                "en": "Plywood crate smells of fresh sawdust despite heavy surface dust.",
                "es": "Pese al polvo exterior, la caja huele a serrín recién cortado.",
                "zh": "表面积灰很厚，凑近却能闻到新锯木屑味。",
            },
            {
                "en": "Uniformly distressed burlap with crisp modern barcode sticker inside.",
                "es": "Arpillera envejecida de forma uniforme con una pegatina moderna dentro.",
                "zh": "旧麻布做旧太均匀，折角里黏着半张现代条码贴纸。",
            },
        ],
        "electronics": [
            {
                "en": "Light corrugated carton; crisp polybag crinkles under old dust.",
                "es": "Cartón ligero; cruje una bolsa de plástico nueva bajo el polvo.",
                "zh": "纸箱分量偏轻，浮灰底下垫着哗啦响的新塑料袋。",
            },
            {
                "en": "Harsh modern solder-mask smell; zip-ties bundle the loose cables.",
                "es": "Olor a placa moderna; cables atados con bridas de plástico.",
                "zh": "箱里飘出新电路板味，线束竟用现代尼龙扎带捆着。",
            },
            {
                "en": "Lightweight casing with clean molded foam inserts inside.",
                "es": "Carcasa ligera encajada en moldes de espuma nuevos.",
                "zh": "机壳分量单薄，里头是崭新开模的白色泡沫托。",
            },
        ],
    }

    tag_anomalies = [
        ("ink smudged along the margin", "tinta corrida en el borde", "边角字迹略有晕染"),
        ("stamp ink looks unusually fresh", "la tinta del sello parece muy reciente", "印泥色泽偏鲜新"),
        ("perforated edge looks machine-cut", "borde perforado demasiado uniforme", "边缘齿孔整齐如机裁"),
        ("uneven tea-stain streaks on the corners", "manchas de té irregulares en las esquinas", "四角留有刻意茶渍做旧痕"),
        ("modern ballpoint number scribbled below", "número en bolígrafo moderno debajo", "下方有圆珠笔补写编号"),
        ("glossy self-adhesive backing peeking out", "asoma un reverso autoadhesivo brillante", "背面露出光面不干胶底纸"),
        ("date numerals slightly misaligned", "dígitos de la fecha algo desalineados", "年份数字略显错位"),
        ("paper feels crisp and overly bleached", "papel rígido y demasiado blanqueado", "纸质挺括且底色过白"),
    ]

    empty_sets = [
        [
            {"en": "Dusty shelving; crate straps already unbuckled.", "es": "Estantes polvorientos; las correas ya están sueltas.", "zh": "货架积灰很厚，木箱绑带早已松开。"},
            {"en": "Hollow thud when nudged; torn twine and loose packing straw.", "es": "Suena hueco al moverlo; cuerda rota y paja suelta.", "zh": "货箱轮廓单薄，地面散落撕开的麻绳与干草。"},
            {"en": "Faded transit slip dated years ago, marked 'Cleared'.", "es": "Albarán descolorido de hace años con sello de 'Retirado'.", "zh": "泛黄旧转运单据，盖着模糊的清仓章。"},
        ],
        [
            {"en": "Dragged floor marks leading straight out to the roller door.", "es": "Marcas de arrastre en el suelo hacia la persiana.", "zh": "地面留着一路拖往卷帘门外的重物划痕。"},
            {"en": "Collapsed cardboard dividers and a lone bent padlock hasp.", "es": "Cartones aplastados y un cerrojo doblado.", "zh": "散落的塌陷纸隔板旁，只剩一只歪斜的旧搭扣。"},
            {"en": "Torn inventory stub listing only household sundries.", "es": "Talón rasgado que solo lista enseres domésticos.", "zh": "残缺的清点存根，上面只登记了日常杂物。"},
        ],
        [
            {"en": "Pushed-aside tarp revealing stacked milk crates and tangled wire.", "es": "Lona apartada que deja ver cajas de plástico y cables sueltos.", "zh": "掀开半边的帆布下只见杂乱塑料筐和缠绕旧电线。"},
            {"en": "Light wooden chest tilts easily with a single tap.", "es": "El baúl de madera cede con un ligero toque.", "zh": "木箱轻飘飘的，轻轻一碰就晃动。"},
            {"en": "Old auction sticker peeled halfway off the side rail.", "es": "Vieja pegatina de subasta medio arrancada del lateral.", "zh": "侧面旧拍场贴纸已被撕去一半。"},
        ],
        [
            {"en": "Cobwebs stretch unbroken across an almost bare rear rack.", "es": "Telarañas intactas cubren la estantería trasera casi despejada.", "zh": "后排货架布满完整蛛网，架面上没什么大件。"},
            {"en": "Rattling tin box of loose washers, rags, and old newsprint.", "es": "Caja metálica con arandelas sueltas, trapos y periódicos viejos.", "zh": "铁盒里晃动着零散垫片、旧抹布和发黄报纸。"},
            {"en": "Storage receipt stamped 'Partial Removal' two winters back.", "es": "Recibo sellado como 'Retirada parcial' hace dos inviernos.", "zh": "两年前的入库回执上盖着“已分批提货”印章。"},
        ],
    ]

    auth_pool = crate_authentic_pools[family]
    fake_pool = crate_counterfeit_pools[family]
    crate_authentic = auth_pool[idx % len(auth_pool)]
    crate_replica = fake_pool[(idx // 3) % len(fake_pool)]
    ano = tag_anomalies[(idx // 5) % len(tag_anomalies)]
    tag_ambiguous = {
        "en": f"{tag['en']} ({ano[0]})",
        "es": f"{tag['es']} ({ano[1]})",
        "zh": f"{tag['zh']}（{ano[2]}）",
    }

    return {
        "authentic": [door, crate_authentic, tag],
        "counterfeit": [door, crate_replica, tag_ambiguous],
        "empty_junk": empty_sets[idx % len(empty_sets)],
        "hotspots": DEFAULT_HOTSPOTS,
    }


def _convert_relic_entry(key: str, r: dict, is_raw_src: bool) -> dict:
    ch_idx, start_bid, base_app, fake_val = ECONOMY_CURVE[key]
    family = MATERIAL_FAMILY[key]

    if is_raw_src:
        scale = start_bid / max(1, r["startBid"])
        salvage = dict(r["salvageJunk"])
        salvage["val"] = max(35, round((r["salvageJunk"]["val"] * scale) / 5) * 5)
        secondaries = []
        for sec in r["secondaryItems"]:
            s_copy = dict(sec)
            s_copy["val"] = max(40, round((sec["val"] * scale) / 5) * 5)
            secondaries.append(s_copy)
        sp = r["stampPos"]
        fp = r["flawPos"]
        k_scale = 720.0 / 500.0
        stamp_pos_720 = {
            "x": round(sp["x"] * k_scale),
            "y": round(sp["y"] * k_scale),
            "w": round(sp["w"] * k_scale),
            "h": round(sp["h"] * k_scale),
        }
        flaw_pos_720 = {
            "x": round(fp["x"] * k_scale),
            "y": round(fp["y"] * k_scale),
            "w": round(fp["w"] * k_scale),
            "h": round(fp["h"] * k_scale),
        }
    else:
        salvage = r["salvageJunk"]
        secondaries = r["secondaryItems"]
        stamp_pos_720 = r["stampPos"]
        flaw_pos_720 = r["flawPos"]

    fake_val = min(fake_val, int(start_bid * 0.35))

    return {
        "key": key,
        "chapterIndex": ch_idx,
        "category": r["category"],
        "materialFamily": family,
        "texture": f"assets/v2/relic_{key}_clean.webp",
        "titles": r["titles"],
        "origins": r["origins"],
        "lores": r["lores"],
        "startBid": start_bid,
        "baseAppraised": base_app,
        "fakeVal": fake_val,
        "fakeTitle": r["fakeTitle"],
        "fakeDesc": r["fakeDesc"],
        "fakeFlaw": r["fakeFlaw"],
        "stampName": r["stampName"],
        "stampPos": stamp_pos_720,
        "flawPos": flaw_pos_720,
        "salvage": salvage,
        "secondaryItems": secondaries,
        "auctionClues": _build_auction_clues(key, r, family),
        "fieldGuide": _build_field_guide(r, family),
    }


LEGACY_SANITIZE_RULES = [
    ("Eight-Nation Alliance ", "1900 Silk-Road Maritime "),
    ("Eight-Nation Alliance", "1900 Maritime Trade"),
    ("八国联军旧军官与公使", "昔年远洋商馆大班"),
    ("1900 八国联军旧武官", "1900 海上丝路古商馆"),
    ("Templar Crusader ", "Tournament Knight "),
    ("Crusader ", "Tournament Knight "),
    ("crusader ", "heraldic knight "),
    ("Cruzado Templario", "Caballero de Torneo"),
    ("Templaria", "de Torneo"),
    ("圣殿骑士团十字军", "中世纪古城堡比武骑士"),
    ("圣殿骑士团", "古城堡皇家骑士"),
    ("圣殿骑士", "古堡骑士"),
    ("十字军", "古典比武骑士"),
    ("gilded brass cross", "fluted brass trim"),
    ("riveted brass cross", "fluted brass trim crest"),
    ("Cruz de latón", "Cresta de latón"),
    ("cruz de latón", "cresta de latón"),
    ("brass cross", "brass crest"),
    ("黄铜十字徽章", "黄铜浮雕骑士徽章"),
    ("黄铜十字", "黄铜骑士"),
    ("Cavalry Service Pistol", "Cavalry Pocket Chronograph"),
    ("Flintlock Cavalry", "Brass Cavalry"),
    ("Pistola de Chispa de Caballería 1805", "Cronómetro Naval de Caballería 1805"),
    ("1805 燧发骑兵制式随身短枪", "1805 近卫骑兵铜壳怀表式测时计"),
    ("Walnut stock with brass lockplate and cocking hammer.", "Heavy hinged hunter brass bezel with porcelain dial intact."),
    ("Culata de nogal con mecanismo de chispa en latón.", "Caja de latón grabada con esfera de esmalte intacta."),
    ("胡桃木枪托，黄铜压板与击发机击针完好。", "重型铰接黄铜雕花表壳，白釉表盘与游丝完好。"),
    ("gun cases and antique military gear", "parade uniform cases and heraldic metalwork"),
    ("wire-wrapping gun", "wire-wrapping tool"),
    ("Royal Ivory Queen Mother", "Royal Boxwood Court"),
    ("de Marfil Reina Madre", "de Boj de la Corte"),
    ("象牙镶珊瑚祭祀面具", "黄杨木镶红珊瑚礼仪面具"),
    ("ivory", "aged boxwood"),
    ("marfil", "madera de boj"),
    ("Marfil", "Madera de boj"),
    ("arcoiris", "arcoíris"),
    ("Ivory", "Aged Boxwood"),
    ("Schreger ", "natural "),
    ("牙雕", "木雕"),
    ("牙质", "木质"),
    ("象徴", "象征"),
    ("象牙", "古老黄杨木"),
    ("祭祀", "宫廷礼仪"),
    ("武器库", "典藏兵器与勋章厅"),
    ("imperial sabres", "parade dress hilts"),
]

LEGACY_DISTRICT_OVERRIDES = {
    "beverly_vault": {
        "badge": {"zh": "欧陆贵族庄园典藏库"},
    },
    "legation_1900": {
        "badge": {
            "en": "1900 MARITIME SILK-ROAD MERCHANT VAULT",
            "es": "BÓVEDA MARÍTIMA RUTA DE LA SEDA 1900",
            "zh": "1900 海上丝路商馆樟木秘箱",
        },
        "desc": {
            "en": "Sealed camphorwood tea-clipper chests holding Ming porcelain, imperial jade seals, archaic bronzes & trick goblets.",
            "es": "Baúles marítimos de alcanfor con porcelana Ming, sellos de jade imperial y bronces Shang.",
            "zh": "古老商馆地库封存的远洋樟木秘箱，藏有永乐青花梅瓶、乾隆碧玉宝玺、商代青铜方鼎与九龙公道杯。",
        },
    },
    "louvre_freeport": {
        "badge": {"zh": "巴黎·阿姆斯特丹艺术保税库"},
        "desc": {
            "en": "Climate-controlled art vaults holding Dutch Golden Age portraits, Impressionist canvases, and convincing forgeries.",
            "zh": "欧洲艺术品保税画库，存有荷兰黄金时代肖像、印象派油画与宫廷彩蛋，也混杂着难辨真假的高仿品。",
        },
    },
    "explorer_guild": {
        "badge": {"zh": "皇家地理学会探险遗箱"},
        "desc": {
            "en": "Expedition trunks packed with Benin carved boxwood masks, Aztec turquoise idols, and Polynesian chief totems.",
            "zh": "探险家尘封百年的随行木箱，装着贝宁黄杨木面具、阿兹特克绿松石面具与波利尼西亚铁木图腾。",
        },
    },
    "supreme_archive": {
        "badge": {"zh": "开罗·休斯敦档案秘库"},
    },
    "silicon_archive": {
        "badge": {"zh": "硅谷数字遗产档案馆"},
        "desc": {
            "en": "Nitrogen-sealed units holding pioneering microprocessors, hand-soldered circuit boards, and 3nm silicon wafers.",
        },
    },
}

LEGACY_RELIC_OVERRIDES = {
    "mechanic": {
        "titles": {"es": "Radiocasete Retro de Doble Pletina (1984)"},
    },
    "collector": {
        "titles": {
            "es": "Gran Yelmo de Torneo del Siglo XII",
            "zh": "12世纪比武骑士巨盔",
        },
        "clueDoors": {"en": "Doorway Clue: Brass crest edge visible behind an iron visor"},
    },
    "gramophone": {
        "clueDoors": {"en": "Doorway Clue: Flared brass horn resting under heavy dust"},
    },
    "leica": {
        "titles": {"es": "Cámara Telemétrica Wetzlar M-III (1954)"},
        "lores": {"zh": "首批次双拨片过片威兹勒 M-III，配 50mm f/1.5 大光圈镜头，清理蒙皮与顶盖后工艺历历在目。"},
    },
    "diving": {
        "titles": {"zh": "1928 Mark V 纯铜重潜头盔"},
    },
    "faberge": {
        "lores": {"zh": "钴蓝玑镂珐琅打底，24K 黄金花丝镶嵌玫瑰切工钻石、红宝石与祖母绿，出自圣彼得堡宫廷作坊。"},
    },
    "arcade": {
        "titles": {"es": "Placa Madre Arcade Star Invader (1978)"},
        "lores": {"zh": "早期街机原厂音频与主控板，积满烟渍与老松香结晶。擦净后可见陶封芯片、红色拨码开关与镀金触点。"},
    },
    "sextant": {
        "lores": {"zh": "封存在老船长海运木箱深处，表面凝结青绿铜锈与盐垢。清理后露出镂空雕花铜架与老黄杨木刻度弧。"},
    },
    "sabre": {
        "titles": {
            "en": "1805 Ceremonial Gilt-Filigree Parade Sabre",
            "es": "Sable Ceremonial Dorado de Desfile (1805)",
            "zh": "1805 凡尔赛鎏金礼仪佩刀",
        },
        "lores": {
            "en": "Carried for European royal court parades in 1805. Features blued-steel filigree scrollwork and swept brass hilt.",
            "es": "Pieza ceremonial de desfile con empuñadura barroca en latón dorado.",
            "zh": "1805 年欧洲宫廷礼仪配刀，刀鞘配重均衡，护手铸有鎏金月桂卷草纹。",
        },
        "clueDoors": {"en": "Doorway Clue: Gilded eagle hilt peeking out from velvet cloth"},
    },
    "ming_vase": {
        "titles": {"es": "Jarrón Meiping Ming Yongle con Dragón (1415)"},
        "lores": {"zh": "1900 年装箱封存的景德镇官窑梅瓶。表层覆满煤烟与老封蜡，洗净后苏麻离青色泽沉郁，五爪云龙纹清晰可见。"},
    },
    "jade_seal": {
        "titles": {
            "es": "Sello Imperial de Jade de Qianlong (1790)",
            "zh": "1790 乾隆碧玉交龙钮宝玺",
        },
        "lores": {"zh": "整块和田菠菜绿碧玉雕琢交龙印钮，线条挺拔。洗去干涸的朱砂印泥与灰垢后，玉质温润凝脂。"},
    },
    "bronze_ding": {
        "lores": {"zh": "商代晚期王室礼器，外壁凝结三千年黄土钙化层与孔雀石绿锈。剔除浮土后，饕餮兽面纹与错金铭文清晰显现。"},
    },
    "rembrandt": {
        "titles": {"zh": "1655《戴金盔的贵族》油画"},
        "lores": {
            "en": "1655 Dutch Golden Age chiaroscuro oil on Baltic oak panel. Obscured by centuries of yellowed linseed varnish and hearth soot.",
            "zh": "1655 年荷兰黄金时代明暗法木板油画。画面被发黑的氧化清漆与壁炉烟垢遮蔽，溶剂清洗后金盔厚涂笔触重新浮现。",
        },
    },
    "water_lilies": {
        "titles": {"zh": "1899《吉维尼睡莲与木桥》油画"},
        "lores": {
            "en": "Painted en plein air beside the water garden at Giverny. Stored in a damp cellar and dulled by coal smoke; cleaning restores crisp emerald and violet brushwork.",
            "zh": "作于吉维尼水上花园的印象派油画。曾在巴黎地下室受潮蒙尘，清洗老污后恢复清透的翠绿池水与睡莲笔触。",
        },
    },
    "benin_mask": {
        "titles": {"zh": "1550 贝宁黄杨木珊瑚面具"},
        "lores": {"zh": "16 世纪贝宁王室为纪念伊迪亚皇太后由御作坊雕制，冠部镶嵌红珊瑚珠与铜丝，洗净红土与油垢后显出温润蜜色木质。"},
    },
    "aztec_mask": {
        "titles": {"zh": "1480 阿兹特克绿松石羽蛇面具"},
        "lores": {"zh": "雪松木胎上以松脂密镶上千片蓝绿松石、刺牡蛎壳与金片眼圈。洗去火山灰与泥垢后色彩依旧明艳。"},
    },
    "tiki_totem": {
        "titles": {"zh": "1770 波利尼西亚铁木图腾像"},
        "lores": {
            "en": "Carved from dense sinker ironwood using traditional shell and tooth adzes, with abalone eyes and bone rings. Scrubbing clears coral lime and oil soot.",
            "zh": "沉水级黑铁木手工雕出螺旋图腾，双目嵌鲍鱼贝螺钿与金环。洗净珊瑚灰垢后木色黝黑沉实。",
        },
    },
    "scarab_amulet": {
        "titles": {
            "es": "Pectoral Faraónico de Escarabajo en Oro y Lapislázuli",
            "zh": "前1330年 法老青金石圣甲虫胸饰",
        },
        "lores": {"zh": "古埃及第十八王朝法老随葬胸饰，努比亚 24K 金胎嵌青金石、绿松石与红玉髓，象征太阳神重生。洗去泡碱结晶与沥青后金石生辉。"},
        "clueDoors": {"en": "Doorway Clue: 24K gold wings and deep lapis inlay under linen"},
    },
    "genesis_vault": {
        "titles": {"zh": "2009 创世区块硬件冷存库"},
        "lores": {"zh": "拉丝钛合金与黄铜装甲冷存硬盘柜，配镀金总线接口与蓝宝石视窗。清掉硬化导热硅脂与机房积灰后结构利落扎实。"},
    },
    "intel_4004": {
        "titles": {"zh": "1971 C4004 微处理器与晶圆"},
        "lores": {"zh": "早期商用单片微处理器，连同两英寸原版硅晶圆封存在胡桃木盒中。清净陈年松香与发黑树脂后，金线引脚清晰完好。"},
    },
    "apple_1": {
        "titles": {"zh": "1976 手工主板 #01-0042"},
        "lores": {
            "en": "One of roughly 200 early boards hand-assembled in a Los Altos garage. Mounted on walnut with a gold edge connector beneath yellowed flux crust.",
            "zh": "早期车库小批量手工焊制的个人电脑主板，蓝色大电容与镀金边缘接口排列规整，洗净氧化松香后成色极佳。",
        },
    },
    "euv_wafer": {
        "titles": {"zh": "300mm 3nm EUV 先导硅晶圆"},
        "lores": {
            "en": "300mm monocrystalline silicon master wafer etched with dense 3nm die grids. Clearing transit wax and cleanroom film reveals sharp prismatic diffraction.",
            "zh": "十二英寸超纯单晶硅先导晶圆，密布 3nm 光刻微电路。除净封蜡与保护膜后，表面呈现清晰的棱镜衍射光纹。",
        },
        "clueDoors": {"en": "Doorway Clue: Prismatic rainbow diffraction catching the beam through a dark gap"},
    },
}


def _apply_dict_overrides(target: dict, overrides: dict):
    for field, fval in overrides.items():
        if isinstance(fval, dict) and isinstance(target.get(field), dict):
            target[field] = {**target[field], **fval}
        else:
            target[field] = fval


def _sanitize_legacy_obj(obj):
    if isinstance(obj, str):
        s = obj
        for old, new in LEGACY_SANITIZE_RULES:
            s = s.replace(old, new)
        return s
    if isinstance(obj, list):
        return [_sanitize_legacy_obj(v) for v in obj]
    if isinstance(obj, dict):
        return {k: _sanitize_legacy_obj(v) for k, v in obj.items()}
    return obj


def main() -> None:
    raw = json.loads(SRC_CATALOG.read_text(encoding="utf-8"))
    districts = []
    for idx, dist in enumerate(raw["districts"]):
        rule = CHAPTER_UNLOCK_RULES[idx]
        extra_keys = DISTRICT_EXTRA_RELICS[dist["id"]]
        all_keys = list(dist["relicKeys"])
        for ek in extra_keys:
            if ek not in all_keys:
                all_keys.append(ek)
        d_entry = _sanitize_legacy_obj(
            {
                "id": dist["id"],
                "chapterIndex": idx,
                "accent": dist["accent"],
                "bg": dist["bg"],
                "badge": dist["badge"],
                "desc": dist["desc"],
                "wingMeta": dist["wingMeta"],
                "relicKeys": all_keys,
                "unlockRule": rule,
            }
        )
        d_ov = LEGACY_DISTRICT_OVERRIDES.get(d_entry["id"])
        if d_ov:
            _apply_dict_overrides(d_entry, d_ov)
        districts.append(d_entry)
    for ed in EXTRA_DISTRICTS:
        districts.append(ed)

    relics = {}
    for key, r in raw["relics"].items():
        sanitized = _sanitize_legacy_obj(dict(r))
        r_ov = LEGACY_RELIC_OVERRIDES.get(key)
        if r_ov:
            _apply_dict_overrides(sanitized, r_ov)
        converted = _convert_relic_entry(key, sanitized, is_raw_src=True)
        if key == "sabre":
            for s in converted.get("secondaryItems", []):
                if s.get("id") == "sec_cavalry_pistol":
                    s["id"] = "sec_cavalry_pocket_watch"
                    s["icon"] = "WATCH"
        relics[key] = converted
    for key, r in NEW_RAW_RELICS.items():
        relics[key] = _convert_relic_entry(key, r, is_raw_src=False)

    out = {
        "schemaVersion": "2.1.0",
        "materialFamilies": MATERIAL_FAMILY_META,
        "districts": districts,
        "relics": relics,
        "provenanceAffixes": PROVENANCE_AFFIXES,
        "hiddenCaches": HIDDEN_CACHES,
        "auctionMutators": AUCTION_MUTATORS,
        "commissionTemplates": COMMISSION_TEMPLATES,
    }
    OUT_CATALOG.parent.mkdir(parents=True, exist_ok=True)
    OUT_CATALOG.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    out_js = ROOT / "v2" / "src" / "catalog_data.js"
    out_js.parent.mkdir(parents=True, exist_ok=True)
    out_js.write_text(
        "// Auto-generated by client/tools/generate_v2_catalog.py\n"
        f"export const CATALOG_V2 = {json.dumps(out, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT_CATALOG} and {out_js} with {len(districts)} chapters and {len(relics)} relics.")


if __name__ == "__main__":
    main()
