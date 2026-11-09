import { Vec2, Vec3, Node, UITransform, Camera, Rect } from 'cc';

/**
 * Universal Coordinate Mapper for 2.5D / 2D UI & Texture Spaces.
 * Resolves 难点五: Full-platform coordinate transformation between
 * Browser Screen Space -> Camera World -> UITransform Local -> Normalized UV [0, 1] -> Pixel Grid.
 */
export class InputToUVConverter {
    private static _tempVec3 = new Vec3();
    private static _localPos = new Vec3();

    /**
     * Converts screen touch position to normalized UV coordinates [0, 1] relative to a target Node.
     * UV origin (0, 0) is top-left, (1, 1) is bottom-right (matching standard texture space).
     * @param screenPos Touch screen coordinate (Vec2 or Vec3)
     * @param targetNode The target Sprite or canvas node
     * @param camera The active Camera component
     * @returns Normalized Vec2 [0, 1] or null if out of node bounds
     */
    public static screenToUV(screenPos: Vec2 | Vec3, targetNode: Node, camera?: Camera): Vec2 | null {
        if (!targetNode || !targetNode.isValid) return null;

        const uiTransform = targetNode.getComponent(UITransform);
        if (!uiTransform) return null;

        // 1. Screen to World Space (taking camera orthographic into account)
        InputToUVConverter._tempVec3.set(screenPos.x, screenPos.y, 0);
        let worldPos = InputToUVConverter._tempVec3;
        if (camera) {
            camera.screenToWorld(InputToUVConverter._tempVec3, worldPos);
        }

        // 2. World Space to Node Local Space (taking node position, anchor, scale into account)
        uiTransform.convertToNodeSpaceAR(worldPos, InputToUVConverter._localPos);

        const width = uiTransform.width;
        const height = uiTransform.height;
        const anchorX = uiTransform.anchorX;
        const anchorY = uiTransform.anchorY;

        // Local bounding box: [-width * anchorX, width * (1 - anchorX)]
        const minX = -width * anchorX;
        const maxX = width * (1 - anchorX);
        const minY = -height * anchorY;
        const maxY = height * (1 - anchorY);

        const lx = InputToUVConverter._localPos.x;
        const ly = InputToUVConverter._localPos.y;

        // Bounds check
        if (lx < minX || lx > maxX || ly < minY || ly > maxY) {
            return null;
        }

        // Map to UV [0, 1] where (0, 0) is top-left
        const u = (lx - minX) / width;
        const v = 1.0 - (ly - minY) / height; // Invert Y for top-left origin

        return new Vec2(Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
    }

    /**
     * Maps normalized UV coordinate to integer discrete grid index (e.g. 16x16 CPU tracking grid).
     */
    public static uvToGrid(uv: Vec2, gridSize: number = 16): { x: number; y: number; index: number } {
        const gx = Math.min(gridSize - 1, Math.max(0, Math.floor(uv.x * gridSize)));
        const gy = Math.min(gridSize - 1, Math.max(0, Math.floor(uv.y * gridSize)));
        return {
            x: gx,
            y: gy,
            index: gy * gridSize + gx
        };
    }

    /**
     * Interpolates intermediate points between two screen coordinates to prevent "dotted line" artifacts.
     * @param from Previous point
     * @param to Current point
     * @param step Step distance in pixels (typically brushRadius * 0.4)
     */
    public static interpolatePoints(from: Vec2, to: Vec2, step: number = 10): Vec2[] {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= step) {
            return [to.clone()];
        }

        const count = Math.ceil(dist / step);
        const points: Vec2[] = [];
        for (let i = 1; i <= count; i++) {
            const t = i / count;
            points.push(new Vec2(from.x + dx * t, from.y + dy * t));
        }
        return points;
    }
}

