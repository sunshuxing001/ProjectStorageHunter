export const V4_LAYERS = ['grime', 'rust', 'polish'];

export const V4_DISTRICTS = [
  {
    id: 'suburban',
    idx: 0,
    accent: 0x38bdf8,
    name: { en: 'Suburban Yard', es: 'Patio Suburbano', zh: '郊区复古仓', fr: 'Quartier Retro', de: 'Vorort-Lager', pt: 'Quintal Retro' },
    relicKeys: ['gramophone', 'mechanic', 'arcade', 'pinball_glass', 'folk_guitar', 'buried_proto_cart']
  },
  {
    id: 'seaport',
    idx: 1,
    accent: 0x06b6d4,
    unlockEpisodes: 2,
    unlockCash: 900,
    unlockGallery: 1,
    name: { en: 'Seaport Docks', es: 'Muelles Puerto', zh: '海港海关仓', fr: 'Quais du Port', de: 'Hafen-Docks', pt: 'Docas do Porto' },
    relicKeys: ['leica', 'diving', 'sextant', 'ship_chronometer', 'whaler_scrimshaw', 'sunken_watch_0220']
  },
  {
    id: 'beverly_vault',
    idx: 2,
    accent: 0xf59e0b,
    unlockEpisodes: 4,
    unlockCash: 2000,
    unlockGallery: 3,
    name: { en: 'Noble Armory', es: 'Armeria Real', zh: '欧陆贵族库', fr: 'Armurerie Noble', de: 'Adels-Ruestung', pt: 'Arsenal Nobre' },
    relicKeys: ['mansion', 'collector', 'sabre', 'royal_chess_clock', 'cipher_rotor', 'trick_padlock_puzzle']
  },
  {
    id: 'legation_1900',
    idx: 3,
    accent: 0xf43f5e,
    unlockEpisodes: 6,
    unlockCash: 3400,
    unlockGallery: 5,
    name: { en: 'Imperial East', es: 'Oriente Imperial', zh: '东方丝路库', fr: 'Orient Imperial', de: 'Kaiser-Ost', pt: 'Oriente Imperial' },
    relicKeys: ['ming_vase', 'jade_seal', 'bronze_ding', 'celadon_incense', 'lacquer_screen', 'nine_dragon_cup']
  },
  {
    id: 'louvre_freeport',
    idx: 4,
    accent: 0xfbbf24,
    unlockEpisodes: 9,
    unlockCash: 5500,
    unlockGallery: 8,
    name: { en: 'Fine Art Vault', es: 'Bellas Artes', zh: '欧洲艺术库', fr: 'Coffre Beaux-Arts', de: 'Kunst-Tresor', pt: 'Cofre Belas Artes' },
    relicKeys: ['rembrandt', 'water_lilies', 'faberge', 'cremona_violin', 'artdeco_tiara', 'lumiere_cinema_cam']
  },
  {
    id: 'explorer_guild',
    idx: 5,
    accent: 0x10b981,
    unlockEpisodes: 12,
    unlockCash: 8200,
    unlockGallery: 11,
    name: { en: 'Explorer Crates', es: 'Expedicion', zh: '秘境探险仓', fr: 'Caisses Exp.', de: 'Forscher-Kisten', pt: 'Caixas Exped.' },
    relicKeys: ['benin_mask', 'aztec_mask', 'tiki_totem', 'inca_sun_disk', 'persian_astrolabe', 'amber_dino_tail']
  },
  {
    id: 'supreme_archive',
    idx: 6,
    accent: 0xc084fc,
    unlockEpisodes: 15,
    unlockCash: 12000,
    unlockGallery: 15,
    name: { en: 'Royal Archive', es: 'Archivo Real', zh: '王室圣物库', fr: 'Archives Royales', de: 'Koenigs-Archiv', pt: 'Arquivo Real' },
    relicKeys: ['scarab_amulet', 'apollo', 'genesis_vault', 'alchemist_codex', 'lunar_seismometer', 'antikythera_orrery']
  },
  {
    id: 'silicon_archive',
    idx: 7,
    accent: 0x22d3ee,
    unlockEpisodes: 18,
    unlockCash: 16500,
    unlockGallery: 20,
    name: { en: 'Digital Vault', es: 'Boveda Digital', zh: '硅谷科技库', fr: 'Coffre Tech', de: 'Digital-Tresor', pt: 'Cofre Digital' },
    relicKeys: ['intel_4004', 'apple_1', 'euv_wafer', 'magnetic_core_plane', 'quantum_cryo_stage', 'cyber_glove_proto']
  },
  {
    id: 'oddities_bunker',
    idx: 8,
    accent: 0xf97316,
    unlockEpisodes: 22,
    unlockCash: 22000,
    unlockGallery: 25,
    name: { en: 'Curio Vault', es: 'Boveda Curio', zh: '奇珍机关库', fr: 'Cabinet Curio', de: 'Kurio-Tresor', pt: 'Cofre Curio' },
    relicKeys: ['illusionist_chest', 'submini_brass_camera', 'automaton_bird', 'emerald_mariner_compass', 'rosewood_puzzle_sphere', 'jeweled_kaleidoscope']
  },
  {
    id: 'celestial_reliquary',
    idx: 9,
    accent: 0xeab308,
    unlockEpisodes: 26,
    unlockCash: 30000,
    unlockGallery: 30,
    name: { en: 'Celestial Apex', es: 'Apice Estelar', zh: '天穹传奇库', fr: 'Apogee Celeste', de: 'Himmels-Tresor', pt: 'Apice Celeste' },
    relicKeys: ['meteorite_star_medallion', 'lunar_dust_canister', 'mirror_codex_leaf', 'peacock_clock_egg', 'mars_stereo_cam', 'platonic_orrery']
  }
];

