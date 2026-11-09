import { Node, Sprite, SpriteFrame, UITransform, Vec2, Vec3, Color, Graphics, Label, tween, resources, ImageAsset, Texture2D, Camera, Button } from 'cc';
import { GameData, ItemConfig, make2D } from './GameData';
import { AudioManager } from './AudioManager';
import { InputToUVConverter } from './utils/InputToUVConverter';
import { Base64Assets } from './Base64Assets';

export interface RestorationCallbacks {
    onRestorationComplete: (item: ItemConfig, cleanliness: number) => void;
    onReturnHub: () => void;
}

export type CleanToolType = 'sponge' | 'brush' | 'polish';

export class RestorationWorkshop {
    private _rootNode: Node;
    private _item: ItemConfig;
    private _callbacks: RestorationCallbacks;
    private _camera?: Camera;

    // Workshop Nodes
    private _workbenchNode: Node | null = null;
    private _cleanBaseNode: Node | null = null;
    private _dirtyOverlayNode: Node | null = null;
    private _dirtySprite: Sprite | null = null;
    private _progressBarNode: Node | null = null;
    private _progressFillNode: Node | null = null;
    private _progressLabel: Label | null = null;
    private _finishBtnNode: Node | null = null;
    private _shineFxNode: Node | null = null;

    // Dynamic Canvas Eraser
    private _canvas: HTMLCanvasElement | null = null;
    private _ctx: CanvasRenderingContext2D | null = null;
    private _dirtyTexture: Texture2D | null = null;
    private _dirtyImgElement: HTMLImageElement | null = null;

    // CPU-Side 16x16 Completion Tracking Grid (Zero GPU readPixels)
    private readonly GRID_SIZE = 16;
    private _cpuGrid: boolean[] = [];
    private _cleanedCellCount = 0;
    private _cleanlinessRatio = 0.0;
    private _isFinished = false;

    // Touch & Velocity Tracking
    private _isPointerDown = false;
    private _lastTouchPos: Vec2 | null = null;
    private _lastTouchTime = 0;
    private _activeTool: CleanToolType = 'sponge';

    // Tool Radii
    private readonly TOOL_CONFIGS: Record<CleanToolType, { name: string; radius: number; color: string; desc: string }> = {
        'sponge': { name: '🧽 Sponge', radius: 46, color: '#F1C40F', desc: 'Broad sweep for dried mud and surface dirt' },
        'brush': { name: '🪥 Wire Brush', radius: 32, color: '#E67E22', desc: 'Intensive scraper for deep caked rust' },
        'polish': { name: '✨ Buffing Rag', radius: 40, color: '#3498DB', desc: 'Ultra-fine microfiber for high-gloss shine' }
    };

    constructor(rootNode: Node, item: ItemConfig, callbacks: RestorationCallbacks, camera?: Camera) {
        this._rootNode = rootNode;
        this._item = item;
        this._callbacks = callbacks;
        this._camera = camera;

        // Initialize 16x16 CPU tracking grid
        this._cpuGrid = new Array(this.GRID_SIZE * this.GRID_SIZE).fill(false);
        this._cleanedCellCount = 0;
        this._cleanlinessRatio = 0.0;
        this._isFinished = false;

        this._setupWorkshop();
    }

