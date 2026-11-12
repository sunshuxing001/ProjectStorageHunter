import { Node, Sprite, SpriteFrame, UITransform, Vec2, Vec3, Color, Graphics, Label, tween, resources, Button } from 'cc';
import { GameData, ItemConfig, StorageUnitConfig, PlayerProfile, make2D } from './GameData';
import { AudioManager } from './AudioManager';

export interface AppraisalCallbacks {
    onSold: (earnings: number, profile: PlayerProfile) => void;
    onKeepTrophy: (item: ItemConfig, profile: PlayerProfile) => void;
    onReturnHub: () => void;
}

interface BuyerOffer {
    id: string;
    name: string;
    title: string;
    multiplier: number;
    quote: string;
    avatarCol: string;
}

export class AppraisalMarket {
    private _rootNode: Node;
    private _item: ItemConfig;
    private _unit: StorageUnitConfig;
    private _cleanliness: number;
    private _profile: PlayerProfile;
    private _callbacks: AppraisalCallbacks;

    private _finalValuation: number = 0;
    private _selectedBuyerIdx: number = 0;
    private _buyers: BuyerOffer[] = [];
    private _hasBargained: boolean = false;
    private _isSold: boolean = false;
    private _moodJitter: number = (Math.random() - 0.5) * 0.16;

    // Continuous adaptive buyer heat & pity (prevents predictable fixed-streak patterns)
    private static _haggleHeat: number = 0;
    private static _hagglePity: number = 0;

    // UI Nodes
    private _valuationLabel: Label | null = null;
    private _offerLabel: Label | null = null;
    private _buyerCards: Node[] = [];
    private _actionPanel: Node | null = null;

    constructor(
        rootNode: Node,
        item: ItemConfig,
        unit: StorageUnitConfig,
        cleanliness: number,
        profile: PlayerProfile,
        callbacks: AppraisalCallbacks
    ) {
        this._rootNode = rootNode;
        this._item = item;
        this._unit = unit;
        this._cleanliness = cleanliness;
        this._profile = profile;
        this._callbacks = callbacks;

        // Calculate valuation from GDD formula with Counterfeit check
        if (item.isCounterfeit) {
            this._finalValuation = item.replicaValue || 35;
        } else {
            const rarityMult = item.rarity === 'Legendary' ? 0.35 : item.rarity === 'Rare' ? 0.20 : 0.05;
            this._finalValuation = Math.floor(item.baseValue * (1 + rarityMult) * Math.max(0.5, cleanliness));
        }

        this._setupBuyers();
        this._buildUI();
    }

    private _setupBuyers(): void {
        this._buyers = [
            {
                id: 'collector',
                name: 'Arthur Sterling',
                title: 'High-End Antique Collector',
                multiplier: 1.05,
                quote: '“The patina on this piece is exquisite! I will pay top dollar.”',
                avatarCol: '#2980B9'
            },
            {
                id: 'pawnbroker',
                name: 'Rick Tanner',
                title: 'Downtown Pawn Specialist',
                multiplier: 0.88,
                quote: '“Look, I gotta make a margin too. That is the best I can do.”',
                avatarCol: '#D35400'
            },
            {
                id: 'billionaire',
                name: 'Lord Montgomery',
                title: 'Eccentric Oil Tycoon',
                multiplier: 3.00,
                quote: '“Money is no object! I must have this for my private gallery!”',
                avatarCol: '#8E44AD'
            }
        ];
    }

