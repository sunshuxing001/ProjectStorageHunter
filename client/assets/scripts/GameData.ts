import { sys, Node, Layers, UITransform } from 'cc';
import { I18n, Language } from './I18n';

export function make2D(node: Node): Node {
    if (!node) return node;
    node.layer = Layers.Enum.UI_2D;
    if (!node.getComponent(UITransform)) {
        node.addComponent(UITransform);
    }
    for (const child of node.children) {
        make2D(child);
    }
    return node;
}

export function create2DNode(name?: string): Node {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    node.addComponent(UITransform);
    return node;
}

export enum GameState {
    BOOT = 'BOOT',
    HUB_GARAGE = 'HUB_GARAGE',
    AUCTION = 'AUCTION',
    SEARCH_PEELING = 'SEARCH_PEELING',
    RESTORATION = 'RESTORATION',
    APPRAISAL_SALE = 'APPRAISAL_SALE',
}

export type CleanToolType = 'sponge' | 'wirebrush' | 'ultrasonic' | 'polish';

export interface StampRect {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface LocalizedText {
    en: string;
    es: string;
    zh: string;
}

export interface ItemConfig {
    id: string;
    name: LocalizedText;
    origin: LocalizedText;
    description: LocalizedText;
    tier: number;
    baseValue: number;
    rarity: 'Common' | 'Rare' | 'Legendary';
    cleanTex: string;
    dirtyTex: string;
    width: number;
    height: number;
    stampName: LocalizedText;
    stampRect: StampRect;
    category?: 'militaria' | 'luxury' | 'tech' | 'arms';
    isCounterfeit?: boolean;
    replicaName?: LocalizedText;
    replicaValue?: number;
}

export interface SecondaryItem {
    id: string;
    name: LocalizedText;
    iconEmoji: string;
    estValue: number;
    description: LocalizedText;
}

export interface SalvageJunk {
    name: LocalizedText;
    iconEmoji: string;
    value: number;
    description: LocalizedText;
}

export interface MysterySafeItem {
    id: string;
    name: LocalizedText;
    iconEmoji: string;
    baseValue: number;
    era: string;
}

export interface MysterySafeConfig {
    id: string;
    name: LocalizedText;
    iconEmoji: string;
    imagePath: string;
    flipValue: number;
    locksmithCost: number;
    possibleItems: MysterySafeItem[];
}

export interface StorageUnitConfig {
    tier: number;
    id: string;
    name: LocalizedText;
    entryFee: number;
    itemId: string;
    estValueMin: number;
    estValueMax: number;
    trueValue: number;
    debrisCount: number;
    description: LocalizedText;
    clueDoor: LocalizedText;
    clueTag: LocalizedText;
    iconEmoji: string;
    salvageJunk: SalvageJunk;
    secondaryItems: SecondaryItem[];
    mysterySafe?: MysterySafeConfig;
}

export interface BidEvent {
    bidderId: string;
    bidderName: string;
    bidderTitle: string;
    amount: number;
    timestamp: number;
    isLocalPlayer: boolean;
}

export interface AuctionRoomState {
    roomId: string;
    mode: 'single_player_tour' | 'online_pvp';
    unit: StorageUnitConfig;
    currentBid: number;
    highestBidderId: string;
    highestBidderName: string;
    isLocalLeading: boolean;
    remainingSeconds: number;
    isFinished: boolean;
    winnerId: string | null;
}

export interface IMultiplayerAuctionAdapter {
    joinRoom(roomId: string, playerName: string): Promise<AuctionRoomState>;
    placeBid(amount: number): Promise<boolean>;
    passTurn(): void;
    onRoomStateUpdate(callback: (state: AuctionRoomState) => void): void;
    onBidEvent(callback: (event: BidEvent) => void): void;
    disconnect(): void;
}

export interface GhostCompetitor {
    name: string;
    title: LocalizedText;
    avatarCol: string;
    aggression: number;
    patience: number;
    budgetMultiplier: number;
}

export interface PlayerProfile {
    cash: number;
    reputation: number;
    garageLevel: number;
    itemsRestored: number;
    totalEarnings: number;
    unlockedTiers: number;
    trophies: string[];
}

export interface RestorationResult {
    item: ItemConfig;
    cleanliness: number;     // 0.0 - 1.0
    mudCleanPct: number;     // 0 - 100
    rustCleanPct: number;    // 0 - 100
    lusterPct: number;       // 0 - 100
    scratchCount: number;    // Count of scratches from overbrushing
    stampFound: boolean;     // Whether the hidden stamp was uncovered
    grade: 'S' | 'A' | 'B' | 'C' | 'D';
    gradeLabel: string;
}

export class GameData {
    public static readonly ITEMS: Record<string, ItemConfig> = {
        'boombox': {
            id: 'boombox',
            name: {
                en: '1984 Retro Dual-Deck Boombox',
                es: 'Radiocasete Retro Doble Pletina 1984',
                zh: '80年代经典双卡收录机'
            },
            origin: {
                en: 'Era: 1984 · Origin: Tokyo, Japan',
                es: 'Año: 1984 · Origen: Tokio, Japón',
                zh: '年代：1984 · 产地：日本东京'
            },
            description: {
                en: 'Locked in a mechanic locker for 35 years. Heavily caked with battery acid corrosion and dirt. Scrubbing reveals brushed chrome finish.',
                es: 'Guardado en un taller durante 35 años. Cubierto de corrosión de batería y lodo seco. El pulido revela un acabado de cromo cepillado.',
                zh: '封存在机修车间 35 年，机身覆盖厚重的陈泥与电池酸蚀黑锈。擦除后展现高级镀铬金属拉丝外壳。'
            },
            tier: 1,
            baseValue: 280,
            rarity: 'Common',
            cleanTex: 'items/boombox_clean',
            dirtyTex: 'items/boombox_dirty',
            width: 420,
            height: 280,
            stampName: {
                en: '1984 Tokyo Gold Inspection Seal',
                es: 'Sello Dorado de Inspección Tokio 1984',
                zh: '1984 原厂镀金防伪标签'
            },
            stampRect: { x: 220, y: 130, w: 60, h: 25 }
        },
        'watch': {
            id: 'watch',
            name: {
                en: 'Victorian 1888 Royal Skeleton Watch',
                es: 'Reloj de Bolsillo Real Victoriano 1888',
                zh: '维多利亚 1888 皇家镂空怀表'
            },
            origin: {
                en: 'Era: 1888 · Origin: London, England',
                es: 'Año: 1888 · Origen: Londres, Inglaterra',
                zh: '年代：1888 · 产地：英国伦敦'
            },
            description: {
                en: 'Solid brass case oxidized with century-old patina and verdigris. Highly intricate skeleton escapement with genuine royal seal.',
                es: 'Caja de latón macizo oxidada con pátina centenaria. Mecanismo esqueleto intrincado con sello real auténtico.',
                zh: '纯铜外壳经历了百年氧化铜绿与顽固黑锈，内部雕花极其精湛，藏有皇室纯金火漆钢印。'
            },
            tier: 2,
            baseValue: 650,
            rarity: 'Rare',
            cleanTex: 'items/watch_clean',
            dirtyTex: 'items/watch_dirty',
            width: 340,
            height: 380,
            stampName: {
                en: '1888 London Royal Guild Hallmark',
                es: 'Sello Real del Gremio de Londres 1888',
                zh: '1888 伦敦皇家纯金钢印'
            },
            stampRect: { x: 230, y: 190, w: 40, h: 30 }
        },
        'sword': {
            id: 'sword',
            name: {
                en: 'Antique Edo Bizen Osafune Katana',
                es: 'Katana Antigua Edo Bizen Osafune',
                zh: '幕末锻造备前长船古刀'
            },
            origin: {
                en: 'Era: 1860 · Origin: Bizen Province, Japan',
                es: 'Año: 1860 · Origen: Provincia Bizen, Japón',
                zh: '年代：1860 · 产地：日本备前国'
            },
            description: {
                en: 'Masterpiece blade preserved with hardened wax and deep carbon rust. Tang contains master swordsmith engraved signature.',
                es: 'Espada maestra conservada con cera endurecida y óxido profundo. La empuñadura contiene la firma del maestro herrero.',
                zh: '传世宝刀，刀身因年代久远封存氧化出斑驳黑锈与干涸封蜡。刃口藏有工匠花押手签。'
            },
            tier: 3,
            baseValue: 980,
            rarity: 'Legendary',
            cleanTex: 'items/sword_clean',
            dirtyTex: 'items/sword_dirty',
            width: 440,
            height: 440,
            stampName: {
                en: 'Bizen Osafune Master Signature',
                es: 'Firma del Maestro Bizen Osafune',
                zh: '备前国长船派名工花押'
            },
            stampRect: { x: 235, y: 310, w: 30, h: 40 }
        }
    };