export const V4_RELICS = {
  gramophone: {
    key: 'gramophone',
    districtIdx: 0,
    imageKey: 'relic_gramophone',
    startBid: 240,
    baseValue: 680,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1915 Brass Phonograph',
      es: 'Fonógrafo de Latón',
      zh: '1915 黄铜留声机',
      fr: 'Phonographe 1915',
      de: 'Messing-Grammofon 1915',
      pt: 'Fonografo 1915', fr: 'Phonographe 1915', de: 'Messing-Grammofon 1915', pt: 'Fonografo 1915'
    }
  },
  mechanic: {
    key: 'mechanic',
    districtIdx: 0,
    imageKey: 'relic_mechanic',
    startBid: 180,
    baseValue: 520,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1984 Chrome Boombox',
      es: 'Radiocasete Cromo',
      zh: '1984 镀铬收录机',
      fr: 'Radiocassette 1984',
      de: 'Chrom-Boombox 1984',
      pt: 'Boombox Cromado 1984', fr: 'Radiocassette 1984', de: 'Chrom-Boombox 1984', pt: 'Boombox Cromado 1984'
    }
  },
  arcade: {
    key: 'arcade',
    districtIdx: 0,
    imageKey: 'relic_arcade',
    startBid: 220,
    baseValue: 640,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1978 Star Arcade Board',
      es: 'Placa Arcade 1978',
      zh: '1978 经典街机板',
      fr: 'Carte Arcade 1978',
      de: 'Arcade-Platine 1978',
      pt: 'Placa Arcade 1978', fr: 'Carte Arcade 1978', de: 'Arcade-Platine 1978', pt: 'Placa Arcade 1978'
    }
  },
  pinball_glass: {
    key: 'pinball_glass',
    districtIdx: 0,
    imageKey: 'relic_pinball_glass',
    startBid: 200,
    baseValue: 580,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1977 Cosmic Backglass',
      es: 'Cristal Pinball 1977',
      zh: '1977 星空弹珠玻璃',
      fr: 'Vitre Flipper 1977',
      de: 'Flipper-Glas 1977',
      pt: 'Vidro Pinball 1977', fr: 'Vitre Flipper 1977', de: 'Flipper-Glas 1977', pt: 'Vidro Pinball 1977'
    }
  },
  folk_guitar: {
    key: 'folk_guitar',
    districtIdx: 0,
    imageKey: 'relic_folk_guitar',
    startBid: 260,
    baseValue: 760,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1968 Vintage Guitar',
      es: 'Guitarra Clásica 1968',
      zh: '1968 手工木吉他',
      fr: 'Guitare Vintage 1968',
      de: 'Vintage-Gitarre 1968',
      pt: 'Violao Vintage 1968', fr: 'Guitare Vintage 1968', de: 'Vintage-Gitarre 1968', pt: 'Violao Vintage 1968'
    }
  },
  buried_proto_cart: {
    key: 'buried_proto_cart',
    districtIdx: 0,
    imageKey: 'relic_buried_proto_cart',
    startBid: 300,
    baseValue: 880,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1982 Gold Cartridge',
      es: 'Cartucho Dorado 1982',
      zh: '1982 黄金游戏卡带',
      fr: 'Cartouche Or 1982',
      de: 'Gold-Modul 1982',
      pt: 'Cartucho Ouro 1982', fr: 'Cartouche Or 1982', de: 'Gold-Modul 1982', pt: 'Cartucho Ouro 1982'
    }
  },
  leica: {
    key: 'leica',
    districtIdx: 1,
    imageKey: 'relic_leica',
    startBid: 420,
    baseValue: 1180,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1954 Chrome Camera',
      es: 'Cámara Cromada 1954',
      zh: '1954 银铬旁轴相机',
      fr: 'Appareil Chrom 1954',
      de: 'Chrom-Kamera 1954',
      pt: 'Camera Cromada 1954', fr: 'Appareil Chrom 1954', de: 'Chrom-Kamera 1954', pt: 'Camera Cromada 1954'
    }
  },
  diving: {
    key: 'diving',
    districtIdx: 1,
    imageKey: 'relic_diving',
    startBid: 520,
    baseValue: 1460,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1928 Copper Helmet',
      es: 'Casco de Buceo 1928',
      zh: '1928 纯铜潜水头盔',
      fr: 'Casque Cuivre 1928',
      de: 'Kupfer-Taucherhelm',
      pt: 'Capacete Cobre 1928', fr: 'Casque Cuivre 1928', de: 'Kupfer-Taucherhelm', pt: 'Capacete Cobre 1928'
    }
  },
  sextant: {
    key: 'sextant',
    districtIdx: 1,
    imageKey: 'relic_sextant',
    startBid: 640,
    baseValue: 1780,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1720 Gilded Sextant',
      es: 'Sextante Dorado 1720',
      zh: '1720 镀金六分仪',
      fr: 'Sextant Dore 1720',
      de: 'Gold-Sextant 1720',
      pt: 'Sextante Dourado 1720', fr: 'Sextant Dore 1720', de: 'Gold-Sextant 1720', pt: 'Sextante Dourado 1720'
    }
  },
  ship_chronometer: {
    key: 'ship_chronometer',
    districtIdx: 1,
    imageKey: 'relic_ship_chronometer',
    startBid: 480,
    baseValue: 1320,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1892 Ship Chronometer',
      es: 'Cronómetro Naval',
      zh: '1892 航海天文钟',
      fr: 'Chronometre 1892',
      de: 'Schiffschronometer 1892',
      pt: 'Cronometro Naval 1892', fr: 'Chronometre 1892', de: 'Schiffschronometer 1892', pt: 'Cronometro Naval 1892'
    }
  },
  whaler_scrimshaw: {
    key: 'whaler_scrimshaw',
    districtIdx: 1,
    imageKey: 'relic_whaler_scrimshaw',
    startBid: 580,
    baseValue: 1620,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1848 Carved Clipper',
      es: 'Tallado Naval 1848',
      zh: '1848 水手雕花弧牌',
      fr: 'Clipper Sculpte 1848',
      de: 'Schnitz-Klipper 1848',
      pt: 'Escultura Navio 1848', fr: 'Clipper Sculpte 1848', de: 'Schnitz-Klipper 1848', pt: 'Escultura Navio 1848'
    }
  },
  sunken_watch_0220: {
    key: 'sunken_watch_0220',
    districtIdx: 1,
    imageKey: 'relic_sunken_watch_0220',
    startBid: 720,
    baseValue: 2050,
    layers: ['grime', 'rust', 'polish'],
    titles: {
      en: '1912 Gold Pocket Watch',
      es: 'Reloj de Oro 1912',
      zh: '1912 沉船金怀表',
      fr: 'Montre Gousset 1912',
      de: 'Gold-Taschenuhr 1912',
      pt: 'Relogio Bolso 1912', fr: 'Montre Gousset 1912', de: 'Gold-Taschenuhr 1912', pt: 'Relogio Bolso 1912'
    }
  },
  mansion: {
    key: 'mansion',
    districtIdx: 2,
    imageKey: 'relic_mansion',
    startBid: 780,
    baseValue: 2150,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1888 Skeleton Watch', es: 'Reloj Esqueleto 1888', zh: '1888 镂空怀表', fr: 'Montre Squelette 1888', de: 'Skelettuhr 1888', pt: 'Relogio Esqueleto 1888' }
  },
  collector: {
    key: 'collector',
    districtIdx: 2,
    imageKey: 'relic_collector',
    startBid: 880,
    baseValue: 2450,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '12c Knight Great Helm', es: 'Yelmo de Torneo XII', zh: '12世纪骑士巨盔', fr: 'Heaume XIIe Siecle', de: 'Ritterhelm 12. Jh.', pt: 'Elmo Cavaleiro XII' }
  },
  sabre: {
    key: 'sabre',
    districtIdx: 2,
    imageKey: 'relic_sabre',
    startBid: 980,
    baseValue: 2720,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1805 Gilt Parade Sabre', es: 'Sable Dorado 1805', zh: '1805 鎏金礼仪佩刀', fr: 'Sabre Dore 1805', de: 'Prunksaebel 1805', pt: 'Sabre Dourado 1805' }
  },
  royal_chess_clock: {
    key: 'royal_chess_clock',
    districtIdx: 2,
    imageKey: 'relic_royal_chess_clock',
    startBid: 840,
    baseValue: 2320,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1885 Brass Chess Clock', es: 'Reloj Ajedrez 1885', zh: '1885 双面象棋钟', fr: 'Pendule Echecs 1885', de: 'Schachuhr 1885', pt: 'Relogio Xadrez 1885' }
  },
  cipher_rotor: {
    key: 'cipher_rotor',
    districtIdx: 2,
    imageKey: 'relic_cipher_rotor',
    startBid: 920,
    baseValue: 2560,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1941 Telegraph Rotor', es: 'Maquina Rotores 1941', zh: '1941 三转子编码箱', fr: 'Rotor Telegraphe 1941', de: 'Chiffrier-Rotor 1941', pt: 'Rotor Telegrafo 1941' }
  },
  trick_padlock_puzzle: {
    key: 'trick_padlock_puzzle',
    districtIdx: 2,
    imageKey: 'relic_trick_padlock_puzzle',
    startBid: 1040,
    baseValue: 2900,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1914 Seven-Spring Lock', es: 'Candado Secreto 1914', zh: '1914 七簧机关锁', fr: 'Cadenas Secret 1914', de: 'Vexierschloss 1914', pt: 'Cadeado Secreto 1914' }
  },
  ming_vase: {
    key: 'ming_vase',
    districtIdx: 3,
    imageKey: 'relic_ming_vase',
    startBid: 1120,
    baseValue: 3150,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Cobalt Dragon Vase', es: 'Jarron Dragon Cobalto', zh: '青花云龙瓷瓶', fr: 'Vase Dragon Cobalt', de: 'Kobalt-Drachenvase', pt: 'Vaso Dragao Cobalto' }
  },
  jade_seal: {
    key: 'jade_seal',
    districtIdx: 3,
    imageKey: 'relic_jade_seal',
    startBid: 1240,
    baseValue: 3480,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Carved Nephrite Seal', es: 'Sello de Jade Real', zh: '蟠龙青玉御玺', fr: 'Sceau Jade Royal', de: 'Nephrit-Kaisersiegel', pt: 'Selo Jade Imperial' }
  },
  bronze_ding: {
    key: 'bronze_ding',
    districtIdx: 3,
    imageKey: 'relic_bronze_ding',
    startBid: 1380,
    baseValue: 3850,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Ancient Ritual Cauldron', es: 'Tripode de Bronce', zh: '饕餮纹青铜鼎', fr: 'Chaudron Bronze', de: 'Bronze-Dreifuss', pt: 'Caldeirao Bronze' }
  },
  celadon_incense: {
    key: 'celadon_incense',
    districtIdx: 3,
    imageKey: 'relic_celadon_incense',
    startBid: 1180,
    baseValue: 3320,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Celadon Tripod Censer', es: 'Incensario Celadon', zh: '哥釉三足鼎香炉', fr: 'Brule-Parfum Celadon', de: 'Seladon-Raeuchergefaess', pt: 'Incensario Celadon' }
  },
  lacquer_screen: {
    key: 'lacquer_screen',
    districtIdx: 3,
    imageKey: 'relic_lacquer_screen',
    startBid: 1320,
    baseValue: 3680,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Cinnabar Lacquer Screen', es: 'Biombo Laca Cinabrio', zh: '剔红嵌螺钿围屏', fr: 'Paravent Laque Rouge', de: 'Zinnober-Lackschirm', pt: 'Biombo Laca Vermelha' }
  },
  nine_dragon_cup: {
    key: 'nine_dragon_cup',
    districtIdx: 3,
    imageKey: 'relic_nine_dragon_cup',
    startBid: 1460,
    baseValue: 4100,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Nine-Dragon Siphon Cup', es: 'Copa Nueve Dragones', zh: '九龙倒流公道杯', fr: 'Coupe Neuf Dragons', de: 'Neundrachen-Becher', pt: 'Taca Nove Dragoes' }
  },
  rembrandt: {
    key: 'rembrandt',
    districtIdx: 4,
    imageKey: 'relic_rembrandt',
    startBid: 1580,
    baseValue: 4450,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1655 Golden Helm Oil', es: 'Oleo Yelmo Dorado', zh: '1655 金盔贵族油画', fr: 'Toile Casque Or 1655', de: 'Goldhelm-Oelbild 1655', pt: 'Oleo Elmo Ouro 1655' }
  },
  water_lilies: {
    key: 'water_lilies',
    districtIdx: 4,
    imageKey: 'relic_water_lilies',
    startBid: 1720,
    baseValue: 4850,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1899 Lily Bridge Canvas', es: 'Lienzo Nenufares 1899', zh: '1899 睡莲木桥油画', fr: 'Toile Nenuphars 1899', de: 'Seerosen-Leinwand 1899', pt: 'Tela Nenufares 1899' }
  },
  faberge: {
    key: 'faberge',
    districtIdx: 4,
    imageKey: 'relic_faberge',
    startBid: 1880,
    baseValue: 5300,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Imperial Enamel Egg', es: 'Huevo Imperial Esmaltado', zh: '皇室鎏金珐琅彩蛋', fr: 'Oeuf Email Imperial', de: 'Kaiser-Emaille-Ei', pt: 'Ovo Esmaltado Real' }
  },
  cremona_violin: {
    key: 'cremona_violin',
    districtIdx: 4,
    imageKey: 'relic_cremona_violin',
    startBid: 1640,
    baseValue: 4620,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1718 Master Violin', es: 'Violin Maestro 1718', zh: '1718 古制名家提琴', fr: 'Violon Maitre 1718', de: 'Meistergeige 1718', pt: 'Violino Mestre 1718' }
  },
  artdeco_tiara: {
    key: 'artdeco_tiara',
    districtIdx: 4,
    imageKey: 'relic_artdeco_tiara',
    startBid: 1800,
    baseValue: 5050,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1926 Sapphire Tiara', es: 'Tiara Zafiros 1926', zh: '1926 铂金蓝宝冕冠', fr: 'Tiare Saphirs 1926', de: 'Saphir-Tiara 1926', pt: 'Tiara Safiras 1926' }
  },
  lumiere_cinema_cam: {
    key: 'lumiere_cinema_cam',
    districtIdx: 4,
    imageKey: 'relic_lumiere_cinema_cam',
    startBid: 1960,
    baseValue: 5520,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1896 Crank Cinema Cam', es: 'Cinematografo 1896', zh: '1896 手摇电影机', fr: 'Cinematographe 1896', de: 'Kurbelkamera 1896', pt: 'Cinematografo 1896' }
  },
  benin_mask: {
    key: 'benin_mask',
    districtIdx: 5,
    imageKey: 'relic_benin_mask',
    startBid: 2100,
    baseValue: 5900,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1550 Carved Court Mask', es: 'Mascara Real 1550', zh: '1550 黄杨木珊瑚面具', fr: 'Masque Cour 1550', de: 'Hofmaske 1550', pt: 'Mascara Corte 1550' }
  },
  aztec_mask: {
    key: 'aztec_mask',
    districtIdx: 5,
    imageKey: 'relic_aztec_mask',
    startBid: 2250,
    baseValue: 6350,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Turquoise Serpent Mask', es: 'Mascara Turquesa', zh: '绿松石羽蛇面具', fr: 'Masque Turquoise', de: 'Tuerkis-Schlangenmaske', pt: 'Mascara Turquesa' }
  },
  tiki_totem: {
    key: 'tiki_totem',
    districtIdx: 5,
    imageKey: 'relic_tiki_totem',
    startBid: 2380,
    baseValue: 6700,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1770 Ironwood Totem', es: 'Totem Palo Fierro', zh: '1770 铁木贝雕图腾', fr: 'Totem Bois Fer 1770', de: 'Eisenholz-Totem 1770', pt: 'Totem Pau-Ferro 1770' }
  },
  inca_sun_disk: {
    key: 'inca_sun_disk',
    districtIdx: 5,
    imageKey: 'relic_inca_sun_disk',
    startBid: 2180,
    baseValue: 6150,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1510 Gold Sun Disk', es: 'Disco Solar Oro 1510', zh: '1510 纯金太阳神盘', fr: 'Disque Solaire Or', de: 'Gold-Sonnenscheibe', pt: 'Disco Solar Ouro' }
  },
  persian_astrolabe: {
    key: 'persian_astrolabe',
    districtIdx: 5,
    imageKey: 'relic_persian_astrolabe',
    startBid: 2320,
    baseValue: 6520,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1680 Brass Astrolabe', es: 'Astrolabio Laton 1680', zh: '1680 黄铜星盘仪', fr: 'Astrolabe 1680', de: 'Messing-Astrolabium', pt: 'Astrolabio 1680' }
  },
  amber_dino_tail: {
    key: 'amber_dino_tail',
    districtIdx: 5,
    imageKey: 'relic_amber_dino_tail',
    startBid: 2520,
    baseValue: 7100,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Cretaceous Plume Amber', es: 'Ambar Pluma Prehist.', zh: '白垩纪羽翎琥珀', fr: 'Ambre Plume Cretace', de: 'Feder-Bernstein', pt: 'Ambar Pluma Cretaceo' }
  },
  scarab_amulet: {
    key: 'scarab_amulet',
    districtIdx: 6,
    imageKey: 'relic_scarab_amulet',
    startBid: 2680,
    baseValue: 7550,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Winged Scarab Pectoral', es: 'Pectoral Escarabajo', zh: '法老青金圣甲虫饰', fr: 'Pectoral Scarabee', de: 'Skarabaeus-Pektorale', pt: 'Peitoral Escaravelho' }
  },
  apollo: {
    key: 'apollo',
    districtIdx: 6,
    imageKey: 'relic_apollo',
    startBid: 2850,
    baseValue: 8050,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1969 Lunar Chronograph', es: 'Cronografo Lunar 1969', zh: '1969 登月机械计时表', fr: 'Chrono Lunaire 1969', de: 'Mond-Chronograph 1969', pt: 'Cronografo Lunar 1969' }
  },
  genesis_vault: {
    key: 'genesis_vault',
    districtIdx: 6,
    imageKey: 'relic_genesis_vault',
    startBid: 3020,
    baseValue: 8550,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '2009 Crypto Cold Vault', es: 'Boveda Genesis 2009', zh: '2009 创世硬件密钥匣', fr: 'Coffre Crypto 2009', de: 'Genesis-Tresor 2009', pt: 'Cofre Cripto 2009' }
  },
  alchemist_codex: {
    key: 'alchemist_codex',
    districtIdx: 6,
    imageKey: 'relic_alchemist_codex',
    startBid: 2760,
    baseValue: 7800,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1598 Star Codex Vellum', es: 'Codice Estelar 1598', zh: '1598 金箔天体星图典', fr: 'Codex Stellaire 1598', de: 'Sternen-Kodex 1598', pt: 'Codice Estelar 1598' }
  },
  lunar_seismometer: {
    key: 'lunar_seismometer',
    districtIdx: 6,
    imageKey: 'relic_lunar_seismometer',
    startBid: 2940,
    baseValue: 8300,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1970 Lunar Seismometer', es: 'Sismometro Lunar 1970', zh: '1970 登月月震仪备份', fr: 'Sismometre Lunaire', de: 'Mond-Seismometer 1970', pt: 'Sismometro Lunar 1970' }
  },
  antikythera_orrery: {
    key: 'antikythera_orrery',
    districtIdx: 6,
    imageKey: 'relic_antikythera_orrery',
    startBid: 3150,
    baseValue: 8900,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Bronze Gear Orrery', es: 'Planetario de Bronce', zh: '古铜天文齿轮仪', fr: 'Planetaire Bronze', de: 'Bronze-Planetarium', pt: 'Planetario Bronze' }
  },
  intel_4004: {
    key: 'intel_4004',
    districtIdx: 7,
    imageKey: 'relic_intel_4004',
    startBid: 3320,
    baseValue: 9400,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1971 Ceramic C4004 CPU', es: 'CPU Ceramico 1971', zh: '1971 陶瓷 C4004 芯片', fr: 'CPU Ceramique 1971', de: 'Keramik-CPU 1971', pt: 'CPU Ceramica 1971' }
  },
  apple_1: {
    key: 'apple_1',
    districtIdx: 7,
    imageKey: 'relic_apple_1',
    startBid: 3500,
    baseValue: 9900,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1976 Pioneer Micro PCB', es: 'Placa Micro 1976', zh: '1976 手焊初代主板', fr: 'Carte Micro 1976', de: 'Pionier-Platine 1976', pt: 'Placa Micro 1976' }
  },
  euv_wafer: {
    key: 'euv_wafer',
    districtIdx: 7,
    imageKey: 'relic_euv_wafer',
    startBid: 3680,
    baseValue: 10400,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '3nm Silicon Litho Wafer', es: 'Oblea Litografica 3nm', zh: '3纳米极紫外光刻晶圆', fr: 'Wafer Silicium 3nm', de: '3nm-Silizium-Wafer', pt: 'Wafer Silicio 3nm' }
  },
  magnetic_core_plane: {
    key: 'magnetic_core_plane',
    districtIdx: 7,
    imageKey: 'relic_magnetic_core_plane',
    startBid: 3400,
    baseValue: 9600,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1964 Ferrite Core Matrix', es: 'Matriz Ferrita 1964', zh: '1964 磁芯存储矩阵', fr: 'Matrice Ferrite 1964', de: 'Ferritkern-Matrix 1964', pt: 'Matriz Ferrite 1964' }
  },
  quantum_cryo_stage: {
    key: 'quantum_cryo_stage',
    districtIdx: 7,
    imageKey: 'relic_quantum_cryo_stage',
    startBid: 3600,
    baseValue: 10150,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Gold Cryo Quantum Stage', es: 'Etapa Cuantica Dorada', zh: '镀金量子稀释吊篮', fr: 'Etage Quantique Or', de: 'Quanten-Kryostufe', pt: 'Estagio Quantico Ouro' }
  },
  cyber_glove_proto: {
    key: 'cyber_glove_proto',
    districtIdx: 7,
    imageKey: 'relic_cyber_glove_proto',
    startBid: 3820,
    baseValue: 10800,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1989 Fiber VR Glove', es: 'Guante Fibra VR 1989', zh: '1989 光纤虚拟手套', fr: 'Gant Fibre VR 1989', de: 'VR-Faserhandschuh 1989', pt: 'Luva Fibra VR 1989' }
  },
  illusionist_chest: {
    key: 'illusionist_chest',
    districtIdx: 8,
    imageKey: 'relic_illusionist_chest',
    startBid: 3980,
    baseValue: 11250,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1888 Illusionist Coffret', es: 'Cofre Ilusionismo 1888', zh: '1888 魔术师机关箱', fr: 'Coffret Magie 1888', de: 'Magier-Schatulle 1888', pt: 'Cofre Ilusionista 1888' }
  },
  submini_brass_camera: {
    key: 'submini_brass_camera',
    districtIdx: 8,
    imageKey: 'relic_submini_brass_camera',
    startBid: 4120,
    baseValue: 11650,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1958 Matchbox Brass Cam', es: 'Camara Miniatura 1958', zh: '1958 火柴盒铜相机', fr: 'Micro-Camera 1958', de: 'Streichholz-Kamera', pt: 'Micro Camera 1958' }
  },
  automaton_bird: {
    key: 'automaton_bird',
    districtIdx: 8,
    imageKey: 'relic_automaton_bird',
    startBid: 4280,
    baseValue: 12100,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1785 Singing-Bird Box', es: 'Caja Pajaro Autom. 1785', zh: '1785 珐琅机械鸣鸟盒', fr: 'Boite Oiseau 1785', de: 'Singvogeldose 1785', pt: 'Caixa Passaro 1785' }
  },
  emerald_mariner_compass: {
    key: 'emerald_mariner_compass',
    districtIdx: 8,
    imageKey: 'relic_emerald_mariner_compass',
    startBid: 4400,
    baseValue: 12450,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1715 Emerald Compass', es: 'Brujula Esmeralda 1715', zh: '1715 祖母绿太阳罗盘', fr: 'Boussole Emeraude', de: 'Smaragd-Kompass 1715', pt: 'Bussola Esmeralda' }
  },
  rosewood_puzzle_sphere: {
    key: 'rosewood_puzzle_sphere',
    districtIdx: 8,
    imageKey: 'relic_rosewood_puzzle_sphere',
    startBid: 4540,
    baseValue: 12850,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1850 Zodiac Puzzle Orb', es: 'Esfera Zodiaco 1850', zh: '1850 紫檀十二星宫球', fr: 'Sphere Zodiaque 1850', de: 'Zodiak-Kugel 1850', pt: 'Esfera Zodiaco 1850' }
  },
  jeweled_kaleidoscope: {
    key: 'jeweled_kaleidoscope',
    districtIdx: 8,
    imageKey: 'relic_jeweled_kaleidoscope',
    startBid: 4680,
    baseValue: 13250,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1872 Gem Kaleidoscope', es: 'Caleidoscopio Joya 1872', zh: '1872 宝石花窗万花筒', fr: 'Kaleidoscope Joyau', de: 'Edelstein-Kaleidoskop', pt: 'Caleidoscopio Joia' }
  },
  meteorite_star_medallion: {
    key: 'meteorite_star_medallion',
    districtIdx: 9,
    imageKey: 'relic_meteorite_star_medallion',
    startBid: 4820,
    baseValue: 13650,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: 'Star Iron Medallion', es: 'Medallon Meteorito', zh: '前1350 陨铁纯金星盘', fr: 'Medaillon Meteorite', de: 'Sterneneisen-Medaillon', pt: 'Medalhao Meteorito' }
  },
  lunar_dust_canister: {
    key: 'lunar_dust_canister',
    districtIdx: 9,
    imageKey: 'relic_lunar_dust_canister',
    startBid: 5000,
    baseValue: 14150,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1971 Lunar Dust Canister', es: 'Capsula Polvo Lunar', zh: '1971 真空月壤样本罐', fr: 'Capsule Lunaire 1971', de: 'Mondstaub-Kapsel 1971', pt: 'Capsula Lunar 1971' }
  },
  mirror_codex_leaf: {
    key: 'mirror_codex_leaf',
    districtIdx: 9,
    imageKey: 'relic_mirror_codex_leaf',
    startBid: 5200,
    baseValue: 14750,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1506 Flight Codex Leaf', es: 'Folio Espejo Vuelo 1506', zh: '1506 镜像飞翼手稿珍页', fr: 'Feuillet Vol 1506', de: 'Flugkodex-Blatt 1506', pt: 'Folha Voo 1506' }
  },
  peacock_clock_egg: {
    key: 'peacock_clock_egg',
    districtIdx: 9,
    imageKey: 'relic_peacock_clock_egg',
    startBid: 5400,
    baseValue: 15300,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1902 Crystal Peacock Egg', es: 'Huevo Pavo Real 1902', zh: '1902 水晶开屏孔雀钟蛋', fr: 'Oeuf Paon Cristal', de: 'Kristall-Pfauenei 1902', pt: 'Ovo Pavao Cristal' }
  },
  mars_stereo_cam: {
    key: 'mars_stereo_cam',
    districtIdx: 9,
    imageKey: 'relic_mars_stereo_cam',
    startBid: 5600,
    baseValue: 15900,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1997 Mars Stereo Camera', es: 'Camara Marciana 1997', zh: '1997 火星车双目相机', fr: 'Camera Mars 1997', de: 'Mars-Stereokamera 1997', pt: 'Camera Marte 1997' }
  },
  platonic_orrery: {
    key: 'platonic_orrery',
    districtIdx: 9,
    imageKey: 'relic_platonic_orrery',
    startBid: 5850,
    baseValue: 16600,
    layers: ['grime', 'rust', 'polish'],
    titles: { en: '1612 Gold Celestial Orb', es: 'Esfera Platonica 1612', zh: '1612 柏拉图纯金天体仪', fr: 'Sphere Celeste 1612', de: 'Himmelssphaere 1612', pt: 'Esfera Celeste 1612' }
  }
};