    private _setupWorkshop(): void {
        this._rootNode.removeAllChildren();

        // 1. Workshop Workbench Background
        const bgNode = new Node('WorkshopBG');
        this._rootNode.addChild(bgNode);
        const bgTransform = bgNode.addComponent(UITransform);
        bgTransform.setContentSize(1280, 720);

        resources.load('items/workshop_bg/spriteFrame', SpriteFrame, (err, sf) => {
            if (!err && sf && bgNode.isValid) {
                const sp = bgNode.addComponent(Sprite);
                sp.spriteFrame = sf;
            } else if (bgNode.isValid) {
                const g = bgNode.addComponent(Graphics);
                g.fillColor = new Color(38, 42, 50, 255);
                g.rect(-640, -360, 1280, 720);
                g.fill();
            }
        });

        // 2. Center Workbench Surface (Rubber ESD Work Mat)
        this._workbenchNode = new Node('WorkMat');
        this._rootNode.addChild(this._workbenchNode);
        this._workbenchNode.setPosition(0, -20);
        const matTransform = this._workbenchNode.addComponent(UITransform);
        matTransform.setContentSize(this._item.width + 120, this._item.height + 120);

        const gMat = this._workbenchNode.addComponent(Graphics);
        gMat.fillColor = new Color(28, 36, 46, 255);
        gMat.strokeColor = new Color(45, 60, 80, 255);
        gMat.lineWidth = 4;
        gMat.roundRect(-matTransform.width / 2, -matTransform.height / 2, matTransform.width, matTransform.height, 16);
        gMat.fill();
        gMat.stroke();

        // 3. Layer A: Clean Base Sprite (Underneath)
        this._cleanBaseNode = new Node('CleanBase');
        this._workbenchNode.addChild(this._cleanBaseNode);
        const cleanTransform = this._cleanBaseNode.addComponent(UITransform);
        cleanTransform.setContentSize(this._item.width, this._item.height);

        // Load Clean Base from instant Base64 data URL
        const cleanKey = `${this._item.id.toUpperCase()}_CLEAN`;
        const b64Clean = (Base64Assets as any)[cleanKey];
        if (b64Clean) {
            const cleanImg = new Image();
            cleanImg.crossOrigin = 'anonymous';
            cleanImg.src = b64Clean;
            cleanImg.onload = () => {
                const imgAsset = new ImageAsset(cleanImg);
                const texture = new Texture2D();
                texture.image = imgAsset;
                const sf = new SpriteFrame();
                sf.texture = texture;
                if (this._cleanBaseNode && this._cleanBaseNode.isValid) {
                    let sp = this._cleanBaseNode.getComponent(Sprite);
                    if (!sp) sp = this._cleanBaseNode.addComponent(Sprite);
                    sp.spriteFrame = sf;
                }
            };
        } else {
            resources.load(`${this._item.cleanTex}/spriteFrame`, SpriteFrame, (err, sf) => {
                if (!err && sf && this._cleanBaseNode && this._cleanBaseNode.isValid) {
                    let sp = this._cleanBaseNode.getComponent(Sprite);
                    if (!sp) sp = this._cleanBaseNode.addComponent(Sprite);
                    sp.spriteFrame = sf;
                }
            });
        }

        // 4. Layer B: Dynamic Erasable Dirty Overlay
        this._setupDynamicEraserLayer();

        // 5. Golden Shine FX Overlay
        this._shineFxNode = new Node('ShineFX');
        this._workbenchNode.addChild(this._shineFxNode);
        this._shineFxNode.active = false;
        const gShine = this._shineFxNode.addComponent(Graphics);
        gShine.strokeColor = new Color(255, 220, 60, 240);
        gShine.lineWidth = 8;
        gShine.roundRect(-cleanTransform.width / 2 - 8, -cleanTransform.height / 2 - 8, cleanTransform.width + 16, cleanTransform.height + 16, 18);
        gShine.stroke();

        // 6. Workshop Tool Rack & HUD
        this._buildWorkshopHUD();

        // 7. Input Event Listeners
        this._bindScrubbingInput();

        make2D(this._rootNode);
    }

    private _setupDynamicEraserLayer(): void {
        this._dirtyOverlayNode = new Node('DirtyOverlay');
        this._workbenchNode!.addChild(this._dirtyOverlayNode);
        const overlayTransform = this._dirtyOverlayNode.addComponent(UITransform);
        overlayTransform.setContentSize(this._item.width, this._item.height);

        this._dirtySprite = this._dirtyOverlayNode.addComponent(Sprite);

        // Create 512x512 offscreen canvas for real-time Porter-Duff dynamic erasure
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        this._canvas = canvas;
        this._ctx = ctx;

        // Load dirty image into canvas from instant Base64 data URL
        const dirtyKey = `${this._item.id.toUpperCase()}_DIRTY`;
        const b64Dirty = (Base64Assets as any)[dirtyKey];

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            this._dirtyImgElement = img;
            ctx.drawImage(img, 0, 0, 512, 512);
            this._refreshDirtyTexture();
        };

