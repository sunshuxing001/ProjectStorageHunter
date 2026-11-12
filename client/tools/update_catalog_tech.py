import json
from pathlib import Path

ROOT = Path("/Users/dennis/Work/github.com/ProjectStorageHunter")
cat_path = ROOT / "client/data/content_catalog.json"
with open(cat_path, "r", encoding="utf-8") as f:
    cat = json.load(f)

new_relics = {
  "genesis_vault": {
    "texture": "assets/resources/items/generated/genesis_cold_storage_vault.jpg",
    "category": "tech",
    "counterfeitChance": 0.22,
    "fakeTier": "tier3",
    "fakeTitle": {
      "en": "Consumer NAS Enclosure with Blown Capacitors",
      "es": "Carcasa NAS Domestica con Condensadores Rotos",
      "zh": "电容鼓包的退役家用低端双盘位NAS壳"
    },
    "fakeDesc": {
      "en": "Ordinary cast-iron shell with corrupted SATA bridge and dead firmware EEPROM.",
      "es": "Carcasa comun de hierro con puente SATA danado y firmware muerto.",
      "zh": "普通钣金铁皮喷漆，SATA桥接芯片击穿烧焦，仅剩空壳废铁。"
    },
    "fakeVal": 75,
    "titles": {
      "en": "2009 Genesis Block Cryptographic Hardware Vault",
      "es": "Boveda Criptografica en Hardware Genesis 2009",
      "zh": "2009 创世区块早期硬件级密码学冷存储保密库"
    },
    "origins": {
      "en": "Era: 2009 · Zurich Cryptographic Data Bunker",
      "es": "Ano: 2009 · Bunker Criptografico de Zurich",
      "zh": "年代：2009 · 产地：瑞士苏黎世地下高防数字地堡"
    },
    "lores": {
      "en": "A heavy brushed titanium and brass armored RAID vault with gold-plated connectors and sapphire window. Scrubbing removes hardened heat-dissipating thermal paste and server-room carbon soot.",
      "es": "Caja RAID de titanio cepillado y laton con conectores chapados en oro. Limpiar retira pasta termica y hollin de servidores.",
      "zh": "重型拉丝钛合金与黄铜装甲冷备硬盘柜，配镀金总线接口与蓝宝石观景透窗。洗尽机房重油尘垢与硬化导热硅脂后，工业机械美感摄人心魄。"
    },
    "lockerTags": {
      "en": "Unit #703",
      "es": "Unidad #703",
      "zh": "档案 · 703号"
    },
    "lockerTitles": {
      "en": "Offshore Server Liquidation Vault (#703)",
      "es": "Boveda de Servidores Offshore (#703)",
      "zh": "离岸服务器查封特种冷备金库 (#703)"
    },
    "lockerDescs": {
      "en": "Climate-controlled server locker sealed since the early crypto era. Armored storage racks and tamper-proof cable seals.",
      "es": "Taquilla de servidores climatizada con racks blindados y cables precintados.",
      "zh": "恒温恒湿机房退租密封盲仓，防静电隔离网下封存着重型离线数据硬件库。"
    },
    "clueDoors": {
      "en": "🔍 Doorway Clue: Heavy titanium chassis with gold bus connectors peeking out",
      "es": "🔍 Pista: Chasis de titanio con conectores dorados visible",
      "zh": "🔍 门缝线索：防静电罩布下隐约露出带有纯金镀层的重型钛合金机箱一角"
    },
    "clueTags": {
      "en": "🏷️ Locker Tag: 2009 P2P Network Genesis Archive Seal",
      "es": "🏷️ Etiqueta: Sello de Red P2P Archivo Genesis 2009",
      "zh": "🏷️ 遗留标签：2009 早期节点离线私钥物理存储凭证"
    },
    "cost": 1780,
    "baseAppraised": 3300,
    "icon": "💾",
    "mysterySafe": {
      "name": {
        "en": "Bespoke Biometric Keypad Strongbox",
        "es": "Caja Fuerte Biometrica con Teclado",
        "zh": "离线物理双重密钥机械装甲盒"
      },
      "img": "assets/resources/items/generated/antique_heavy_safe.jpg",
      "flipVal": 1150,
      "loot": {
        "id": "satoshi_paper_wallet",
        "name": {
          "en": "2010 Titanium Engraved Seed Phrase Plate",
          "es": "Placa de Semilla Grabada en Titanio 2010",
          "zh": "2010 纯钛激光阴刻离线助记词防爆铭牌"
        },
        "baseVal": 3800,
        "desc": {
          "en": "Indestructible fireproof titanium plate stamped with early peer-to-peer genesis signatures.",
          "es": "Placa ignifuga de titanio con firmas originales del protocolo.",
          "zh": "耐火防腐耐高温纯钛金属板，清晰刻印早期去中心化协议创始签名。"
        }
      }
    },
    "salvageJunk": {
      "name": {
        "en": "Shielded SAS Server Cables & Fan Trays",
        "es": "Cables SAS Blindados y Bandeja de Ventiladores",
        "zh": "双屏蔽高规格服务器线缆与散热铜排"
      },
      "desc": {
        "en": "Data center enterprise wiring liquidation.",
        "es": "Liquidacion de cableado de centro de datos.",
        "zh": "机房高纯度铜导线与镀银端子打包变现。"
      },
      "val": 290,
      "icon": "🔌"
    },
    "secondaryItems": [
      {
        "id": "sec_quantum_usb",
        "name": {
          "en": "Encrypted Hardware Key with Solid Brass Housing",
          "es": "Llave Criptografica con Carcasa de Laton",
          "zh": "实心黄铜防爆硬件加密锁"
        },
        "val": 340,
        "icon": "🔑",
        "desc": {
          "en": "Zero-tamper offline security dongle with intact seals.",
          "es": "Dispositivo criptografico sin manipulaciones.",
          "zh": "物理防拆微动开关完好，外壳带军工级绝缘涂层。"
        }
      },
      {
        "id": "sec_scsi_terminator",
        "name": {
          "en": "Gold-Plated SCSI Bus Active Terminator",
          "es": "Terminador SCSI Activo Dorado",
          "zh": "高纯度镀金差分总线有源终结器"
        },
        "val": 210,
        "icon": "🧰",
        "desc": {
          "en": "Heavy ceramic substrate with gold pins in mint state.",
          "es": "Sustrato ceramico con pines dorados impecables.",
          "zh": "厚层陶瓷基板与全金引脚，品相崭新未见氧化。"
        }
      }
    ],
    "stampName": {
      "en": "Swiss Cryptographic Guild Authenticity Hallmark",
      "es": "Sello de Autenticidad del Gremio Suizo",
      "zh": "苏黎世密码学档案馆物理防伪暗刻钢印"
    },
    "stampPos": {
      "x": 235,
      "y": 285,
      "w": 95,
      "h": 45
    },
    "startBid": 1780
  },
  "intel_4004": {
    "texture": "assets/resources/items/generated/intel_4004_wafer_1971.jpg",
    "category": "tech",
    "counterfeitChance": 0.25,
    "fakeTier": "tier2",
    "fakeTitle": {
      "en": "Modern Laser-Etched Replica Microcontroller",
      "es": "Microcontrolador Moderno Grabado con Laser",
      "zh": "现代廉价单片机打磨假标山寨芯片"
    },
    "fakeDesc": {
      "en": "Modern SOP plastic IC glued onto replica white ceramic substrate with fake gold foil.",
      "es": "Circuito integrado moderno pegado sobre falsa ceramica.",
      "zh": "现代贴片废芯片用金箔胶水粘在白瓷片上，刻字刀痕生硬无原厂倒角。"
    },
    "fakeVal": 50,
    "titles": {
      "en": "1971 Silicon C4004 First Microprocessor & 2-Inch Wafer",
      "es": "Microprocesador Cerámico C4004 de 1971 y Oblea de 2 Pulgadas",
      "zh": "1971 硅谷初代 C4004 微处理器与两寸原版硅晶圆"
    },
    "origins": {
      "en": "Era: 1971 · Santa Clara, California",
      "es": "Ano: 1971 · Santa Clara, California",
      "zh": "年代：1971 · 产地：美国加州圣克拉拉"
    },
    "lores": {
      "en": "The world first commercially available microprocessor. Preserved in a walnut case with original 2-inch silicon die wafer. Scrubbing clears hardened thermal resin and vintage flux residue.",
      "es": "El primer microprocesador comercial del mundo en estuche de nogal. Limpiar retira resina y fundente.",
      "zh": "人类首颗商用单片微处理器，开启个人计算机时代文明曙光。配套2英寸早期完整晶圆，洗净老松香助焊剂与发黑保护树脂后金线引脚熠熠生辉。"
    },
    "lockerTags": {
      "en": "Unit #801",
      "es": "Unidad #801",
      "zh": "硅谷 · 801号"
    },
    "lockerTitles": {
      "en": "Silicon Valley Fairchild Engineer Locker (#801)",
      "es": "Trastero de Ingeniero de Silicon Valley (#801)",
      "zh": "硅谷仙童半导体元老工程师遗留仓 (#801)"
    },
    "lockerDescs": {
      "en": "Storage locker leased by an early microprocessor designer. Test benches, oscilloscope tubes, and vintage component cases.",
      "es": "Trastero de pionero de los semiconductores con instrumental y componentes clasicos.",
      "zh": "早期微处理器研发元勋长期托管仓库，防震箱内装有示波器、古董逻辑测试夹与未开封芯片盒。"
    },
    "clueDoors": {
      "en": "🔍 Doorway Clue: Velvet walnut box showing white ceramic DIP pins & gold lid",
      "es": "🔍 Pista: Estuche de nogal con pines dorados de ceramica blanca",
      "zh": "🔍 门缝线索：胡桃木展盒边缘露出一抹经典的白陶瓷白底与纯金封盖引脚"
    },
    "clueTags": {
      "en": "🏷️ Locker Tag: 1971 MCS-4 Development Program Archive",
      "es": "🏷️ Etiqueta: Archivo del Proyecto MCS-4 1971",
      "zh": "🏷️ 遗留标签：1971 硅谷第一代四位微型计算机研发组封签"
    },
    "cost": 1650,
    "baseAppraised": 3100,
    "icon": "🔬",
    "mysterySafe": {
      "name": {
        "en": "Vintage Engineering Prototype Safe",
        "es": "Caja de Prototipos de Ingenieria Vintage",
        "zh": "硅谷实验室重型机械密码箱"
      },
      "img": "assets/resources/items/generated/antique_heavy_safe.jpg",
      "flipVal": 980,
      "loot": {
        "id": "busicom_141pf_chipset",
        "name": {
          "en": "1971 Busicom 141-PF Calculator Gold Chipset",
          "es": "Conjunto de Chips Dorados Busicom 141-PF 1971",
          "zh": "1971 日本联星 Busicom 计算器全套纯金引脚核心芯片组"
        },
        "baseVal": 3200,
        "desc": {
          "en": "Complete original 4-chip family that gave birth to the microchip revolution.",
          "es": "Juego completo de 4 chips que inicio la revolucion digital.",
          "zh": "开启人类微处理器历史的4颗核心芯片家族，黄金引脚完好未上锡。"
        }
      }
    },
    "salvageJunk": {
      "name": {
        "en": "Gold-Dipped Wire Wraps & Breadboard Scrap",
        "es": "Cableado Dorado y Placas de Prototipo",
        "zh": "镀金绕线插针排线与测试面包板杂料"
      },
      "desc": {
        "en": "Semiconductor precious metal recycling liquidation.",
        "es": "Liquidacion de metales preciosos de laboratorio.",
        "zh": "半导体实验室高导电含金废料一键变现。"
      },
      "val": 260,
      "icon": "⚡"
    },
    "secondaryItems": [
      {
        "id": "sec_wirewrap_gun",
        "name": {
          "en": "1970s Electric Wire-Wrap Prototyping Tool",
          "es": "Herramienta de Cableado por Enrollado Anos 70",
          "zh": "70年代贝尔实验室电驱动紧密绕线枪"
        },
        "val": 240,
        "icon": "🔧",
        "desc": {
          "en": "Pneumatic-style wire-wrapping gun with hardened tool-steel nose.",
          "es": "Herramienta clasica de ingenieria con boquilla de acero.",
          "zh": "纯钢枪头未见磨损，早期硅谷纯手工连线主板神器。"
        }
      },
      {
        "id": "sec_hp35_calculator",
        "name": {
          "en": "1972 HP-35 Scientific Pocket Calculator",
          "es": "Calculadora Cientifica HP-35 de 1972",
          "zh": "1972 惠普 HP-35 首款掌上工程科学计算器"
        },
        "val": 310,
        "icon": "🧮",
        "desc": {
          "en": "Iconic red LED bubble display in pristine working condition.",
          "es": "Pantalla LED roja de burbujas en perfecto estado.",
          "zh": "经典红色气泡微缩数码管，外壳硬朗无裂纹，极具工业美感。"
        }
      }
    ],
    "stampName": {
      "en": "Santa Clara Fab-1 Ceramic Inspection Gold Seal",
      "es": "Sello Dorado de Inspeccion Fab 1 Santa Clara",
      "zh": "加州圣克拉拉晶圆一厂质检纯金暗标"
    },
    "stampPos": {
      "x": 275,
      "y": 235,
      "w": 90,
      "h": 45
    },
    "startBid": 1650
  },
  "apple_1": {
    "texture": "assets/resources/items/generated/apple_1_prototype_1976.jpg",
    "category": "tech",
    "counterfeitChance": 0.20,
    "fakeTier": "tier4",
    "fakeTitle": {
      "en": "Modern Green DIY PCB Replica with Fake Aging",
      "es": "Replica Moderna de PCB DIY Envejecida",
      "zh": "现代开源复刻走线电路板做旧假板"
    },
    "fakeDesc": {
      "en": "Modern epoxy fiberglass board chemically stained with tea and modern clone ICs.",
      "es": "Placa moderna de fibra de vidrio tenida quimicamente.",
      "zh": "用高锰酸钾与茶水做旧的现代绿色玻纤板，焊点规整光滑露出机器贴片破绽。"
    },
    "fakeVal": 80,
    "titles": {
      "en": "1976 Garage-1 Hand-Soldered Personal Computer PCB (#01-0042)",
      "es": "Placa Base Garage-1 Soldada a Mano 1976 (#01-0042)",
      "zh": "1976 硅谷车库初代 Garage-1 手工焊制全功能母板 (珍罕序列号 #01-0042)"
    },
    "origins": {
      "en": "Era: 1976 · Los Altos Garage, California",
      "es": "Ano: 1976 · Garaje de Los Altos, California",
      "zh": "年代：1976 · 产地：美国加州洛斯阿尔托斯"
    },
    "lores": {
      "en": "One of only ~200 original units hand-assembled by Steve Wozniak. Mounted on walnut base with gold edge connector. Scrubbing removes yellowed flux crust and vintage dust.",
      "es": "Una de las pocas placas soldadas a mano por Steve Wozniak. Limpiar retira fundente amarillento y polvo.",
      "zh": "纯手工焊制传世孤品之一。金引脚总线与蓝色大电容排列整齐，洗去老旧氧化松香与泛黄浮尘后，硅谷传奇重现眼前。"
    },
    "lockerTags": {
      "en": "Unit #802",
      "es": "Unidad #802",
      "zh": "硅谷 · 802号"
    },
    "lockerTitles": {
      "en": "Homebrew Computer Club Founder Locker (#802)",
      "es": "Trastero de Miembro de Homebrew Computer Club (#802)",
      "zh": "家酿计算机俱乐部早期元勋车库仓 (#802)"
    },
    "lockerDescs": {
      "en": "Sealed garage unit filled with vintage computer magazines, cassette interface boards, and timber display boxes.",
      "es": "Garaje sellado con revistas informaticas clasicas y placas de cinta.",
      "zh": "旧金山湾区封存仓，满箱早期技术杂志、磁带机接口卡与木制电脑外壳。"
    },
    "clueDoors": {
      "en": "🔍 Doorway Clue: Yellow-green PCB with blue axial capacitors & ceramic 6502 CPU",
      "es": "🔍 Pista: Placa PCB amarillo-verdosa con condensadores azules y CPU 6502",
      "zh": "🔍 门缝线索：黄绿色手工覆铜板露出醒目的卧式蓝色大电容与白陶瓷处理器"
    },
    "clueTags": {
      "en": "🏷️ Locker Tag: 1976 Byte Shop Palo Alto Sales Tag",
      "es": "🏷️ Etiqueta: Etiqueta de Venta Byte Shop Palo Alto 1976",
      "zh": "🏷️ 遗留标签：1976 帕罗奥多 Byte Shop 早期出厂订购档案"
    },
    "cost": 1950,
    "baseAppraised": 3900,
    "icon": "🖥️",
    "mysterySafe": {
      "name": {
        "en": "Heavy Steel Cassette Storage Safe",
        "es": "Caja Fuerte de Cintas de Alta Seguridad",
        "zh": "加州银行早期数据磁带重型铸钢保密箱"
      },
      "img": "assets/resources/items/generated/antique_heavy_safe.jpg",
      "flipVal": 1280,
      "loot": {
        "id": "apple1_cassette_basic",
        "name": {
          "en": "1976 Garage-1 Original BASIC Cassette Tape Signed",
          "es": "Cinta de Casete Original de BASIC Garage-1 de 1976",
          "zh": "1976 车库初代机 BASIC 解释器原装编程音频磁带"
        },
        "baseVal": 3600,
        "desc": {
          "en": "Ultra-rare magnetic media loaded with original basic program in working state.",
          "es": "Cinta magnetica historica con el interprete BASIC original.",
          "zh": "记录着早期纯机器码的磁带载体，外壳无消磁损伤，科技史顶级文献。"
        }
      }
    },
    "salvageJunk": {
      "name": {
        "en": "Ribbon Cable Harnesses & Vintage Transformers",
        "es": "Cables Planos y Transformadores Vintage",
        "zh": "彩虹排线接头与重型工频降压变压器"
      },
      "desc": {
        "en": "Scrap vintage power supply components.",
        "es": "Chatarra de fuentes de alimentacion clasicas.",
        "zh": "早期重型硅钢变压器与铜芯废线打包变现。"
      },
      "val": 280,
      "icon": "🔌"
    },
    "secondaryItems": [
      {
        "id": "sec_dantan_keyboard",
        "name": {
          "en": "1976 Datanetics ASCII Mechanical Keyboard",
          "es": "Teclado Mecanico ASCII Datanetics 1976",
          "zh": "1976 达塔耐蒂克斯 ASCII 早期机械键盘"
        },
        "val": 350,
        "icon": "⌨️",
        "desc": {
          "en": "Solid tactile keycaps with original matrix encoder board.",
          "es": "Teclas tactiles en matriz con codificador original.",
          "zh": "键帽无打油发黄，原配微动触点回弹有力，完美适配初代母板。"
        }
      },
      {
        "id": "sec_sanyo_monitor",
        "name": {
          "en": "1976 Sanyo 9-Inch Green-Phosphor CRT Monitor",
          "es": "Monitor Sanyo de Fosforo Verde 9 de 1976",
          "zh": "1976 三洋 9 英寸绿色荧光单色显像管监视器"
        },
        "val": 290,
        "icon": "📺",
        "desc": {
          "en": "Warm green CRT glow with zero burn-in shadow.",
          "es": "Tubo fosforo verde sin quemaduras de pantalla.",
          "zh": "通电显像管栅极无老化阴影，复古极客氛围拉满。"
        }
      }
    ],
    "stampName": {
      "en": "1976 Palo Alto Garage Lab Inspection Stamp",
      "es": "Sello de Inspección Laboratorio Palo Alto 1976",
      "zh": "帕罗奥多车库实验室早期出厂手工火漆印"
    },
    "stampPos": {
      "x": 260,
      "y": 270,
      "w": 95,
      "h": 45
    },
    "startBid": 1950
  },
  "euv_wafer": {
    "texture": "assets/resources/items/generated/euv_3nm_ai_wafer.jpg",
    "category": "tech",
    "counterfeitChance": 0.18,
    "fakeTier": "tier3",
    "fakeTitle": {
      "en": "Decorative Holographic Rainbow Laser Glass Plate",
      "es": "Placa de Cristal Laser Holografica Decorativa",
      "zh": "现代激光全息贴膜镀层装饰玻璃圆盘"
    },
    "fakeDesc": {
      "en": "Ordinary thin float glass with glued holographic vinyl foil, lacking microchip circuit patterns.",
      "es": "Cristal comun con lamina holografica de vinilo sin circuitos.",
      "zh": "普通廉价钠钙玻璃覆全息七彩反光膜，显微镜下无任何微米级芯片蚀刻走线。"
    },
    "fakeVal": 90,
    "titles": {
      "en": "300mm 3nm EUV Silicon Master Wafer in Titanium Ring",
      "es": "Oblea Maestra de Silicio EUV 3nm 300mm en Anillo de Titanio",
      "zh": "300毫米 3nm EUV 极紫外光刻先进制程先导原版硅晶圆 (钛金无尘展示环)"
    },
    "origins": {
      "en": "Era: 2024 · Hsinchu Science Park Advanced Fab",
      "es": "Ano: 2024 · Parque Cientifico de Hsinchu",
      "zh": "年代：2024 · 产地：现代先进制程纳米半导体研发中心"
    },
    "lores": {
      "en": "The apex of modern human industrial civilization. 300mm ultra-pure monocrystalline silicon featuring billions of 3nm AI accelerator dies. Scrubbing clears vacuum packaging seal wax and cleanroom transit film.",
      "es": "El cenit de la civilizacion industrial moderna. Oblea de 300mm con miles de millones de transistores. Limpiar retira film de transporte.",
      "zh": "当代人类精密制造工业皇冠上的明珠。十二英寸超纯单晶硅基底凝聚数十亿晶体管，光线流转呈现绚烂七彩衍射。洗去无尘静电保护蜡后，微观世界如外星巨构。"
    },
    "lockerTags": {
      "en": "Unit #803",
      "es": "Unidad #803",
      "zh": "硅谷 · 803号"
    },
    "lockerTitles": {
      "en": "High-Tech Semiconductor Executive Vault (#803)",
      "es": "Boveda Ejecutiva de Semiconductores (#803)",
      "zh": "跨国高科技芯片高管专属托管金库 (#803)"
    },
    "lockerDescs": {
      "en": "Reinforced high-tech storage unit with nitrogen-sealed cases and shock-absorbent composite racks.",
      "es": "Deposito de alta tecnologia con maletines sellados al nitrogeno.",
      "zh": "充氮密封航天级安全箱阵列，多道防静电警示封条封存着未公开的纳米晶圆试样。"
    },
    "clueDoors": {
      "en": "🔍 Doorway Clue: Iridescent rainbow diffraction light shimmering through dark gap",
      "es": "🔍 Pista: Destello de luz iridiscente con arcoiris visible",
      "zh": "🔍 门缝线索：幽暗缝隙中泛出一圈如同极光般绚丽耀眼的彩虹衍射微光"
    },
    "clueTags": {
      "en": "🏷️ Locker Tag: 3nm Foundry Engineering Sample Audit Tag",
      "es": "🏷️ Etiqueta: Etiqueta de Muestra de Ingenieria Fab 3nm",
      "zh": "🏷️ 遗留标签：极紫外光刻纳米工程流片特批质检牌"
    },
    "cost": 2200,
    "baseAppraised": 4400,
    "icon": "✨",
    "mysterySafe": {
      "name": {
        "en": "Hermetic Cleanroom Inert Gas Strongbox",
        "es": "Caja Hermetica con Gas Inerte de Sala Blanca",
        "zh": "无尘室级充氩气全密封气压保险箱"
      },
      "img": "assets/resources/items/generated/antique_heavy_safe.jpg",
      "flipVal": 1400,
      "loot": {
        "id": "euv_photomask_quartz",
        "name": {
          "en": "Extreme UV Lithography Optical Quartz Reticle Photomask",
          "es": "Fotomascara de Cuarzo Optico para Litografia EUV",
          "zh": "极紫外光刻全反射多层高纯石英光学掩膜版"
        },
        "baseVal": 4200,
        "desc": {
          "en": "Pristine multi-layer Mo/Si reflective reticle capable of nanometer-scale precision.",
          "es": "Reticula reflectante de molibdeno y silicio con precision nanometrica.",
          "zh": "数十层钼硅原子级纳米反射镀膜，现代微电子工业的精密原版。"
        }
      }
    },
    "salvageJunk": {
      "name": {
        "en": "Titanium Cleanroom Clamps & Nitrogen Valves",
        "es": "Abrazaderas de Titanio y Valvulas de Nitrogeno",
        "zh": "钛合金高真空密封快拆卡箍与精密氮气阀"
      },
      "desc": {
        "en": "High-purity vacuum hardware liquidation.",
        "es": "Liquidacion de componentes de vacio de alta pureza.",
        "zh": "高等级纯钛流体接头按精密合金一键变现。"
      },
      "val": 320,
      "icon": "🔩"
    },
    "secondaryItems": [
      {
        "id": "sec_silicon_ingot",
        "name": {
          "en": "99.9999999% Pure Monocrystalline Silicon Seed Ingot",
          "es": "Lingote de Silicio Monocristalino Puro 9N",
          "zh": "11N级超高纯直拉法单晶硅高纯籽晶棒"
        },
        "val": 380,
        "icon": "💎",
        "desc": {
          "en": "Cylindrical high-purity silicon ingot with mirror-like grey luster.",
          "es": "Lingote cilindrico de silicio puro con brillo metalico.",
          "zh": "通体深灰银亮金属光泽，晶向结构完美无任何位错缺陷。"
        }
      },
      {
        "id": "sec_cleanroom_loupe",
        "name": {
          "en": "Achromatic 100x Optical Inspection Loupe",
          "es": "Lupa de Inspeccion Optica Acromatica 100x",
          "zh": "全消色差多透镜组 100x 高倍光学晶圆检测放大镜"
        },
        "val": 260,
        "icon": "🔍",
        "desc": {
          "en": "Heavy brass and fluorite glass lens for inspecting micro-dies.",
          "es": "Lente de fluorita y laton para inspeccion micrometrica.",
          "zh": "萤石多层镀膜镜片，视场平坦无畸变，鉴别微纳电路细节利器。"
        }
      }
    ],
    "stampName": {
      "en": "Nanotechnology Cleanroom Prime Quality Holographic Seal",
      "es": "Sello Holografico de Sala Blanca Nanotecnologia",
      "zh": "微纳制造先导中心超纯无尘全息防伪金标"
    },
    "stampPos": {
      "x": 250,
      "y": 250,
      "w": 95,
      "h": 50
    },
    "startBid": 2200
  }
}