export const V4_RELIC_LIST = Object.values(V4_RELICS);
export const V4_RELIC_KEYS = Object.keys(V4_RELICS);

export const RIVAL_PROFILES = [
  {
    id: 'joe',
    name: { en: 'Joe', es: 'Joe', zh: '老乔', fr: 'Joe', de: 'Joe', pt: 'Joe' },
    sprites: {
      neutral: 'rival_joe_neutral',
      bid: 'rival_joe_bid',
      fold: 'rival_joe_fold'
    }
  },
  {
    id: 'tex',
    name: { en: 'Tex', es: 'Tex', zh: '泰克斯', fr: 'Tex', de: 'Tex', pt: 'Tex' },
    sprites: {
      neutral: 'rival_tex_neutral',
      bid: 'rival_tex_bid',
      fold: 'rival_tex_fold'
    }
  }
];

export const BUYER_PROFILES = [
  {
    id: 'arthur',
    name: { en: 'Arthur', es: 'Arturo', zh: '亚瑟', fr: 'Arthur', de: 'Arthur', pt: 'Artur' },
    offerBias: 1.02,
    capMult: 1.24,
    detectChance: 0.54,
    eyeTagKey: 'counter.eye.mid',
    sprites: {
      neutral: 'buyer_arthur_neutral',
      happy: 'buyer_arthur_happy',
      annoyed: 'buyer_arthur_annoyed'
    }
  },
  {
    id: 'victoria',
    name: { en: 'Victoria', es: 'Victoria', zh: '维多利亚', fr: 'Victoria', de: 'Victoria', pt: 'Vitoria' },
    offerBias: 1.06,
    capMult: 1.28,
    detectChance: 0.78,
    eyeTagKey: 'counter.eye.sharp',
    sprites: {
      neutral: 'buyer_victoria_neutral',
      happy: 'buyer_victoria_happy',
      annoyed: 'buyer_victoria_annoyed'
    }
  },
  {
    id: 'marcus',
    name: { en: 'Marcus', es: 'Marcos', zh: '马库斯', fr: 'Marc', de: 'Markus', pt: 'Marcos' },
    offerBias: 0.98,
    capMult: 1.22,
    detectChance: 0.32,
    eyeTagKey: 'counter.eye.easy',
    sprites: {
      neutral: 'buyer_marcus_neutral',
      happy: 'buyer_marcus_happy',
      annoyed: 'buyer_marcus_annoyed'
    }
  },
  {
    id: 'helena',
    name: { en: 'Helena', es: 'Elena', zh: '海伦娜', fr: 'Helene', de: 'Helena', pt: 'Helena' },
    offerBias: 1.04,
    capMult: 1.26,
    detectChance: 0.92,
    eyeTagKey: 'counter.eye.eagle',
    sprites: {
      neutral: 'buyer_helena_neutral',
      happy: 'buyer_helena_happy',
      annoyed: 'buyer_helena_annoyed'
    }
  }
];