    public static readonly STORAGE_TIERS: StorageUnitConfig[] = [
        {
            tier: 1,
            id: 'mechanic',
            name: {
                en: 'Mechanic Lockup (Unit #104)',
                es: 'Taller Mecánico (Unidad #104)',
                zh: '老无线电工程师车库 (104号)'
            },
            entryFee: 280,
            itemId: 'boombox',
            estValueMin: 800,
            estValueMax: 1600,
            trueValue: 1450,
            debrisCount: 6,
            description: {
                en: 'Locked for 35+ years. Shelves crammed with electronic vacuum tubes, cassette cases, and heavy machinery.',
                es: 'Cerrado por más de 35 años. Repisas llenas de tubos de vacío, cintas y piezas industriales.',
                zh: '封存超过 35 年，货架摆满各种复古元器件与磁带盒。'
            },
            clueDoor: {
                en: 'Doorway Clue: Heavy metallic handle reflection',
                es: 'Pista de Puerta: Reflejo de manija metálica pesada',
                zh: '门缝线索：露出一角厚重的金属把手'
            },
            clueTag: {
                en: 'Locker Tag: 1984 Industrial import from Tokyo',
                es: 'Etiqueta: Importación industrial de Tokio 1984',
                zh: '遗留标签：1984 年日本进口工业品'
            },
            iconEmoji: '📻',
            salvageJunk: {
                name: {
                    en: 'Bulk Vintage Wiring & Scrap Metal Crate',
                    es: 'Caja de Cables Vintage y Metal de Desecho',
                    zh: '成捆老电线与杂物废铜箱'
                },
                iconEmoji: '🧰',
                value: 190,
                description: {
                    en: 'Instant liquidation to industrial recycling scrap yard.',
                    es: 'Liquidación inmediata en el centro de reciclaje.',
                    zh: '一键清运至废品回收站变现。'
                }
            },
            secondaryItems: [
                {
                    id: 'sec_skateboard',
                    name: {
                        en: '1982 Santa Monica Pro Skateboard',
                        es: 'Monopatín Pro Santa Mónica 1982',
                        zh: '1982 圣莫尼卡经典复古滑板'
                    },
                    iconEmoji: '🛹',
                    estValue: 240,
                    description: {
                        en: 'Original maple deck with vintage grip tape in decent shape.',
                        es: 'Tabla original de arce con lija vintage bien conservada.',
                        zh: '原厂枫木板身，砂纸与轮桥成色优良，滑板爱好者心头好。'
                    }
                },
                {
                    id: 'sec_camera',
                    name: {
                        en: 'Mechanical 35mm Rangefinder Camera',
                        es: 'Cámara Telemétrica Mecánica de 35mm',
                        zh: '复古 35mm 机械旁轴胶卷相机'
                    },
                    iconEmoji: '📷',
                    estValue: 360,
                    description: {
                        en: 'Shutter clicks smoothly, brass gears intact.',
                        es: 'Obturador funciona suavemente, engranajes de latón intactos.',
                        zh: '快门咬合清脆，机械过片顺畅，二手相机集市抢手货。'
                    }
                }
            ]
        },
        {
            tier: 2,
            id: 'mansion',
            name: {
                en: 'Old Concession Clock Vault (#217)',
                es: 'Cámara de Relojes Antigua (#217)',
                zh: '旧租界老钟表庄密室 (217号)'
            },
            entryFee: 650,
            itemId: 'watch',
            estValueMin: 1800,
            estValueMax: 3200,
            trueValue: 2850,
            debrisCount: 6,
            description: {
                en: 'Solid mahogany armoire firmly locked. Floor scattered with micro gears, velvet pouches, and oiled wrapping parchment.',
                es: 'Armario de caoba maciza bien cerrado. Suelo con engranajes de precisión y bolsas de terciopelo.',
                zh: '老式红木柜紧锁，地面散落精密齿轮与油纸包装盒。'
            },
            clueDoor: {
                en: 'Doorway Clue: Gilded brass luster and velvet cloth',
                es: 'Pista de Puerta: Brillo de latón dorado y terciopelo',
                zh: '门缝线索：黄铜底座反光与天鹅绒内衬'
            },
            clueTag: {
                en: 'Locker Tag: London Royal Guild archival wax stamp',
                es: 'Etiqueta: Sello de archivo Real de Londres',
                zh: '遗留标签：伦敦皇家古董行历史留档印章'
            },
            iconEmoji: '⏱️',
            salvageJunk: {
                name: {
                    en: 'Watchmaker Brass Scrap & Velvet Pouches',
                    es: 'Chatarra de Latón de Relojero y Bolsas',
                    zh: '钟表匠废旧铜料与绒布收纳袋'
                },
                iconEmoji: '⚙️',
                value: 340,
                description: {
                    en: 'Sold to local jeweler for parts and smelted brass.',
                    es: 'Vendido a joyero local por piezas y latón fundido.',
                    zh: '送往首饰加工行作为备件及金属熔炼回收。'
                }
            },
            secondaryItems: [
                {
                    id: 'sec_binoculars',
                    name: {
                        en: 'Victorian Brass Field Binoculars',
                        es: 'Prismáticos de Campaña Victoriano',
                        zh: '维多利亚双筒黄铜野战望远镜'
                    },
                    iconEmoji: '🔭',
                    estValue: 450,
                    description: {
                        en: 'Ground optics with leather neckstrap and sun shades.',
                        es: 'Ópticas pulidas con correa de cuero y viseras solares.',
                        zh: '老式光学消色差镜片，附原装牛皮背带。'
                    }
                },
                {
                    id: 'sec_pen',
                    name: {
                        en: '1920s Gilded Fountain Pen Box Set',
                        es: 'Estuche de Pluma Estilográfica 1920',
                        zh: '1920年代 纯金雕花墨水笔礼盒'
                    },
                    iconEmoji: '✒️',
                    estValue: 560,
                    description: {
                        en: '14k solid gold nib with hand-chased filigree barrels.',
                        es: 'Plumilla de oro macizo de 14k con cuerpo grabado a mano.',
                        zh: '14K金尖保存完好，笔身巴洛克缠枝花纹清晰。'
                    }
                }
            ]
        },
        {
            tier: 3,
            id: 'collector',
            name: {
                en: 'Samurai Relic Vault (#309)',
                es: 'Cámara Secreta Samurai (#309)',
                zh: '幕末旧武家收藏库房 (309号)'
            },
            entryFee: 980,
            itemId: 'sword',
            estValueMin: 3500,
            estValueMax: 6000,
            trueValue: 4200,
            debrisCount: 6,
            description: {
                en: 'Covered with heavy paulownia oil paper. Reputed to house concealed master-crafted katanas and imperial lacquerware.',
                es: 'Cubierto con papel encerado pesado. Se rumorea que alberga katanas legendarias y lacas imperiales.',
                zh: '挂满厚重桐油纸，据传藏有锻造师隐匿的名刀与漆器。'
            },
            clueDoor: {
                en: 'Doorway Clue: Sharp razor gleam reflecting in the dark',
                es: 'Pista de Puerta: Destello afilado de hoja en la oscuridad',
                zh: '门缝线索：隐约可见寒光凛冽的刀装折射'
            },
            clueTag: {
                en: 'Locker Tag: Edo period Bizen Osafune signature record',
                es: 'Etiqueta: Registro de firma Bizen Osafune periodo Edo',
                zh: '遗留标签：江户时期备前长船花纹铭'
            },
            iconEmoji: '🗡️',
            salvageJunk: {
                name: {
                    en: 'Rotten Scabbards & Antique Weapon Racks',
                    es: 'Vainas Deterioradas y Armeros Antiguos',
                    zh: '残破漆鞘与百年实木兵器架'
                },
                iconEmoji: '🪵',
                value: 480,
                description: {
                    en: 'Antique timber liquidated to restoration restorers.',
                    es: 'Madera antigua liquidada a restauradores de muebles.',
                    zh: '老桐木与陈年漆件打包给古董家具翻新商。'
                }
            },
            secondaryItems: [
                {
                    id: 'sec_tsuba',
                    name: {
                        en: 'Edo Master Hand-Carved Copper Tsuba',
                        es: 'Tsuba de Cobre Cincelada a Mano Edo',
                        zh: '江户名家手雕双龙透雕铜镡'
                    },
                    iconEmoji: '🛡️',
                    estValue: 850,
                    description: {
                        en: 'Museum-grade sword guard depicting storm dragons.',
                        es: 'Guarda de espada con dragones de tormenta grabados.',
                        zh: '纯铜浮雕双龙戏珠，包浆古朴润泽，藏家重金求购。'
                    }
                },
                {
                    id: 'sec_lacquer',
                    name: {
                        en: 'Meiji Gold Maki-e Document Box',
                        es: 'Caja de Documentos Maki-e Oro Meiji',
                        zh: '明治时期金莳绘沉金文书箱'
                    },
                    iconEmoji: '🍱',
                    estValue: 1100,
                    description: {
                        en: 'High-relief gold dust sprinkled on black urushi lacquer.',
                        es: 'Polvo de oro de alto relieve sobre laca negra urushi.',
                        zh: '黑漆底洒金工艺，描绘松鹤延年，拍卖行热门小件。'
                    }
                }
            ]
        }
    ];