# Update supreme_archive to genesis_vault
for d in cat["districts"]:
    if d["id"] == "supreme_archive":
        d["relicKeys"] = ["scarab_amulet", "apollo", "genesis_vault"]

silicon_district = {
  "id": "silicon_archive",
  "badgeKey": "wh.theme_silicon",
  "descKey": "wh.theme_silicon_desc",
  "badge": {
    "en": "📍 SILICON VALLEY DIGITAL HORIZON VAULT",
    "es": "📍 BOVEDA DIGITAL DE SILICON VALLEY",
    "zh": "📍 硅谷数字遗产与半导体绝密档案馆 (现代文明与芯片传奇)"
  },
  "desc": {
    "en": "High-tech nitrogen-sealed units containing legendary microprocessors, prototype circuit boards, and advanced EUV nanotech wafers.",
    "es": "Almacenes de alta tecnologia con microprocesadores pioneros, placas prototipo y obleas nanotecnologicas.",
    "zh": "封存着开启数字时代先河的初代陶瓷芯片、早期手工焊制初代主板以及当代纳米光刻七彩晶圆。"
  },
  "accent": "#00f0ff",
  "bg": "radial-gradient(circle at 50% 20%, #082f49 0%, #030712 100%)",
  "wingMeta": {
    "ico": "💻",
    "en": "Digital Era",
    "es": "Era Digital",
    "zh": "未来科技厅"
  },
  "relicKeys": [
    "intel_4004",
    "apple_1",
    "euv_wafer"
  ]
}

if not any(d["id"] == "silicon_archive" for d in cat["districts"]):
    cat["districts"].append(silicon_district)

for k, r in new_relics.items():
    cat["relics"][k] = r

with open(cat_path, "w", encoding="utf-8") as f:
    json.dump(cat, f, ensure_ascii=False, indent=2)

print(f"Successfully updated content_catalog.json! Districts: {len(cat['districts'])}, Relics: {len(cat['relics'])}")