    private _buildUI(): void {
        this._rootNode.removeAllChildren();
        this._buyerCards = [];

        // 1. Appraised Item Showcase Card (Top-Left)
        const itemCard = new Node('ItemShowcase');
        this._rootNode.addChild(itemCard);
        itemCard.setPosition(-340, 40);

        const gItem = itemCard.addComponent(Graphics);
        gItem.fillColor = new Color(28, 34, 44, 240);
        gItem.strokeColor = new Color(255, 205, 50, 255);
        gItem.lineWidth = 3;
        gItem.roundRect(-190, -210, 380, 420, 16);
        gItem.fill();
        gItem.stroke();

        // Item Sprite (Pristine clean)
        const spNode = new Node('ItemSprite');
        itemCard.addChild(spNode);
        spNode.setPosition(0, 70);
        const st = spNode.addComponent(UITransform);
        st.setContentSize(220, 180);

        resources.load(`${this._item.cleanTex}/spriteFrame`, SpriteFrame, (err, sf) => {
            if (!err && sf && spNode.isValid) {
                const sp = spNode.addComponent(Sprite);
                sp.spriteFrame = sf;
            }
        });

        // Item Details
        const nameNode = new Node('Name');
        itemCard.addChild(nameNode);
        const nLbl = nameNode.addComponent(Label);
        nLbl.string = GameData.getLocalized(this._item.name);
        nLbl.fontSize = 20;
        nLbl.color = new Color(255, 255, 255, 255);
        nameNode.setPosition(0, -40);

        const subNode = new Node('Sub');
        itemCard.addChild(subNode);
        const sLbl = subNode.addComponent(Label);
        sLbl.string = `${GameData.getLocalized(this._item.origin)} (${this._item.rarity})`;
        sLbl.fontSize = 13;
        sLbl.color = new Color(180, 195, 215, 255);
        subNode.setPosition(0, -65);

        // Valuation Badge
        const valBox = new Node('ValBox');
        itemCard.addChild(valBox);
        valBox.setPosition(0, -130);

        const gVal = valBox.addComponent(Graphics);
        gVal.fillColor = new Color(18, 22, 30, 255);
        gVal.roundRect(-160, -32, 320, 64, 10);
        gVal.fill();

        const vLblNode = new Node('ValLabel');
        valBox.addChild(vLblNode);
        this._valuationLabel = vLblNode.addComponent(Label);
        this._valuationLabel.string = `APPRAISED VALUE:\n$${this._finalValuation}`;
        this._valuationLabel.fontSize = 18;
        this._valuationLabel.color = new Color(46, 204, 113, 255);
        vLblNode.setPosition(0, 0);

        // 2. Buyer Offer Cards (Right Side)
        const buyersContainer = new Node('BuyersContainer');
        this._rootNode.addChild(buyersContainer);
        buyersContainer.setPosition(200, 40);

        this._buyers.forEach((b, idx) => {
            const card = new Node(`BuyerCard_${b.id}`);
            buyersContainer.addChild(card);
            card.setPosition(0, 130 - idx * 125);

            const isVip = b.id === 'billionaire';
            const offerPrice = Math.floor(this._finalValuation * b.multiplier);

            const gCard = card.addComponent(Graphics);
            this._drawBuyerCard(gCard, idx === this._selectedBuyerIdx, isVip);

            // Buyer Name & Title
            const bNameNode = new Node('Name');
            card.addChild(bNameNode);
            const bnLbl = bNameNode.addComponent(Label);
            bnLbl.string = isVip ? `👑 ${b.name} (VIP 3X)` : b.name;
            bnLbl.fontSize = 17;
            bnLbl.color = isVip ? new Color(255, 215, 0, 255) : new Color(240, 245, 255, 255);
            bNameNode.setPosition(-160, 20);

            const bTitleNode = new Node('Title');
            card.addChild(bTitleNode);
            const btLbl = bTitleNode.addComponent(Label);
            btLbl.string = b.title;
            btLbl.fontSize = 12;
            btLbl.color = new Color(160, 175, 195, 255);
            bTitleNode.setPosition(-160, -2);

            // Quote
            const quoteNode = new Node('Quote');
            card.addChild(quoteNode);
            const qLbl = quoteNode.addComponent(Label);
            qLbl.string = b.quote;
            qLbl.fontSize = 11;
            qLbl.color = new Color(200, 215, 230, 220);
            quoteNode.setPosition(-160, -24);

            // Offer Price Tag
            const priceNode = new Node('PriceTag');
            card.addChild(priceNode);
            const pLbl = priceNode.addComponent(Label);
            pLbl.string = `$${offerPrice}`;
            pLbl.fontSize = 24;
            pLbl.color = isVip ? new Color(255, 215, 0, 255) : new Color(46, 204, 113, 255);
            priceNode.setPosition(180, 0);

            card.on(Node.EventType.TOUCH_END, () => {
                AudioManager.instance.playClick();
                this._selectedBuyerIdx = idx;
                this._refreshBuyerCards();
            });

            this._buyerCards.push(card);
        });

        // 3. Action Buttons Panel (Bottom)
        this._actionPanel = new Node('ActionPanel');
        this._rootNode.addChild(this._actionPanel);
        this._actionPanel.setPosition(0, -260);

        // Sell Button
        this._createButton(this._actionPanel, -240, 0, 200, 56, 'SELL TO BUYER 💰', '#27AE60', () => {
            this._sellItem();
        });

        // Bargain / Haggle Button
        this._createButton(this._actionPanel, -20, 0, 190, 56, 'BARGAIN / HAGGLE 💬', '#E67E22', () => {
            this._hagglePrice();
        });

        // Keep for Showroom
        this._createButton(this._actionPanel, 200, 0, 210, 56, 'KEEP IN SHOWROOM 🏆', '#2980B9', () => {
            this._keepInShowroom();
        });

        make2D(this._rootNode);
    }