export const UPGRADE_DEFS = {
  radius: {
    id: 'radius',
    maxLevel: 5,
    costs: [0, 350, 750, 1400, 2400],
    values: [1.0, 1.18, 1.36, 1.54, 1.75]
  },
  power: {
    id: 'power',
    maxLevel: 5,
    costs: [0, 400, 850, 1550, 2600],
    values: [1.0, 1.22, 1.45, 1.70, 2.0]
  },
  patience: {
    id: 'patience',
    maxLevel: 5,
    costs: [0, 320, 700, 1300, 2200],
    values: [3, 4, 4, 5, 5],
    capBonus: [0, 0.04, 0.09, 0.14, 0.20]
  },
  gallery: {
    id: 'gallery',
    maxLevel: 5,
    costs: [0, 380, 920, 2100, 4400],
    values: [1.0, 1.30, 1.65, 2.05, 2.50]
  }
};

export const PROVENANCE_AFFIXES = {
  standard_issue: {
    id: 'standard_issue',
    mult: 1.12,
    weight: 0.24,
    decalKey: 'decal_wax_seal',
    buyerBias: null,
    label: { en: 'UV Verified +12%', es: 'Verificado UV +12%', zh: '紫光验真 +12%', fr: 'Verifie UV +12%', de: 'UV Geprueft +12%', pt: 'Verificado UV +12%' }
  },
  estate_crest: {
    id: 'estate_crest',
    mult: 1.38,
    weight: 0.16,
    decalKey: 'decal_wax_seal',
    buyerBias: null,
    label: { en: 'Estate Wax Crest +38%', es: 'Escudo Lacre +38%', zh: '名门火漆徽章 +38%', fr: 'Sceau Cire +38%', de: 'Wachssiegel +38%', pt: 'Selo Cera +38%' }
  },
  prototype_serial: {
    id: 'prototype_serial',
    mult: 1.56,
    weight: 0.12,
    decalKey: 'decal_serial_plate',
    buyerBias: 'arthur',
    label: { en: 'Prototype #003 +56%', es: 'Prototipo #003 +56%', zh: '试制编号 #003 +56%', fr: 'Prototype #003 +56%', de: 'Prototyp #003 +56%', pt: 'Prototipo #003 +56%' }
  },
  master_signed: {
    id: 'master_signed',
    mult: 1.48,
    weight: 0.12,
    decalKey: 'decal_archive_label',
    buyerBias: 'victoria',
    label: { en: 'Master Signed +48%', es: 'Firma Maestro +48%', zh: '名匠亲签铭牌 +48%', fr: 'Signe Maitre +48%', de: 'Signiert +48%', pt: 'Assinado +48%' }
  },
  museum_archive: {
    id: 'museum_archive',
    mult: 1.44,
    weight: 0.10,
    decalKey: 'decal_archive_label',
    buyerBias: 'helena',
    label: { en: 'Archive Tag +44%', es: 'Etiqueta Archivo +44%', zh: '馆藏老编目 +44%', fr: 'Etiquette +44%', de: 'Archivmarke +44%', pt: 'Etiqueta +44%' }
  },
  rare_misstrike: {
    id: 'rare_misstrike',
    mult: 1.80,
    weight: 0.06,
    decalKey: 'decal_serial_plate',
    buyerBias: null,
    label: { en: 'Error Misstrike +80%', es: 'Acunacion Rara +80%', zh: '绝版错版印记 +80%', fr: 'Frappe Rare +80%', de: 'Fehlpraegung +80%', pt: 'Cunho Raro +80%' }
  },
  grey_provenance: {
    id: 'grey_provenance',
    mult: 1.18,
    weight: 0.06,
    decalKey: 'decal_serial_plate',
    buyerBias: 'marcus',
    label: { en: 'Filed Serial +18%', es: 'Serie Limada +18%', zh: '地下暗线磨号 +18%', fr: 'Serie Limee +18%', de: 'Gefeilte Nr. +18%', pt: 'Serie Raspada +18%' }
  },
  cinema_hero_prop: {
    id: 'cinema_hero_prop',
    mult: 1.54,
    weight: 0.06,
    decalKey: 'decal_archive_label',
    buyerBias: 'marcus',
    label: { en: 'Cinema Hero Prop +54%', es: 'Atrezzo Cine +54%', zh: '影史实拍道具 +54%', fr: 'Accessoire +54%', de: 'Filmrequisit +54%', pt: 'Adereco +54%' }
  }
};