    public static readonly GHOST_COMPETITORS: GhostCompetitor[] = [
        {
            name: 'Bob the Picker',
            title: { en: 'Cautious Bargain Hunter', es: 'Cazador Prudente de Ofertas', zh: '稳健型二手淘金客' },
            avatarCol: '#4A90E2',
            aggression: 0.85,
            patience: 3,
            budgetMultiplier: 1.15
        },
        {
            name: 'Mike Highroller',
            title: { en: 'Speculative Dealer', es: 'Comerciante Especulativo', zh: '激进投机古董商' },
            avatarCol: '#E67E22',
            aggression: 1.20,
            patience: 5,
            budgetMultiplier: 1.45
        },
        {
            name: 'Sarah PawnQueen',
            title: { en: 'Aggressive Collector', es: 'Coleccionista Agresiva', zh: '典当行女霸主' },
            avatarCol: '#9B59B6',
            aggression: 1.40,
            patience: 6,
            budgetMultiplier: 1.70
        }
    ];

    private static readonly SAVE_KEY = 'STORAGE_HUNTER_SAVE_V3';

    public static getProfile(): PlayerProfile {
        try {
            const raw = sys.localStorage.getItem(GameData.SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (typeof parsed.cash === 'number') {
                    return parsed;
                }
            }
        } catch (e) {
            console.warn('[GameData] Failed to load local save, resetting to defaults', e);
        }

        const initial: PlayerProfile = {
            cash: 1250,
            reputation: 1,
            garageLevel: 1,
            itemsRestored: 0,
            totalEarnings: 0,
            unlockedTiers: 1,
            trophies: []
        };
        GameData.saveProfile(initial);
        return initial;
    }

    public static saveProfile(profile: PlayerProfile): void {
        try {
            sys.localStorage.setItem(GameData.SAVE_KEY, JSON.stringify(profile));
        } catch (e) {
            console.warn('[GameData] LocalStorage save failed', e);
        }
    }

    public static getLocalized(text: LocalizedText): string {
        const lang = I18n.currentLang;
        return text[lang] || text.en || '';
    }
}
