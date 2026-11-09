import { _decorator, Component, Node, Camera, Canvas, UITransform, Label, Graphics, Color, Vec3, view, ResolutionPolicy, sys, Layers, Button } from 'cc';
import { GameData, GameState, PlayerProfile, StorageUnitConfig, ItemConfig, make2D, create2DNode } from './GameData';
import { I18n } from './I18n';
import { AudioManager } from './AudioManager';
import { AuctionEngine } from './AuctionEngine';
import { DebrisPeelingSystem } from './DebrisPeelingSystem';
import { RestorationWorkshop } from './RestorationWorkshop';
import { AppraisalMarket } from './AppraisalMarket';

const { ccclass, property } = _decorator;

@ccclass('StorageHunterGame')
export class StorageHunterGame extends Component {
    private _currentState: GameState = GameState.BOOT;
    private _profile: PlayerProfile = GameData.getProfile();
    private _selectedUnit: StorageUnitConfig = GameData.STORAGE_TIERS[0];
    private _lastItemRestored: ItemConfig | null = null;
    private _lastCleanliness: number = 1.0;

    // Root UI container nodes
    private _contentNode: Node | null = null;
    private _topHudNode: Node | null = null;
    private _cameraComponent: Camera | null = null;

    // Subsystem instances
    private _activeAuction: AuctionEngine | null = null;

    onLoad() {
        console.log('[StorageHunterGame] Booting Storage Hunter: Clean & Flip...');
        I18n.init();
        this._setupResolution();
        this._initRootLayers();
    }

    start() {
        this._profile = GameData.getProfile();
        this._switchState(GameState.HUB_GARAGE);
    }

    private _setupResolution(): void {
        view.setDesignResolutionSize(1280, 720, ResolutionPolicy.SHOW_ALL);
    }

    private _initRootLayers(): void {
        this.node.layer = Layers.Enum.UI_2D;
        const cameraNode = this.node.getChildByName('Camera');
        if (cameraNode) {
            this._cameraComponent = cameraNode.getComponent(Camera);
        }

        // Main content container
        let content = this.node.getChildByName('GameContent');
        if (!content) {
            content = create2DNode('GameContent');
            this.node.addChild(content);
            const ct = content.addComponent(UITransform);
            ct.setContentSize(1280, 720);
        }
        make2D(content);
        this._contentNode = content;

        // Persistent Top HUD (Cash, Reputation, Level)
        let topHud = this.node.getChildByName('TopHUD');
        if (!topHud) {
            topHud = create2DNode('TopHUD');
            this.node.addChild(topHud);
            topHud.setPosition(0, 320);
            const ht = topHud.addComponent(UITransform);
            ht.setContentSize(1280, 80);
        }
        make2D(topHud);
        this._topHudNode = topHud;
    }

    private _switchState(newState: GameState): void {
        console.log(`[StorageHunterGame] Transition: ${this._currentState} -> ${newState}`);
        this._currentState = newState;

        if (this._activeAuction) {
            this._activeAuction.destroy();
            this._activeAuction = null;
        }

        if (this._contentNode) {
            this._contentNode.removeAllChildren();
        }

        this._refreshTopHUD();

        switch (newState) {
            case GameState.HUB_GARAGE:
                this._renderGarageHub();
                break;
            case GameState.AUCTION:
                this._renderAuctionView();
                break;
            case GameState.SEARCH_PEELING:
                this._renderPeelingView();
                break;
            case GameState.RESTORATION:
                this._renderRestorationView();
                break;
            case GameState.APPRAISAL_SALE:
                this._renderAppraisalView();
                break;
        }

        // Guarantee all dynamically spawned nodes are assigned to UI_2D layer
        make2D(this.node);
    }