export const HIDDEN_CACHES = {
  cipher_ledger: {
    id: 'cipher_ledger',
    imageKey: 'cache_cipher_ledger',
    bonusRatio: 0.34,
    title: { en: 'Cipher Ledger', es: 'Libro Cifrado', zh: '暗格密码账本', fr: 'Carnet Code', de: 'Geheimbuch', pt: 'Livro Cifrado' }
  },
  bullion_coin: {
    id: 'bullion_coin',
    imageKey: 'cache_bullion_coin',
    bonusRatio: 0.42,
    title: { en: 'Gold Sovereign', es: 'Moneda de Oro', zh: '夹层古金币', fr: 'Souverain Or', de: 'Goldmuenze', pt: 'Soberano Ouro' }
  },
  microfilm_capsule: {
    id: 'microfilm_capsule',
    imageKey: 'cache_microfilm_capsule',
    bonusRatio: 0.32,
    title: { en: 'Microfilm Tube', es: 'Capsula Microfilm', zh: '缩微胶卷铜管', fr: 'Tube Microfilm', de: 'Mikrofilm-Kapsel', pt: 'Tubo Microfilme' }
  },
  wax_signet: {
    id: 'wax_signet',
    imageKey: 'cache_wax_signet',
    bonusRatio: 0.36,
    title: { en: 'Gold Signet Ring', es: 'Anillo Heradico', zh: '纹章金印戒', fr: 'Chevaliere Or', de: 'Siegelring', pt: 'Anel Sineta' }
  },
  meteor_shard: {
    id: 'meteor_shard',
    imageKey: 'cache_meteor_shard',
    bonusRatio: 0.44,
    title: { en: 'Meteorite Slice', es: 'Fragmento Meteorito', zh: '伴生陨铁片', fr: 'Eclat Meteorite', de: 'Meteorit-Splitter', pt: 'Fatia Meteorito' }
  },
  silk_cipher_scroll: {
    id: 'silk_cipher_scroll',
    imageKey: 'cache_silk_cipher_scroll',
    bonusRatio: 0.38,
    title: { en: 'Silk Cipher Scroll', es: 'Pergamino Seda', zh: '桑蚕丝密卷', fr: 'Parchemin Soie', de: 'Seidenrolle', pt: 'Pergaminho Seda' }
  }
};

