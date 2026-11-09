import { Node, Sprite, SpriteFrame, UITransform, Vec2, Vec3, Color, Graphics, Label, tween, resources } from 'cc';
import { GameData, ItemConfig, StorageUnitConfig, make2D } from './GameData';
import { AudioManager } from './AudioManager';

export interface PeelingCallbacks {
    onRelicSelected: (item: ItemConfig) => void;
    onReturnHub: () => void;
}

interface DebrisItem {
    node: Node;
    isDragged: boolean;
    touchId: number;
    lastPos: Vec2;
    velocity: Vec2;
    mass: number;
}

export class DebrisPeelingSystem {
    private _rootNode: Node;
    private _unit: StorageUnitConfig;
    private _item: ItemConfig;
    private _callbacks: PeelingCallbacks;

    private _relicNode: Node | null = null;
    private _relicGlowNode: Node | null = null;
    private _relicPromptNode: Node | null = null;
    private _debrisList: DebrisItem[] = [];
    private _totalDebris: number = 0;
    private _clearedDebris: number = 0;
    private _relicUnlocked: boolean = false;
    private _progressLabel: Label | null = null;

    constructor(rootNode: Node, unit: StorageUnitConfig, callbacks: PeelingCallbacks) {
        this._rootNode = rootNode;
        this._unit = unit;
        this._item = GameData.ITEMS[unit.itemId];
        this._callbacks = callbacks;

        this._setupScene();
    }

    private _setupScene(): void {
        this._rootNode.removeAllChildren();
        this._debrisList = [];
        this._clearedDebris = 0;
        this._relicUnlocked = false;

        // 1. Warehouse Background & Floor
        const bgNode = new Node('WarehouseFloor');
        this._rootNode.addChild(bgNode);
        const bgTransform = bgNode.addComponent(UITransform);
        bgTransform.setContentSize(1280, 720);

        // Load or draw floor
        resources.load('items/warehouse_bg/spriteFrame', SpriteFrame, (err, sf) => {
            if (!err && sf && bgNode.isValid) {
                const sp = bgNode.addComponent(Sprite);
                sp.spriteFrame = sf;
            } else if (bgNode.isValid) {
                // Procedural fallback
                const g = bgNode.addComponent(Graphics);
                g.fillColor = new Color(30, 34, 42, 255);
                g.rect(-640, -360, 1280, 720);
                g.fill();
                // Floor perspective lines
                g.strokeColor = new Color(45, 52, 64, 255);
                g.lineWidth = 2;
                for (let x = -600; x <= 600; x += 120) {
                    g.moveTo(x, -360);
                    g.lineTo(x * 0.6, 100);
                }
                g.stroke();
            }
        });

        // 2. Layer 1: Target Relic (Center)
        this._spawnTargetRelic();

        // 3. Layer 2 & 3: Stacked Debris Obstacles
        this._spawnDebrisStack();

        // 4. Top HUD for Search & Peeling
        this._buildHUD();

        make2D(this._rootNode);
    }

    private _spawnTargetRelic(): void {
        this._relicNode = new Node('TargetRelic');
        this._rootNode.addChild(this._relicNode);
        this._relicNode.setPosition(0, -40);

        const relicTransform = this._relicNode.addComponent(UITransform);
        relicTransform.setContentSize(this._item.width * 0.85, this._item.height * 0.85);

        // Dirty Sprite preview underneath the clutter
        resources.load(`${this._item.dirtyTex}/spriteFrame`, SpriteFrame, (err, sf) => {
            if (!err && sf && this._relicNode && this._relicNode.isValid) {
                const sp = this._relicNode.addComponent(Sprite);
                sp.spriteFrame = sf;
            } else if (this._relicNode && this._relicNode.isValid) {
                const g = this._relicNode.addComponent(Graphics);
                g.fillColor = new Color(85, 70, 50, 255);
                g.roundRect(-120, -90, 240, 180, 16);
                g.fill();
            }
        });

        // Relic Golden Glow aura (active when revealed)
        this._relicGlowNode = new Node('RelicGlow');
        this._relicNode.addChild(this._relicGlowNode);
        this._relicGlowNode.active = false;
        const gGlow = this._relicGlowNode.addComponent(Graphics);
        gGlow.strokeColor = new Color(255, 215, 0, 220);
        gGlow.lineWidth = 6;
        gGlow.roundRect(-relicTransform.width / 2 - 12, -relicTransform.height / 2 - 12, relicTransform.width + 24, relicTransform.height + 24, 20);
        gGlow.stroke();

        // Click prompt
        this._relicPromptNode = new Node('RelicPrompt');
        this._relicNode.addChild(this._relicPromptNode);
        this._relicPromptNode.setPosition(0, 140);
        this._relicPromptNode.active = false;

        const gPrompt = this._relicPromptNode.addComponent(Graphics);
        gPrompt.fillColor = new Color(25, 30, 40, 230);
        gPrompt.strokeColor = new Color(255, 215, 0, 255);
        gPrompt.lineWidth = 2;
        gPrompt.roundRect(-160, -25, 320, 50, 10);
        gPrompt.fill();
        gPrompt.stroke();

        const pLblNode = new Node('PromptLabel');
        this._relicPromptNode.addChild(pLblNode);
        const pLbl = pLblNode.addComponent(Label);
        pLbl.string = '✨ RELIC EXPOSED! TAP TO RESTORE ✨';
        pLbl.fontSize = 15;
        pLbl.color = new Color(255, 225, 60, 255);
        pLblNode.setPosition(0, -2);

        // Click on relic when unlocked
        this._relicNode.on(Node.EventType.TOUCH_END, () => {
            if (this._relicUnlocked) {
                AudioManager.instance.playSparkleChime();
                this._callbacks.onRelicSelected(this._item);
            }
        });
    }