    // ==========================================
    // 1. TOP HUD
    // ==========================================
    private _refreshTopHUD(): void {
        if (!this._topHudNode) return;
        this._topHudNode.removeAllChildren();

        // Top bar background strip
        let g = this._topHudNode.getComponent(Graphics);
        if (!g) {
            g = this._topHudNode.addComponent(Graphics);
        }
        g.clear();
        g.fillColor = new Color(20, 24, 32, 220);
        g.rect(-640, -40, 1280, 80);
        g.fill();
        g.strokeColor = new Color(50, 60, 75, 255);
        g.lineWidth = 1;
        g.moveTo(-640, -40);
        g.lineTo(640, -40);
        g.stroke();

        // Logo / Title
        const logoNode = new Node('Logo');
        this._topHudNode.addChild(logoNode);
        const lLbl = logoNode.addComponent(Label);
        lLbl.string = '📦 STORAGE HUNTER: CLEAN & FLIP';
        lLbl.fontSize = 20;
        lLbl.color = new Color(255, 215, 0, 255);
        logoNode.setPosition(-400, 0);

        // Wallet Balance
        const cashNode = new Node('Wallet');
        this._topHudNode.addChild(cashNode);
        const cLbl = cashNode.addComponent(Label);
        cLbl.string = `💵 FUNDS: $${this._profile.cash}`;
        cLbl.fontSize = 22;
        cLbl.color = new Color(46, 204, 113, 255);
        cashNode.setPosition(0, 0);

        // Stats: Restored count & Reputation
        const statsNode = new Node('Stats');
        this._topHudNode.addChild(statsNode);
        const sLbl = statsNode.addComponent(Label);
        sLbl.string = `🏆 Lv.${this._profile.garageLevel} | ⭐${this._profile.reputation}`;
        sLbl.fontSize = 15;
        sLbl.color = new Color(200, 215, 235, 255);
        statsNode.setPosition(250, 0);

        // Direct Restoration Test Button
        this._createSimpleButton(this._topHudNode, 440, 0, 150, 42, '🛠️ 打磨工坊直达', '#E67E22', () => {
            this._lastItemRestored = GameData.ITEMS[this._selectedUnit.itemId];
            this._switchState(GameState.RESTORATION);
        });

        // Home Return Button (visible when not in Hub)
        if (this._currentState !== GameState.HUB_GARAGE) {
            this._createSimpleButton(this._topHudNode, 570, 0, 90, 42, 'HUB 🏠', '#34495E', () => {
                this._switchState(GameState.HUB_GARAGE);
            });
        }
    }