export const AUCTION_MUTATORS = {
  standard: {
    id: 'standard',
    weight: 0.42,
    label: { en: 'Standard Lot', es: 'Subasta Normal', zh: '常规拍场', fr: 'Lot Standard', de: 'Standard-Auktion', pt: 'Lote Padrao' }
  },
  blackout: {
    id: 'blackout',
    weight: 0.15,
    label: { en: 'Dark Vault (-12% Rebate)', es: 'Boveda Oscura (-12%)', zh: '断电暗仓 · 返12%', fr: 'Chambre Noire (-12%)', de: 'Dunkelkammer (-12%)', pt: 'Cofre Escuro (-12%)' }
  },
  fast_gavel: {
    id: 'fast_gavel',
    weight: 0.15,
    label: { en: 'Blitz 9s · 1.5x Trap', es: 'Mazo 9s · 1.5x Trampa', zh: '闪电9秒 · 1.5x赏', fr: 'Blitz 9s · 1.5x Piege', de: 'Blitz 9s · 1.5x Falle', pt: 'Blitz 9s · 1.5x Armad.' }
  },
  estate_sealed: {
    id: 'estate_sealed',
    weight: 0.14,
    label: { en: 'VIP Seal (Rare Affix)', es: 'Lote VIP (Raro)', zh: '名门封存 · 必出印', fr: 'Lot VIP (Rare)', de: 'VIP-Siegel (Rar)', pt: 'Lote VIP (Raro)' }
  },
  double_haul: {
    id: 'double_haul',
    weight: 0.14,
    label: { en: 'Bonus Side-Crate', es: 'Caja Extra', zh: '双拼连环仓 · 附箱', fr: 'Caisse Bonus', de: 'Extra-Kiste', pt: 'Caixa Extra' }
  }
};

