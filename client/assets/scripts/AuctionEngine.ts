import { Node, Label, Graphics, Color, Vec3, tween, UIOpacity, UITransform, Button } from 'cc';
import { GameData, StorageUnitConfig, GhostCompetitor, ItemConfig, make2D } from './GameData';
import { AudioManager } from './AudioManager';

export interface AuctionCallbacks {
    onWin: (unit: StorageUnitConfig, winningBid: number) => void;
    onLose: (reason: string) => void;
    onReturnHub: () => void;
}

export class AuctionEngine {
    private _rootNode: Node;
    private _unit: StorageUnitConfig;
    private _item: ItemConfig;
    private _callbacks: AuctionCallbacks;

    private _currentBid: number = 0;
    private _bidStep: number = 20;
    private _highestBidder: string = '';
    private _isPlayerLeading: boolean = false;
    private _isFinished: boolean = false;
    private _xrayActive: boolean = false;

    // AI state
    private _competitors: GhostCompetitor[] = [];
    private _aiBudgets: Map<string, number> = new Map();
    private _aiFolded: Set<string> = new Set();
    private _bidTimer: number = 7;
    private _timerInterval: any = null;
    private _auctioneerPhase: number = 0; // 0=active, 1=going once, 2=going twice, 3=sold

    // UI Nodes
    private _statusLabel: Label | null = null;
    private _currentBidLabel: Label | null = null;
    private _timerLabel: Label | null = null;
    private _bidderCards: Map<string, Node> = new Map();
    private _bubbleLabels: Map<string, Label> = new Map();
    private _xrayPanel: Node | null = null;
    private _doorNode: Node | null = null;

    constructor(rootNode: Node, unit: StorageUnitConfig, callbacks: AuctionCallbacks) {
        this._rootNode = rootNode;
        this._unit = unit;
        this._item = GameData.ITEMS[unit.itemId];
        this._callbacks = callbacks;
        this._competitors = [...GameData.GHOST_COMPETITORS];

        this._setupAuction();
    }

    private _setupAuction(): void {
        this._currentBid = Math.floor(this._unit.entryFee * 0.7);
        this._bidStep = Math.max(10, Math.floor(this._unit.entryFee * 0.1));
        this._highestBidder = 'Auctioneer (Starting)';
        this._isPlayerLeading = false;
        this._isFinished = false;

        // Initialize AI budgets based on GDD formula: Budget = V_est * Random(1.1, 1.6) * Aggression
        const midEst = (this._unit.estValueMin + this._unit.estValueMax) / 2;
        this._competitors.forEach(comp => {
            const randomMult = 1.0 + Math.random() * 0.4;
            const maxBudget = Math.floor(midEst * randomMult * comp.aggression);
            this._aiBudgets.set(comp.name, maxBudget);
        });

        this._buildUI();
        this._startDoorRollUp();
    }