    // ==========================================
    // 2. GARAGE HUB / WAREHOUSE SELECTION
    // ==========================================
    private _renderGarageHub(): void {
        if (!this._contentNode) return;

        // Hub Background
        const bg = new Node('HubBG');
        this._contentNode.addChild(bg);
        const gBg = bg.addComponent(Graphics);
        gBg.fillColor = new Color(26, 30, 38, 255);
        gBg.rect(-640, -360, 1280, 720);
        gBg.fill();

        // Warehouse Selection Header
        const headerNode = new Node('Header');
        this._contentNode.addChild(headerNode);
        const hLbl = headerNode.addComponent(Label);
        hLbl.string = 'SELECT STORAGE AUCTION LOCATION';
        hLbl.fontSize = 24;
        hLbl.color = new Color(240, 245, 255, 255);
        headerNode.setPosition(0, 210);

        // Render 3 Storage Tier Cards
        const tiers = GameData.STORAGE_TIERS;
        tiers.forEach((unit, idx) => {
            const xPos = (idx - 1) * 380;
            const card = new Node(`TierCard_${unit.tier}`);
            this._contentNode!.addChild(card);
            card.setPosition(xPos, 30);

            const isLocked = this._profile.cash < unit.entryFee && this._profile.unlockedTiers < unit.tier;
            const isSelected = this._selectedUnit.tier === unit.tier;

            const gCard = card.addComponent(Graphics);
            gCard.fillColor = isSelected ? new Color(35, 45, 60, 250) : new Color(28, 32, 42, 240);
            gCard.strokeColor = isSelected
                ? new Color(255, 215, 0, 255)
                : isLocked
                ? new Color(70, 75, 85, 200)
                : new Color(55, 70, 90, 255);
            gCard.lineWidth = isSelected ? 3 : 1.5;
            gCard.roundRect(-170, -150, 340, 300, 14);
            gCard.fill();
            gCard.stroke();

            // Tier Title & Name
            const tNode = new Node('Title');
            card.addChild(tNode);
            const tLbl = tNode.addComponent(Label);
            tLbl.string = `TIER ${unit.tier}: ${GameData.getLocalized(unit.name)}`;
            tLbl.fontSize = 18;
            tLbl.color = isSelected ? new Color(255, 215, 60, 255) : new Color(230, 235, 245, 255);
            tNode.setPosition(0, 110);

            const enNode = new Node('EnName');
            card.addChild(enNode);
            const enLbl = enNode.addComponent(Label);
            enLbl.string = unit.tier === 1 ? 'Small Garage' : unit.tier === 2 ? 'Industrial Safe' : 'VIP Estate Locker';
            enLbl.fontSize = 13;
            enLbl.color = new Color(150, 165, 185, 255);
            enNode.setPosition(0, 85);

            // Entry Fee Tag
            const feeNode = new Node('Fee');
            card.addChild(feeNode);
            const fLbl = feeNode.addComponent(Label);
            fLbl.string = `ENTRY TICKET: $${unit.entryFee}`;
            fLbl.fontSize = 19;
            fLbl.color = this._profile.cash >= unit.entryFee ? new Color(46, 204, 113, 255) : new Color(231, 76, 60, 255);
            feeNode.setPosition(0, 45);

            // Estimated Value
            const estNode = new Node('Est');
            card.addChild(estNode);
            const eLbl = estNode.addComponent(Label);
            eLbl.string = `Est. Value: $${unit.estValueMin} ~ $${unit.estValueMax}`;
            eLbl.fontSize = 14;
            eLbl.color = new Color(200, 215, 230, 255);
            estNode.setPosition(0, 15);

            // Clutter info
            const clutNode = new Node('Clutter');
            card.addChild(clutNode);
            const clLbl = clutNode.addComponent(Label);
            clLbl.string = `Clutter: ${unit.debrisCount} Obstacles | Clues Inside`;
            clLbl.fontSize = 13;
            clLbl.color = new Color(160, 175, 195, 255);
            clutNode.setPosition(0, -15);

            // Description
            const dNode = new Node('Desc');
            card.addChild(dNode);
            const dLbl = dNode.addComponent(Label);
            dLbl.string = GameData.getLocalized(unit.description);
            dLbl.fontSize = 11;
            dLbl.color = new Color(130, 145, 165, 255);
            dNode.setPosition(0, -60);

            // Select button
            const btnText = isLocked ? '🔒 LOCKED' : isSelected ? 'SELECTED ✅' : 'SELECT';
            const btnColor = isLocked ? '#7F8C8D' : isSelected ? '#27AE60' : '#2980B9';
            this._createSimpleButton(card, 0, -115, 180, 44, btnText, btnColor, () => {
                if (!isLocked) {
                    this._selectedUnit = unit;
                    this._renderGarageHub();
                }
            });
        });

        // Quick Restoration Test Panel
        const quickRow = new Node('QuickTestRow');
        this._contentNode.addChild(quickRow);
        quickRow.setPosition(0, -165);

        const qLblNode = new Node('QLbl');
        quickRow.addChild(qLblNode);
        const ql = qLblNode.addComponent(Label);
        ql.string = '⚡ 快捷测试打磨:';
        ql.fontSize = 15;
        ql.color = new Color(255, 215, 60, 255);
        qLblNode.setPosition(-310, 0);

        this._createSimpleButton(quickRow, -160, 0, 160, 38, '🧽 打磨录音机', '#2980B9', () => {
            this._lastItemRestored = GameData.ITEMS['boombox'];
            this._switchState(GameState.RESTORATION);
        });

        this._createSimpleButton(quickRow, 20, 0, 160, 38, '🪥 打磨复古怀表', '#8E44AD', () => {
            this._lastItemRestored = GameData.ITEMS['watch'];
            this._switchState(GameState.RESTORATION);
        });

        this._createSimpleButton(quickRow, 200, 0, 160, 38, '⚔️ 打磨圣骑士剑', '#D35400', () => {
            this._lastItemRestored = GameData.ITEMS['sword'];
            this._switchState(GameState.RESTORATION);
        });

        // Bottom Action Bar: Start Auction & Bankruptcy Relief
        const bottomBar = new Node('HubBottomBar');
        this._contentNode.addChild(bottomBar);
        bottomBar.setPosition(0, -225);

        // Start Auction Button
        const canAfford = this._profile.cash >= this._selectedUnit.entryFee;
        const startText = canAfford
            ? `BID ON ${GameData.getLocalized(this._selectedUnit.name).toUpperCase()} (TICKET: -$${this._selectedUnit.entryFee}) 🔨`
            : `INSUFFICIENT CASH (NEED $${this._selectedUnit.entryFee})`;
        const startCol = canAfford ? '#E67E22' : '#7F8C8D';

        this._createSimpleButton(bottomBar, 0, 0, 520, 60, startText, startCol, () => {
            if (canAfford) {
                AudioManager.instance.playGavel();
                this._switchState(GameState.AUCTION);
            }
        });

        // Anti-Stuck Emergency Trust Fund (GDD Section 4.2)
        if (this._profile.cash < 100) {
            const reliefNode = new Node('ReliefNode');
            this._contentNode.addChild(reliefNode);
            reliefNode.setPosition(0, -290);
            this._createSimpleButton(reliefNode, 0, 0, 420, 44, "🚨 UNCLE'S EMERGENCY TRUST: CLAIM +$300", '#9B59B6', () => {
                this._profile.cash += 300;
                GameData.saveProfile(this._profile);
                AudioManager.instance.playCashPayout();
                this._renderGarageHub();
                this._refreshTopHUD();
            });
        }
    }