export const COMMISSION_TEMPLATES = [
  {
    id: 'bluff_hunter',
    kind: 'bluff_trap',
    target: 1,
    rewardCash: 320,
    title: { en: 'Trap a Rival in Auction', es: 'Atrapa un Rival', zh: '拍场设局坑对手 1 次', fr: 'Pieger un Rival', de: 'Rivale in Falle locken', pt: 'Enganar um Rival' }
  },
  {
    id: 'scam_artist',
    kind: 'scam_win',
    target: 1,
    rewardCash: 480,
    title: { en: 'Pass Off a Fake at Counter', es: 'Cuela una Copia', zh: '柜台成功售假 1 次', fr: 'Vendre une Copie', de: 'Kopie unterjubeln', pt: 'Passar Copia no Balcao' }
  },
  {
    id: 'honest_replica',
    kind: 'honest_replica',
    target: 1,
    rewardCash: 380,
    title: { en: 'Sell an Honest Stamped Fake', es: 'Vende Copia Honesta', zh: '诚实盖仿品章成交 1 次', fr: 'Vendre Copie Honnete', de: 'Ehrliche Kopie verkaufen', pt: 'Vender Copia Honesta' }
  },
  {
    id: 'zero_scratch',
    kind: 'zero_scratch',
    target: 2,
    rewardCash: 550,
    title: { en: 'Sell 2 Zero-Scratch Grade A+', es: '2 Sin Aranazos A+', zh: '零划伤 A+ 成交 2 次', fr: '2 Sans Rayure A+', de: '2 Kratzerfrei A+', pt: '2 Sem Riscos A+' }
  },
  {
    id: 'cache_finder',
    kind: 'cache_found',
    target: 1,
    rewardCash: 360,
    title: { en: 'Open 1 Hidden Secret Cache', es: 'Abre 1 Caja Oculta', zh: '工坊开启暗格夹层 1 次', fr: 'Ouvrir 1 Cachette', de: '1 Geheimfach oeffnen', pt: 'Abrir 1 Fundo Falso' }
  },
  {
    id: 'gallery_curator',
    kind: 'gallery_enshrine',
    target: 2,
    rewardCash: 450,
    title: { en: 'Enshrine 2 Relics in Gallery', es: 'Expon 2 Reliquias', zh: '博物馆入馆 2 件藏品', fr: 'Exposer 2 Reliques', de: '2 Relikte ausstellen', pt: 'Expor 2 Reliquias' }
  }
];

export function getRelic(key) {
  return V4_RELICS[key] || V4_RELICS.gramophone;
}

export function getDistrict(idx) {
  return V4_DISTRICTS[idx] || V4_DISTRICTS[0];
}

export function getRelicTitle(key, lang = 'en') {
  const relic = getRelic(key);
  return relic.titles[lang] || relic.titles.en;
}

export function getDistrictName(idx, lang = 'en') {
  const d = getDistrict(idx);
  return d.name[lang] || d.name.en;
}

export function getReplicaBaseValue(relicKey) {
  const relic = getRelic(relicKey);
  return Math.max(45, Math.round((relic.baseValue * 0.36) / 5) * 5);
}