    private _spawnDebrisStack(): void {
        const debrisTypes = ['debris_box', 'debris_crate', 'debris_tire', 'debris_tarp'];
        this._totalDebris = this._unit.debrisCount;

        // Offset positions covering the relic
        const offsets = [
            { x: -70, y: -20, rot: -12, scale: 0.95 },
            { x: 60, y: -10, rot: 15, scale: 0.90 },
            { x: 0, y: 50, rot: 5, scale: 1.05 },
            { x: -110, y: 40, rot: -20, scale: 0.85 },
            { x: 100, y: 35, rot: 25, scale: 0.90 },
            { x: -30, y: -70, rot: -8, scale: 1.0 },
            { x: 50, y: -65, rot: 10, scale: 0.95 },
            { x: -140, y: -30, rot: -15, scale: 0.85 },
            { x: 130, y: -25, rot: 18, scale: 0.85 },
        ];

        for (let i = 0; i < this._totalDebris; i++) {
            const conf = offsets[i % offsets.length];
            const dName = debrisTypes[i % debrisTypes.length];

            const debrisNode = new Node(`Debris_${i}_${dName}`);
            this._rootNode.addChild(debrisNode);
            debrisNode.setPosition(conf.x + (Math.random() * 20 - 10), conf.y + (Math.random() * 20 - 10));
            debrisNode.angle = conf.rot;
            debrisNode.setScale(conf.scale, conf.scale, 1);

            const uiTransform = debrisNode.addComponent(UITransform);
            uiTransform.setContentSize(180, 180);

            // Load texture
            resources.load(`items/${dName}/spriteFrame`, SpriteFrame, (err, sf) => {
                if (!err && sf && debrisNode.isValid) {
                    const sp = debrisNode.addComponent(Sprite);
                    sp.spriteFrame = sf;
                } else if (debrisNode.isValid) {
                    const g = debrisNode.addComponent(Graphics);
                    g.fillColor = new Color(160, 110, 60, 240);
                    g.roundRect(-80, -80, 160, 160, 12);
                    g.fill();
                }
            });

            const debrisItem: DebrisItem = {
                node: debrisNode,
                isDragged: false,
                touchId: -1,
                lastPos: new Vec2(0, 0),
                velocity: new Vec2(0, 0),
                mass: 1.0 + Math.random() * 0.5
            };
            this._debrisList.push(debrisItem);

            this._bindDebrisTouch(debrisItem);
        }
    }