    private _drawBuyerCard(g: Graphics, isSelected: boolean, isVip: boolean): void {
        g.clear();
        g.fillColor = isVip ? new Color(40, 25, 55, 240) : new Color(28, 34, 46, 240);
        g.strokeColor = isSelected
            ? new Color(255, 215, 0, 255)
            : isVip
            ? new Color(155, 89, 182, 220)
            : new Color(55, 70, 90, 255);
        g.lineWidth = isSelected ? 3 : 1.5;
        g.roundRect(-260, -50, 520, 100, 12);
        g.fill();
        g.stroke();
    }

    private _refreshBuyerCards(): void {
        this._buyerCards.forEach((card, idx) => {
            const g = card.getComponent(Graphics);
            if (g) {
                const isVip = this._buyers[idx].id === 'billionaire';
                this._drawBuyerCard(g, idx === this._selectedBuyerIdx, isVip);
            }
        });
    }

    private _createButton(parent: Node, x: number, y: number, w: number, h: number, text: string, hexColor: string, onClick: () => void): Node {
        const btn = new Node(`Btn_${text}`);
        parent.addChild(btn);
        btn.setPosition(x, y);

        const ut = btn.addComponent(UITransform);
        ut.setContentSize(w, h);
        ut.setAnchorPoint(0.5, 0.5);

        const g = btn.addComponent(Graphics);
        g.fillColor = new Color().fromHEX(hexColor);
        g.strokeColor = new Color(255, 255, 255, 200);
        g.lineWidth = 2;
        g.roundRect(-w / 2, -h / 2, w, h, 10);
        g.fill();
        g.stroke();

        const lblNode = new Node('Label');
        btn.addChild(lblNode);
        const lbl = lblNode.addComponent(Label);
        lbl.string = text;
        lbl.fontSize = 16;
        lbl.color = new Color(255, 255, 255, 255);
        lblNode.setPosition(0, 0);

        const btnComp = btn.addComponent(Button);
        btnComp.node.on(Button.EventType.CLICK, () => {
            AudioManager.instance.playClick();
            onClick();
        });

        btn.on(Node.EventType.TOUCH_END, () => {
            AudioManager.instance.playClick();
            onClick();
        });

        make2D(btn);
        return btn;
    }

    private _hagglePrice(): void {
        if (this._hasBargained || this._isSold) return;
        this._hasBargained = true;

        const buyer = this._buyers[this._selectedBuyerIdx];
        const baseProb = 0.72;
        const damped = baseProb * Math.exp(-1.55 * AppraisalMarket._haggleHeat);
        const effectiveProb = Math.max(0.12, Math.min(0.88, damped + AppraisalMarket._hagglePity + this._moodJitter));
        const success = Math.random() < effectiveProb;

        if (success) {
            AppraisalMarket._haggleHeat = Math.min(1.0, AppraisalMarket._haggleHeat + 0.22 + Math.random() * 0.18);
            AppraisalMarket._hagglePity = 0;
            buyer.multiplier *= 1.20; // +20% bump!
            buyer.quote = '“Alright, you drive a hard bargain! Deal.”';
            AudioManager.instance.playSparkleChime();
        } else {
            AppraisalMarket._haggleHeat = Math.max(0, AppraisalMarket._haggleHeat * (0.15 + Math.random() * 0.20) - 0.10);
            AppraisalMarket._hagglePity = Math.min(0.30, AppraisalMarket._hagglePity + 0.11 + Math.random() * 0.07);
            buyer.multiplier *= 0.80; // Pushback discount
            buyer.quote = '“Hmm, looking closer under my loupe... Best I can do now is 20% less!”';
            AudioManager.instance.playClick();
        }

        // Rebuild cards to show updated price
        this._refreshBuyerCards();
    }