        if (b64Dirty) {
            img.src = b64Dirty;
        } else {
            resources.load(`${this._item.dirtyTex}/spriteFrame`, SpriteFrame, (err, sf) => {
                if (!err && sf && !this._dirtyImgElement) {
                    if (this._dirtySprite) this._dirtySprite.spriteFrame = sf;
                }
            });
        }
    }

    private _refreshDirtyTexture(): void {
        if (!this._canvas || !this._dirtySprite) return;

        try {
            const imgAsset = new ImageAsset(this._canvas);
            const texture = new Texture2D();
            texture.image = imgAsset;

            const sf = new SpriteFrame();
            sf.texture = texture;
            this._dirtySprite.spriteFrame = sf;
        } catch (e) {
            console.warn('[RestorationWorkshop] Texture upload fallback', e);
        }
    }

    private _bindScrubbingInput(): void {
        if (!this._dirtyOverlayNode) return;

        const onStart = (screenPos: Vec2) => {
            if (this._isFinished) return;
            this._isPointerDown = true;
            this._lastTouchPos = new Vec2(screenPos.x, screenPos.y);
            this._lastTouchTime = performance.now();
            this._applyBrush(screenPos, 0);
        };

        const onMove = (screenPos: Vec2) => {
            if (!this._isPointerDown || this._isFinished) return;
            const curPos = new Vec2(screenPos.x, screenPos.y);
            const now = performance.now();
            const dt = Math.max(0.001, (now - this._lastTouchTime) / 1000);
            const dist = this._lastTouchPos ? Vec2.distance(this._lastTouchPos, curPos) : 0;
            const velocity = dist / dt;

            const step = Math.max(6, this.TOOL_CONFIGS[this._activeTool].radius * 0.35);
            if (this._lastTouchPos) {
                const intermediate = InputToUVConverter.interpolatePoints(this._lastTouchPos, curPos, step);
                intermediate.forEach(pt => this._applyBrush(pt, velocity));
            } else {
                this._applyBrush(curPos, velocity);
            }

            AudioManager.instance.updateScrubVelocity(velocity, this._activeTool);
            this._lastTouchPos = curPos;
            this._lastTouchTime = now;
        };

        const onEnd = () => {
            this._isPointerDown = false;
            this._lastTouchPos = null;
            AudioManager.instance.stopScrub();
        };

        // Bind touch events
        this._dirtyOverlayNode.on(Node.EventType.TOUCH_START, (event: any) => onStart(event.getLocation()));
        this._dirtyOverlayNode.on(Node.EventType.TOUCH_MOVE, (event: any) => onMove(event.getLocation()));
        this._dirtyOverlayNode.on(Node.EventType.TOUCH_END, onEnd);
        this._dirtyOverlayNode.on(Node.EventType.TOUCH_CANCEL, onEnd);

        // Bind mouse events for desktop browsers
        this._dirtyOverlayNode.on(Node.EventType.MOUSE_DOWN, (event: any) => onStart(event.getLocation()));
        this._dirtyOverlayNode.on(Node.EventType.MOUSE_MOVE, (event: any) => onMove(event.getLocation()));
        this._dirtyOverlayNode.on(Node.EventType.MOUSE_UP, onEnd);

        // Also bind to workbench for smooth sweeping over edges
        if (this._workbenchNode) {
            this._workbenchNode.on(Node.EventType.TOUCH_MOVE, (event: any) => onMove(event.getLocation()));
            this._workbenchNode.on(Node.EventType.TOUCH_END, onEnd);
            this._workbenchNode.on(Node.EventType.MOUSE_MOVE, (event: any) => onMove(event.getLocation()));
            this._workbenchNode.on(Node.EventType.MOUSE_UP, onEnd);
        }
    }

    /**
     * Erases dirty pixels on offscreen canvas and updates CPU-side 16x16 completion grid.
     */
    private _applyBrush(screenPos: Vec2, velocity: number): void {
        if (!this._ctx || !this._canvas || !this._dirtyOverlayNode) return;

        // Convert screen coordinate to normalized UV [0, 1]
        const uv = InputToUVConverter.screenToUV(screenPos, this._dirtyOverlayNode, this._camera);
        if (!uv) return;

        // 1. Pixel coordinate on 512x512 Canvas
        const px = uv.x * 512;
        const py = uv.y * 512;
        const radius = this.TOOL_CONFIGS[this._activeTool].radius;

        // Porter-Duff dynamic eraser
        this._ctx.save();
        this._ctx.globalCompositeOperation = 'destination-out';

        // Soft radial gradient brush for organic, anti-aliased scrub edges
        const grad = this._ctx.createRadialGradient(px, py, radius * 0.2, px, py, radius);
        grad.addColorStop(0, 'rgba(0, 0, 0, 1.0)');
        grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

        this._ctx.fillStyle = grad;
        this._ctx.beginPath();
        this._ctx.arc(px, py, radius, 0, Math.PI * 2);
        this._ctx.fill();
        this._ctx.restore();

        // 2. CPU-Side 16x16 Grid Tracking (Zero GPU ReadPixels Overhead)
        const gridPos = InputToUVConverter.uvToGrid(uv, this.GRID_SIZE);
        // Stamp nearby grid cells covered by brush radius
        const uvRadius = radius / 512;
        const cellRadius = Math.ceil(uvRadius * this.GRID_SIZE);

        for (let dy = -cellRadius; dy <= cellRadius; dy++) {
            for (let dx = -cellRadius; dx <= cellRadius; dx++) {
                const gx = gridPos.x + dx;
                const gy = gridPos.y + dy;
                if (gx >= 0 && gx < this.GRID_SIZE && gy >= 0 && gy < this.GRID_SIZE) {
                    const idx = gy * this.GRID_SIZE + gx;
                    if (!this._cpuGrid[idx]) {
                        this._cpuGrid[idx] = true;
                        this._cleanedCellCount++;
                    }
                }
            }
        }

        // Fast update ratio
        const totalValidCells = this.GRID_SIZE * this.GRID_SIZE;
        this._cleanlinessRatio = Math.min(1.0, this._cleanedCellCount / totalValidCells);

        this._updateProgressDisplay();
        this._refreshDirtyTexture();

        // Check if finished (>= 92% completion criteria from GDD 2.3)
        if (this._cleanlinessRatio >= 0.92 && !this._isFinished) {
            this._triggerPerfectRestoration();
        }
    }

    private _updateProgressDisplay(): void {
        const percent = Math.floor(this._cleanlinessRatio * 100);
        if (this._progressLabel) {
            this._progressLabel.string = `CLEANLINESS: ${percent}% (TARGET: 92%)`;
            if (percent >= 92) {
                this._progressLabel.color = new Color(80, 255, 120, 255);
            }
        }

        if (this._progressFillNode) {
            const fillWidth = Math.min(380, Math.floor(380 * this._cleanlinessRatio));
            const g = this._progressFillNode.getComponent(Graphics);
            if (g) {
                g.clear();
                g.fillColor = percent >= 92 ? new Color(46, 204, 113, 255) : new Color(241, 196, 15, 255);
                g.roundRect(-190, -10, fillWidth, 20, 6);
                g.fill();
            }
        }
    }

    private _triggerPerfectRestoration(): void {
        this._isFinished = true;
        this._cleanlinessRatio = 1.0;
        AudioManager.instance.stopScrub();
        AudioManager.instance.playSparkleChime();

        // Wipe remaining dirty overlay completely
        if (this._dirtyOverlayNode) {
            tween(this._dirtyOverlayNode)
                .to(0.5, { scale: new Vec3(1.02, 1.02, 1) })
                .call(() => {
                    if (this._ctx && this._canvas) {
                        this._ctx.clearRect(0, 0, 512, 512);
                        this._refreshDirtyTexture();
                    }
                })
                .start();
        }

        // Golden Shine Pulsing VFX
        if (this._shineFxNode) {
            this._shineFxNode.active = true;
            tween(this._shineFxNode)
                .repeat(
                    3,
                    tween(this._shineFxNode)
                        .to(0.4, { scale: new Vec3(1.06, 1.06, 1) })
                        .to(0.4, { scale: new Vec3(1.0, 1.0, 1) })
                )
                .start();
        }

        // Update HUD
        if (this._progressLabel) {
            this._progressLabel.string = '✨ 100% PRISTINE RESTORATION ACHIEVED! ✨';
            this._progressLabel.color = new Color(255, 225, 60, 255);
        }

        // Show Next Button
        if (this._finishBtnNode) {
            this._finishBtnNode.active = true;
            tween(this._finishBtnNode)
                .to(0.4, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
                .start();
        }
    }

    private _buildWorkshopHUD(): void {
        // Top Title & Cleanliness Bar
        const topHUD = new Node('WorkshopTopHUD');
        this._rootNode.addChild(topHUD);
        topHUD.setPosition(0, 270);

        const titleNode = new Node('ItemTitle');
        topHUD.addChild(titleNode);
        const tLbl = titleNode.addComponent(Label);
        tLbl.string = `RESTORATION BENCH: ${GameData.getLocalized(this._item.name)}`;
        tLbl.fontSize = 22;
        tLbl.color = new Color(245, 245, 250, 255);
        titleNode.setPosition(0, 25);

        // Progress Bar Container
        this._progressBarNode = new Node('ProgressBar');
        topHUD.addChild(this._progressBarNode);
        this._progressBarNode.setPosition(0, -12);

        const gBar = this._progressBarNode.addComponent(Graphics);
        gBar.fillColor = new Color(20, 25, 32, 230);
        gBar.strokeColor = new Color(70, 85, 105, 255);
        gBar.lineWidth = 2;
        gBar.roundRect(-194, -14, 388, 28, 8);
        gBar.fill();
        gBar.stroke();

        this._progressFillNode = new Node('ProgressFill');
        this._progressBarNode.addChild(this._progressFillNode);
        this._progressFillNode.addComponent(Graphics);

        // Quick Auto-Clean Test Button
        const quickCleanBtn = new Node('QuickCleanBtn');
        topHUD.addChild(quickCleanBtn);
        quickCleanBtn.setPosition(290, -12);
        const utQ = quickCleanBtn.addComponent(UITransform);
        utQ.setContentSize(140, 36);
        const gQ = quickCleanBtn.addComponent(Graphics);
        gQ.fillColor = new Color(142, 68, 173, 230);
        gQ.strokeColor = new Color(255, 255, 255, 180);
        gQ.lineWidth = 1.5;
        gQ.roundRect(-70, -18, 140, 36, 8);
        gQ.fill();
        gQ.stroke();
        const qLblNode = new Node('Label');
        quickCleanBtn.addChild(qLblNode);
        const qLbl = qLblNode.addComponent(Label);
        qLbl.string = '⚡ 一键打磨 (95%)';
        qLbl.fontSize = 13;
        qLbl.color = new Color(255, 255, 255, 255);
        qLblNode.setPosition(0, 0);

        const qBtnComp = quickCleanBtn.addComponent(Button);
        const onQuickClean = () => {
            this._triggerPerfectRestoration();
        };
        qBtnComp.node.on(Button.EventType.CLICK, onQuickClean);
        quickCleanBtn.on(Node.EventType.TOUCH_END, onQuickClean);

        const progLblNode = new Node('ProgressLabel');
        this._progressBarNode.addChild(progLblNode);
        this._progressLabel = progLblNode.addComponent(Label);
        this._progressLabel.string = 'CLEANLINESS: 0% (TARGET: 92%) - DRAG TO SCRUB';
        this._progressLabel.fontSize = 14;
        this._progressLabel.color = new Color(240, 240, 245, 255);
        progLblNode.setPosition(0, -1);

        // Bottom Tool Selection Bar
        const toolBar = new Node('ToolBar');
        this._rootNode.addChild(toolBar);
        toolBar.setPosition(0, -270);

        const tools: CleanToolType[] = ['sponge', 'brush', 'polish'];
        tools.forEach((tool, idx) => {
            const conf = this.TOOL_CONFIGS[tool];
            const xPos = (idx - 1) * 190;

            const btnNode = new Node(`ToolBtn_${tool}`);
            toolBar.addChild(btnNode);
            btnNode.setPosition(xPos, 0);

            const ut = btnNode.addComponent(UITransform);
            ut.setContentSize(160, 52);
            ut.setAnchorPoint(0.5, 0.5);

            const gBtn = btnNode.addComponent(Graphics);
            this._drawToolButton(gBtn, tool === this._activeTool, conf.color);

            const lblNode = new Node('Label');
            btnNode.addChild(lblNode);
            const lbl = lblNode.addComponent(Label);
            lbl.string = conf.name;
            lbl.fontSize = 16;
            lbl.color = new Color(255, 255, 255, 255);
            lblNode.setPosition(0, 0);

            btnNode.on(Node.EventType.TOUCH_END, () => {
                AudioManager.instance.playClick();
                this._activeTool = tool;
                // Redraw buttons
                tools.forEach(t => {
                    const b = toolBar.getChildByName(`ToolBtn_${t}`);
                    if (b) {
                        const bg = b.getComponent(Graphics);
                        if (bg) this._drawToolButton(bg, t === this._activeTool, this.TOOL_CONFIGS[t].color);
                    }
                });
            });
        });

        // Finish & Go to Appraisal Button (Initially Hidden)
        this._finishBtnNode = new Node('FinishBtn');
        this._rootNode.addChild(this._finishBtnNode);
        this._finishBtnNode.setPosition(0, -190);
        this._finishBtnNode.setScale(0, 0, 1);
        this._finishBtnNode.active = false;

        const utFin = this._finishBtnNode.addComponent(UITransform);
        utFin.setContentSize(320, 60);
        utFin.setAnchorPoint(0.5, 0.5);

        const gFin = this._finishBtnNode.addComponent(Graphics);
        gFin.fillColor = new Color(46, 204, 113, 255);
        gFin.strokeColor = new Color(255, 255, 255, 220);
        gFin.lineWidth = 3;
        gFin.roundRect(-160, -30, 320, 60, 14);
        gFin.fill();
        gFin.stroke();

        const finLblNode = new Node('FinLabel');
        this._finishBtnNode.addChild(finLblNode);
        const finLbl = finLblNode.addComponent(Label);
        finLbl.string = '💰 GO TO APPRAISAL & SALE ➔';
        finLbl.fontSize = 17;
        finLbl.color = new Color(255, 255, 255, 255);
        finLblNode.setPosition(0, 0);

        const btnComp = this._finishBtnNode.addComponent(Button);
        btnComp.node.on(Button.EventType.CLICK, () => {
            AudioManager.instance.playClick();
            this._callbacks.onRestorationComplete(this._item, this._cleanlinessRatio);
        });

        this._finishBtnNode.on(Node.EventType.TOUCH_END, () => {
            AudioManager.instance.playClick();
            this._callbacks.onRestorationComplete(this._item, this._cleanlinessRatio);
        });
    }

    private _drawToolButton(g: Graphics, isSelected: boolean, hexColor: string): void {
        g.clear();
        g.fillColor = isSelected ? new Color().fromHEX(hexColor) : new Color(35, 42, 54, 230);
        g.strokeColor = isSelected ? new Color(255, 255, 255, 255) : new Color(70, 85, 105, 200);
        g.lineWidth = isSelected ? 3 : 1.5;
        g.roundRect(-80, -26, 160, 52, 10);
        g.fill();
        g.stroke();
    }
}