    // ==========================================
    // 3. AUCTION STATE
    // ==========================================
    private _renderAuctionView(): void {
        if (!this._contentNode) return;

        this._activeAuction = new AuctionEngine(this._contentNode, this._selectedUnit, {
            onWin: (unit, winningBid) => {
                this._profile.cash = Math.max(0, this._profile.cash - winningBid);
                GameData.saveProfile(this._profile);
                this._refreshTopHUD();
                this._switchState(GameState.SEARCH_PEELING);
            },
            onLose: (reason) => {
                this._showNotification(reason, () => {
                    this._switchState(GameState.HUB_GARAGE);
                });
            },
            onReturnHub: () => {
                this._switchState(GameState.HUB_GARAGE);
            }
        });
    }

    // ==========================================
    // 4. SEARCH & PEELING STATE
    // ==========================================
    private _renderPeelingView(): void {
        if (!this._contentNode) return;

        new DebrisPeelingSystem(this._contentNode, this._selectedUnit, {
            onRelicSelected: (item) => {
                this._lastItemRestored = item;
                this._switchState(GameState.RESTORATION);
            },
            onReturnHub: () => {
                this._switchState(GameState.HUB_GARAGE);
            }
        });
    }

    // ==========================================
    // 5. RESTORATION WORKSHOP STATE
    // ==========================================
    private _renderRestorationView(): void {
        if (!this._contentNode) return;
        const item = this._lastItemRestored || GameData.ITEMS[this._selectedUnit.itemId];

        new RestorationWorkshop(
            this._contentNode,
            item,
            {
                onRestorationComplete: (restoredItem, cleanliness) => {
                    this._lastItemRestored = restoredItem;
                    this._lastCleanliness = cleanliness;
                    this._switchState(GameState.APPRAISAL_SALE);
                },
                onReturnHub: () => {
                    this._switchState(GameState.HUB_GARAGE);
                }
            },
            this._cameraComponent || undefined
        );
    }

    // ==========================================
    // 6. APPRAISAL & SALE STATE
    // ==========================================
    private _renderAppraisalView(): void {
        if (!this._contentNode) return;
        const item = this._lastItemRestored || GameData.ITEMS[this._selectedUnit.itemId];

        new AppraisalMarket(
            this._contentNode,
            item,
            this._selectedUnit,
            this._lastCleanliness,
            this._profile,
            {
                onSold: (earnings, updatedProfile) => {
                    this._profile = updatedProfile;
                    this._switchState(GameState.HUB_GARAGE);
                },
                onKeepTrophy: (keptItem, updatedProfile) => {
                    this._profile = updatedProfile;
                    this._showNotification(`Item added to Showroom! Reputation +2 ⭐`, () => {
                        this._switchState(GameState.HUB_GARAGE);
                    });
                },
                onReturnHub: () => {
                    this._switchState(GameState.HUB_GARAGE);
                }
            }
        );
    }

    // ==========================================
    // UTILITIES
    // ==========================================
    private _createSimpleButton(parent: Node, x: number, y: number, w: number, h: number, text: string, hexColor: string, onClick: () => void): Node {
        const btn = create2DNode(`Btn_${text}`);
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

        const lblNode = create2DNode('Label');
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

    private _showNotification(msg: string, onClose: () => void): void {
        if (!this._contentNode) return;

        const modal = new Node('NotificationModal');
        this._contentNode.addChild(modal);
        modal.setPosition(0, 0);

        const g = modal.addComponent(Graphics);
        g.fillColor = new Color(0, 0, 0, 200);
        g.rect(-640, -360, 1280, 720);
        g.fill();

        g.fillColor = new Color(30, 36, 48, 255);
        g.strokeColor = new Color(255, 205, 50, 255);
        g.lineWidth = 3;
        g.roundRect(-220, -100, 440, 200, 14);
        g.fill();
        g.stroke();

        const lNode = new Node('Msg');
        modal.addChild(lNode);
        const lbl = lNode.addComponent(Label);
        lbl.string = msg;
        lbl.fontSize = 20;
        lbl.color = new Color(255, 255, 255, 255);
        lNode.setPosition(0, 25);

        this._createSimpleButton(modal, 0, -45, 160, 46, 'OK', '#27AE60', () => {
            modal.destroy();
            onClose();
        });
    }
}

