import * as PIXI from 'pixi.js';
import 'pixi.js/unsafe-eval';

(window as unknown as { PIXI: typeof PIXI }).PIXI = PIXI;