    private _sellItem(): void {
        if (this._isSold) return;
        this._isSold = true;
        if (!this._hasBargained) {
            AppraisalMarket._haggleHeat = Math.max(0, AppraisalMarket._haggleHeat - (0.04 + Math.random() * 0.05));
        }

        const buyer = this._buyers[this._selectedBuyerIdx];
        const salePrice = Math.floor(this._finalValuation * buyer.multiplier);
        const netProfit = salePrice - this._unit.entryFee;

        // Cash register & coin fountain sound
        AudioManager.instance.playCashPayout();

        // Update player profile
        this._profile.cash += salePrice;
        this._profile.totalEarnings += salePrice;
        this._profile.itemsRestored += 1;
        this._profile.reputation += 1;

        // Unlock next tier if enough cash
        if (this._profile.cash >= 2500 && this._profile.unlockedTiers < 3) {
            this._profile.unlockedTiers = 3;
        } else if (this._profile.cash >= 500 && this._profile.unlockedTiers < 2) {
            this._profile.unlockedTiers = 2;
        }

        GameData.saveProfile(this._profile);

        // Show Celebration Modal
        this._showCelebrationModal(salePrice, netProfit);
    }

    private _keepInShowroom(): void {
        if (this._isSold) return;
        this._isSold = true;
        if (!this._hasBargained) {
            AppraisalMarket._haggleHeat = Math.max(0, AppraisalMarket._haggleHeat - (0.04 + Math.random() * 0.05));
        }

        AudioManager.instance.playSparkleChime();
        this._profile.trophies.push(this._item.id);
        this._profile.reputation += 2;
        this._profile.itemsRestored += 1;
        GameData.saveProfile(this._profile);

        this._callbacks.onKeepTrophy(this._item, this._profile);
    }

    private _showCelebrationModal(salePrice: number, netProfit: number): void {
        const modal = new Node('CelebrationModal');
        this._rootNode.addChild(modal);
        modal.setPosition(0, 0);

        const g = modal.addComponent(Graphics);
        // Dim backdrop
        g.fillColor = new Color(0, 0, 0, 200);
        g.rect(-640, -360, 1280, 720);
        g.fill();

        // Gold bordered dialog box
        g.fillColor = new Color(24, 30, 40, 255);
        g.strokeColor = new Color(255, 215, 0, 255);
        g.lineWidth = 4;
        g.roundRect(-240, -160, 480, 320, 18);
        g.fill();
        g.stroke();

        const tNode = new Node('Title');
        modal.addChild(tNode);
        const tLbl = tNode.addComponent(Label);
        tLbl.string = '🎉 ITEM SOLD! 🎉';
        tLbl.fontSize = 28;
        tLbl.color = new Color(255, 215, 50, 255);
        tNode.setPosition(0, 100);

        const pNode = new Node('Price');
        modal.addChild(pNode);
        const pLbl = pNode.addComponent(Label);
        pLbl.string = `PAYOUT: +$${salePrice}`;
        pLbl.fontSize = 32;
        pLbl.color = new Color(46, 204, 113, 255);
        pNode.setPosition(0, 45);

        const netNode = new Node('Net');
        modal.addChild(netNode);
        const nLbl = netNode.addComponent(Label);
        nLbl.string = `Net Profit: $${netProfit >= 0 ? '+' : ''}${netProfit} (Ticket: -$${this._unit.entryFee})`;
        nLbl.fontSize = 17;
        nLbl.color = new Color(200, 215, 235, 255);
        netNode.setPosition(0, 0);

        const balNode = new Node('Balance');
        modal.addChild(balNode);
        const bLbl = balNode.addComponent(Label);
        bLbl.string = `NEW WALLET BALANCE: $${this._profile.cash}`;
        bLbl.fontSize = 18;
        bLbl.color = new Color(255, 225, 80, 255);
        balNode.setPosition(0, -40);

        // Continue Button
        this._createButton(modal, 0, -100, 220, 52, 'RETURN TO GARAGE ➔', '#27AE60', () => {
            this._callbacks.onSold(salePrice, this._profile);
        });
    }
}