    private _buildUI(): void {
        this._rootNode.removeAllChildren();

        // 1. Storage Unit Shutter Door & Frame
        const doorFrame = new Node('DoorFrame');
        this._rootNode.addChild(doorFrame);
        const gFrame = doorFrame.addComponent(Graphics);
        // Concrete archway & dark storage interior
        gFrame.fillColor = new Color(20, 22, 28, 255);
        gFrame.rect(-340, -160, 680, 360);
        gFrame.fill();

        // Steel roller shutter door that animates up
        this._doorNode = new Node('ShutterDoor');
        doorFrame.addChild(this._doorNode);
        const gDoor = this._doorNode.addComponent(Graphics);
        gDoor.fillColor = new Color(70, 78, 90, 255);
        gDoor.rect(-330, -150, 660, 340);
        gDoor.fill();
        // Shutter horizontal slats
        gDoor.strokeColor = new Color(45, 52, 62, 255);
        gDoor.lineWidth = 4;
        for (let y = -140; y < 190; y += 18) {
            gDoor.moveTo(-330, y);
            gDoor.lineTo(330, y);
        }
        gDoor.stroke();

        // Warning tape label on shutter
        const cautionNode = new Node('CautionLabel');
        this._doorNode.addChild(cautionNode);
        const cLbl = cautionNode.addComponent(Label);
        const unitName = GameData.getLocalized(this._unit.name);
        cLbl.string = `UNIT #${this._unit.tier}08 - ${unitName.toUpperCase()}`;
        cLbl.fontSize = 20;
        cLbl.color = new Color(255, 205, 50, 255);
        cautionNode.setPosition(0, 0);

        // 2. Interior Pile Preview (Dimly lit silhouettes of junk and mystery shape)
        const interiorPreview = new Node('InteriorPreview');
        doorFrame.addChild(interiorPreview);
        interiorPreview.setSiblingIndex(0); // Underneath the door
        const gPreview = interiorPreview.addComponent(Graphics);
        // Mysterious silhouette boxes
        gPreview.fillColor = new Color(40, 45, 55, 255);
        gPreview.rect(-180, -120, 140, 120);
        gPreview.rect(40, -110, 160, 140);
        gPreview.fill();
        // Central glowing mystery relic silhouette
        gPreview.fillColor = new Color(75, 65, 45, 255);
        gPreview.ellipse(0, -60, 110, 80);
        gPreview.fill();

        // 3. Top Auction HUD: Current Bid & Auctioneer State
        const hudNode = new Node('AuctionHUD');
        this._rootNode.addChild(hudNode);
        hudNode.setPosition(0, 240);

        const titleLblNode = new Node('Title');
        hudNode.addChild(titleLblNode);
        const tLbl = titleLblNode.addComponent(Label);
        tLbl.string = `AUCTION: ${GameData.getLocalized(this._unit.name)}`;
        tLbl.fontSize = 22;
        tLbl.color = new Color(240, 240, 245, 255);
        titleLblNode.setPosition(0, 30);

        // Big Bid Display Box
        const bidBox = new Node('BidBox');
        hudNode.addChild(bidBox);
        const gBox = bidBox.addComponent(Graphics);
        gBox.fillColor = new Color(30, 35, 45, 230);
        gBox.strokeColor = new Color(255, 195, 45, 255);
        gBox.lineWidth = 3;
        gBox.roundRect(-220, -50, 440, 65, 12);
        gBox.fill();
        gBox.stroke();

        const bidLblNode = new Node('BidLabel');
        bidBox.addChild(bidLblNode);
        this._currentBidLabel = bidLblNode.addComponent(Label);
        this._currentBidLabel.string = `CURRENT BID: $${this._currentBid}`;
        this._currentBidLabel.fontSize = 28;
        this._currentBidLabel.color = new Color(255, 215, 60, 255);
        bidLblNode.setPosition(0, -18);

        // Status / Phase banner
        const statusNode = new Node('StatusBanner');
        hudNode.addChild(statusNode);
        this._statusLabel = statusNode.addComponent(Label);
        this._statusLabel.string = `Estimated: $${this._unit.estValueMin} - $${this._unit.estValueMax} | High Bidder: ${this._highestBidder}`;
        this._statusLabel.fontSize = 16;
        this._statusLabel.color = new Color(180, 190, 205, 255);
        statusNode.setPosition(0, -75);

        // Timer badge
        const timerNode = new Node('TimerBadge');
        hudNode.addChild(timerNode);
        this._timerLabel = timerNode.addComponent(Label);
        this._timerLabel.string = `⏱️ ${this._bidTimer}s`;
        this._timerLabel.fontSize = 20;
        this._timerLabel.color = new Color(245, 80, 80, 255);
        timerNode.setPosition(260, -18);

        // 4. Competitor Cards (Left & Right)
        this._competitors.forEach((comp, idx) => {
            const card = new Node(`Competitor_${comp.name}`);
            this._rootNode.addChild(card);
            const xPos = idx === 0 ? -480 : idx === 1 ? 480 : -480;
            const yPos = idx === 2 ? -120 : 40;
            card.setPosition(xPos, yPos);

            const gCard = card.addComponent(Graphics);
            gCard.fillColor = new Color(32, 38, 50, 240);
            gCard.strokeColor = new Color(60, 72, 90, 255);
            gCard.lineWidth = 2;
            gCard.roundRect(-100, -50, 200, 100, 8);
            gCard.fill();
            gCard.stroke();

            const nameNode = new Node('Name');
            card.addChild(nameNode);
            const nLbl = nameNode.addComponent(Label);
            nLbl.string = comp.name;
            nLbl.fontSize = 15;
            nLbl.color = new Color(230, 235, 245, 255);
            nameNode.setPosition(0, 25);

            const titleNode = new Node('Title');
            card.addChild(titleNode);
            const tiLbl = titleNode.addComponent(Label);
            tiLbl.string = GameData.getLocalized(comp.title);
            tiLbl.fontSize = 11;
            tiLbl.color = new Color(140, 155, 175, 255);
            titleNode.setPosition(0, 6);

            // Speech bubble
            const bubbleNode = new Node('Bubble');
            card.addChild(bubbleNode);
            const bLbl = bubbleNode.addComponent(Label);
            bLbl.string = 'Watching...';
            bLbl.fontSize = 13;
            bLbl.color = new Color(255, 220, 100, 255);
            bubbleNode.setPosition(0, -25);

            this._bidderCards.set(comp.name, card);
            this._bubbleLabels.set(comp.name, bLbl);
        });

        // 5. Player Control Bar (Bottom)
        const controlBar = new Node('ControlBar');
        this._rootNode.addChild(controlBar);
        controlBar.setPosition(0, -260);

        // Call Bid Button
        this._createButton(controlBar, -190, 0, 180, 56, `BID +$${this._bidStep}`, '#27AE60', () => {
            this._playerBid();
        });

        // Fold / Give Up Button
        this._createButton(controlBar, 0, 0, 130, 56, 'FOLD 🏳️', '#C0392B', () => {
            this._playerFold();
        });

        // X-Ray Vision Button (Incentive Perk)
        this._createButton(controlBar, 190, 0, 190, 56, '👁️ X-RAY PERK', '#8E44AD', () => {
            this._activateXray();
        });

        // 6. X-Ray Overlay Container (initially hidden)
        this._xrayPanel = new Node('XrayPanel');
        this._rootNode.addChild(this._xrayPanel);
        this._xrayPanel.setPosition(0, -20);
        this._xrayPanel.active = false;

        const gXray = this._xrayPanel.addComponent(Graphics);
        gXray.fillColor = new Color(15, 30, 45, 240);
        gXray.strokeColor = new Color(0, 230, 255, 255);
        gXray.lineWidth = 3;
        gXray.roundRect(-240, -90, 480, 180, 14);
        gXray.fill();
        gXray.stroke();

        const xTitle = new Node('XTitle');
        this._xrayPanel.addChild(xTitle);
        const xtLbl = xTitle.addComponent(Label);
        xtLbl.string = `⚡ X-RAY REVEAL: ${GameData.getLocalized(this._item.name)}`;
        xtLbl.fontSize = 18;
        xtLbl.color = new Color(0, 240, 255, 255);
        xTitle.setPosition(0, 50);

        const xVal = new Node('XVal');
        this._xrayPanel.addChild(xVal);
        const xvLbl = xVal.addComponent(Label);
        xvLbl.string = `TRUE VALUE: $${this._unit.trueValue} (Rarity: ${this._item.rarity})`;
        xvLbl.fontSize = 22;
        xvLbl.color = new Color(255, 220, 50, 255);
        xVal.setPosition(0, 10);

        const xDesc = new Node('XDesc');
        this._xrayPanel.addChild(xDesc);
        const xdLbl = xDesc.addComponent(Label);
        xdLbl.string = GameData.getLocalized(this._item.description);
        xdLbl.fontSize = 13;
        xdLbl.color = new Color(180, 220, 240, 255);
        xDesc.setPosition(0, -35);

        make2D(this._rootNode);
    }