    private _bindDebrisTouch(item: DebrisItem): void {
        const node = item.node;

        node.on(Node.EventType.TOUCH_START, (event: any) => {
            item.isDragged = true;
            item.touchId = event.getID ? event.getID() : 0;
            const pos = event.getLocation();
            item.lastPos.set(pos.x, pos.y);
            item.velocity.set(0, 0);

            // Pop to front
            node.setSiblingIndex(this._rootNode.children.length - 1);
            node.setScale(1.1, 1.1, 1);
            AudioManager.instance.playClick();
        });

        node.on(Node.EventType.TOUCH_MOVE, (event: any) => {
            if (!item.isDragged) return;

            const curPos = event.getLocation();
            const deltaX = curPos.x - item.lastPos.x;
            const deltaY = curPos.y - item.lastPos.y;

            // Move node
            const curNPos = node.position;
            node.setPosition(curNPos.x + deltaX, curNPos.y + deltaY, 0);

            // Track flick velocity
            item.velocity.set(deltaX * 60, deltaY * 60);
            item.lastPos.set(curPos.x, curPos.y);
        });

        node.on(Node.EventType.TOUCH_END, () => {
            this._releaseDebris(item);
        });

        node.on(Node.EventType.TOUCH_CANCEL, () => {
            this._releaseDebris(item);
        });
    }

    private _releaseDebris(item: DebrisItem): void {
        if (!item.isDragged) return;
        item.isDragged = false;
        item.node.setScale(1.0, 1.0, 1);

        const v = item.velocity;
        const speed = Math.sqrt(v.x * v.x + v.y * v.y);

        // If flicked with sufficient speed or dragged near screen border -> Throw off-screen and destroy!
        const curPos = item.node.position;
        const distFromCenter = Math.sqrt(curPos.x * curPos.x + curPos.y * curPos.y);

        if (speed > 250 || distFromCenter > 200) {
            AudioManager.instance.playWhoosh();

            // Calculate flight vector out of screen
            let dirX = v.x;
            let dirY = v.y;
            if (speed < 10) {
                dirX = curPos.x >= 0 ? 500 : -500;
                dirY = curPos.y >= 0 ? 400 : -400;
            }

            const targetX = curPos.x + (dirX / (speed || 1)) * 900;
            const targetY = curPos.y + (dirY / (speed || 1)) * 900;

            tween(item.node)
                .to(0.35, { position: new Vec3(targetX, targetY, 0), angle: item.node.angle + 120 }, { easing: 'cubicOut' })
                .call(() => {
                    item.node.destroy();
                    this._onDebrisDestroyed();
                })
                .start();
        }
    }

    private _onDebrisDestroyed(): void {
        this._clearedDebris++;
        const percent = Math.min(100, Math.floor((this._clearedDebris / this._totalDebris) * 100));

        if (this._progressLabel) {
            this._progressLabel.string = `CLEARED: ${this._clearedDebris}/${this._totalDebris} (${percent}%)`;
        }

        // Relic revealed if >= 75% debris cleared
        if (this._clearedDebris >= Math.ceil(this._totalDebris * 0.75) && !this._relicUnlocked) {
            this._unlockRelic();
        }
    }

    private _unlockRelic(): void {
        this._relicUnlocked = true;
        AudioManager.instance.playSparkleChime();

        if (this._relicGlowNode) {
            this._relicGlowNode.active = true;
            tween(this._relicGlowNode)
                .repeatForever(
                    tween(this._relicGlowNode)
                        .to(0.8, { scale: new Vec3(1.08, 1.08, 1) })
                        .to(0.8, { scale: new Vec3(0.96, 0.96, 1) })
                )
                .start();
        }

        if (this._relicPromptNode) {
            this._relicPromptNode.active = true;
            tween(this._relicPromptNode)
                .repeatForever(
                    tween(this._relicPromptNode)
                        .to(0.6, { position: new Vec3(0, 150, 0) })
                        .to(0.6, { position: new Vec3(0, 135, 0) })
                )
                .start();
        }
    }

    private _buildHUD(): void {
        const hud = new Node('PeelingHUD');
        this._rootNode.addChild(hud);
        hud.setPosition(0, 270);

        const titleNode = new Node('Title');
        hud.addChild(titleNode);
        const tLbl = titleNode.addComponent(Label);
        tLbl.string = `📦 UNPACKING: ${GameData.getLocalized(this._unit.name)} - FLING CLUTTER AWAY!`;
        tLbl.fontSize = 20;
        tLbl.color = new Color(255, 230, 100, 255);
        titleNode.setPosition(0, 20);

        const progNode = new Node('Progress');
        hud.addChild(progNode);
        this._progressLabel = progNode.addComponent(Label);
        this._progressLabel.string = `CLEARED: 0/${this._totalDebris} (0%) - DRAG & FLING JUNK OFF SCREEN`;
        this._progressLabel.fontSize = 15;
        this._progressLabel.color = new Color(200, 220, 240, 255);
        progNode.setPosition(0, -10);
    }
}

