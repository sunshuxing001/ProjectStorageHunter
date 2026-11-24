export const V4_LAYERS = ['grime', 'rust', 'polish'];

export const V4_DISTRICTS = [
  {
    id: 'suburban',
    idx: 0,
    accent: 0x38bdf8,
    name: {
      en: 'Suburban Yard',
      es: 'Patio Suburbano',
      zh: '郊区复古仓'
    },
    relicKeys: [
      'gramophone',
      'mechanic',
      'arcade',
      'pinball_glass',
      'folk_guitar',
      'buried_proto_cart'
    ]
  },
  {
    id: 'seaport',
    idx: 1,
    accent: 0x06b6d4,
    name: {
      en: 'Seaport Docks',
      es: 'Muelles del Puerto',
      zh: '海港海关仓'
    },
    relicKeys: [
      'leica',
      'diving',
      'sextant',
      'ship_chronometer',
      'whaler_scrimshaw',
      'sunken_watch_0220'
    ]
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
      zh: '1915 黄铜留声机'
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
      zh: '1984 镀铬收录机'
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
      zh: '1978 经典街机板'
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
      zh: '1977 星空弹珠玻璃'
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
      zh: '1968 手工木吉他'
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
      zh: '1982 黄金游戏卡带'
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
      zh: '1954 银铬旁轴相机'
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
      zh: '1928 纯铜潜水头盔'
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
      zh: '1720 镀金六分仪'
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
      zh: '1892 航海天文钟'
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
      zh: '1848 水手雕花弧牌'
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
      zh: '1912 沉船金怀表'
    }
  }
};

export const V4_RELIC_LIST = Object.values(V4_RELICS);
export const V4_RELIC_KEYS = Object.keys(V4_RELICS);

export const RIVAL_PROFILES = [
  {
    id: 'joe',
    name: { en: 'Joe', es: 'Joe', zh: '老乔' },
    sprites: {
      neutral: 'rival_joe_neutral',
      bid: 'rival_joe_bid',
      fold: 'rival_joe_fold'
    }
  },
  {
    id: 'tex',
    name: { en: 'Tex', es: 'Tex', zh: '泰克斯' },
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
    name: { en: 'Arthur', es: 'Arturo', zh: '亚瑟' },
    offerBias: 1.02,
    capMult: 1.24,
    sprites: {
      neutral: 'buyer_arthur_neutral',
      happy: 'buyer_arthur_happy',
      annoyed: 'buyer_arthur_annoyed'
    }
  },
  {
    id: 'victoria',
    name: { en: 'Victoria', es: 'Victoria', zh: '维多利亚' },
    offerBias: 1.06,
    capMult: 1.28,
    sprites: {
      neutral: 'buyer_victoria_neutral',
      happy: 'buyer_victoria_happy',
      annoyed: 'buyer_victoria_annoyed'
    }
  },
  {
    id: 'marcus',
    name: { en: 'Marcus', es: 'Marcos', zh: '马库斯' },
    offerBias: 0.98,
    capMult: 1.22,
    sprites: {
      neutral: 'buyer_marcus_neutral',
      happy: 'buyer_marcus_happy',
      annoyed: 'buyer_marcus_annoyed'
    }
  },
  {
    id: 'helena',
    name: { en: 'Helena', es: 'Elena', zh: '海伦娜' },
    offerBias: 1.04,
    capMult: 1.26,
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
  }
};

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