    private _createButton(parent: Node, x: number, y: number, w: number, h: number, text: string, hexColor: string, onClick: () => void): Node {
        const btnNode = new Node(`Btn_${text}`);
        parent.addChild(btnNode);
        btnNode.setPosition(x, y);

        const ut = btnNode.addComponent(UITransform);
        ut.setContentSize(w, h);
        ut.setAnchorPoint(0.5, 0.5);

        const g = btnNode.addComponent(Graphics);
        g.fillColor = new Color().fromHEX(hexColor);
        g.strokeColor = new Color(255, 255, 255, 180);
        g.lineWidth = 2;
        g.roundRect(-w / 2, -h / 2, w, h, 10);
        g.fill();
        g.stroke();

        const lblNode = new Node('Label');
        btnNode.addChild(lblNode);
        const lbl = lblNode.addComponent(Label);
        lbl.string = text;
        lbl.fontSize = 17;
        lbl.color = new Color(255, 255, 255, 255);
        lblNode.setPosition(0, 0);

        const btnComp = btnNode.addComponent(Button);
        btnComp.node.on(Button.EventType.CLICK, () => {
            AudioManager.instance.playClick();
            onClick();
        });

        btnNode.on(Node.EventType.TOUCH_END, () => {
            AudioManager.instance.playClick();
            onClick();
        });

        make2D(btnNode);
        return btnNode;
    }

    private _startDoorRollUp(): void {
        if (!this._doorNode) return;
        AudioManager.instance.playWhoosh();

        // Animate door opening upward
        tween(this._doorNode)
            .to(1.4, { position: new Vec3(0, 280, 0) }, { easing: 'cubicOut' })
            .call(() => {
                this._startTimer();
                this._triggerRandomAiBid();
            })
            .start();
    }

    private _startTimer(): void {
        this._stopTimer();
        this._bidTimer = 7;
        this._auctioneerPhase = 0;

        this._timerInterval = setInterval(() => {
            if (this._isFinished) {
                this._stopTimer();
                return;
            }

            this._bidTimer--;
            if (this._timerLabel) {
                this._timerLabel.string = `⏱️ ${this._bidTimer}s`;
            }

            if (this._bidTimer === 3) {
                AudioManager.instance.playGavel();
                this._updateAuctioneerCall('Going ONCE! 🔨');
            } else if (this._bidTimer === 1) {
                AudioManager.instance.playGavel();
                this._updateAuctioneerCall('Going TWICE! 🔨🔨');
            } else if (this._bidTimer <= 0) {
                this._stopTimer();
                this._resolveAuction();
            }
        }, 1000);
    }

    private _stopTimer(): void {
        if (this._timerInterval) {
            clearInterval(this._timerInterval);
            this._timerInterval = null;
        }
    }

    private _updateAuctioneerCall(text: string): void {
        if (this._statusLabel) {
            this._statusLabel.string = `${text} | Current Bid: $${this._currentBid} (${this._highestBidder})`;
            this._statusLabel.color = new Color(255, 120, 60, 255);
        }
    }

    private _playerBid(): void {
        if (this._isFinished) return;
        const nextBid = this._currentBid + this._bidStep;

        this._currentBid = nextBid;
        this._highestBidder = 'YOU (Player)';
        this._isPlayerLeading = true;

        AudioManager.instance.playGavel();
        this._updateBidDisplay();

        // Reset timer
        this._startTimer();

        // Check if any AI wants to counter-bid
        const delay = 1000 + Math.random() * 1500;
        setTimeout(() => {
            if (!this._isFinished) {
                this._triggerRandomAiBid();
            }
        }, delay);
    }

    private _triggerRandomAiBid(): void {
        if (this._isFinished) return;

        // Find eligible AI who haven't folded and can afford bid + step
        const eligible = this._competitors.filter(c => {
            if (this._aiFolded.has(c.name)) return false;
            const maxBudget = this._aiBudgets.get(c.name) || 0;
            return (this._currentBid + this._bidStep) <= maxBudget;
        });

        if (eligible.length === 0) {
            // All AI fold
            this._competitors.forEach(c => {
                if (!this._aiFolded.has(c.name)) {
                    this._aiFolded.add(c.name);
                    const bLbl = this._bubbleLabels.get(c.name);
                    if (bLbl) bLbl.string = 'I am OUT! 🏳️';
                }
            });
            return;
        }

        // Pick one AI to bid
        const bidder = eligible[Math.floor(Math.random() * eligible.length)];
        this._currentBid += this._bidStep;
        this._highestBidder = bidder.name;
        this._isPlayerLeading = false;

        AudioManager.instance.playGavel();

        const bLbl = this._bubbleLabels.get(bidder.name);
        if (bLbl) {
            const shouts = ['I want this!', `Bid $${this._currentBid}!`, 'Mine!', 'Not letting go!'];
            bLbl.string = shouts[Math.floor(Math.random() * shouts.length)];
        }

        this._updateBidDisplay();
        this._startTimer();
    }

    private _updateBidDisplay(): void {
        if (this._currentBidLabel) {
            this._currentBidLabel.string = `CURRENT BID: $${this._currentBid}`;
            this._currentBidLabel.color = this._isPlayerLeading
                ? new Color(80, 240, 120, 255)
                : new Color(255, 215, 60, 255);
        }
        if (this._statusLabel) {
            this._statusLabel.string = `High Bidder: ${this._highestBidder} | Unit: ${GameData.getLocalized(this._unit.name)}`;
            this._statusLabel.color = new Color(200, 210, 225, 255);
        }
    }

    private _playerFold(): void {
        if (this._isFinished) return;
        this._isFinished = true;
        this._stopTimer();
        this._callbacks.onLose('You folded the auction.');
    }

    private _activateXray(): void {
        if (this._xrayActive || !this._xrayPanel) return;
        this._xrayActive = true;
        this._xrayPanel.active = true;
        AudioManager.instance.playSparkleChime();

        setTimeout(() => {
            if (this._xrayPanel && this._xrayPanel.isValid) {
                this._xrayPanel.active = false;
            }
        }, 5000);
    }

    private _resolveAuction(): void {
        this._isFinished = true;
        AudioManager.instance.playGavel();

        if (this._isPlayerLeading) {
            if (this._statusLabel) {
                this._statusLabel.string = `🎉 SOLD TO YOU for $${this._currentBid}!`;
                this._statusLabel.color = new Color(80, 255, 120, 255);
            }
            setTimeout(() => {
                this._callbacks.onWin(this._unit, this._currentBid);
            }, 1200);
        } else {
            if (this._statusLabel) {
                this._statusLabel.string = `❌ SOLD TO ${this._highestBidder} for $${this._currentBid}!`;
                this._statusLabel.color = new Color(255, 80, 80, 255);
            }
            setTimeout(() => {
                this._callbacks.onLose(`Outbid by ${this._highestBidder}.`);
            }, 1500);
        }
    }

    public destroy(): void {
        this._stopTimer();
    }
}

