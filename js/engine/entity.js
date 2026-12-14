import { CONFIG } from '../config.js';

export const clamp = (v, min, max) => (max < min ? (min + max) / 2 : Math.min(max, Math.max(min, v)));
export const random = ([min, max]) => min + Math.random() * (max - min);

// Base class for anything placed in space. (x, y) is its visual centre in pixels.
export class Entity {
  constructor(def, { x = 0, y = 0, scale = 1, flip = false } = {}) {
    this.def = def;
    this.x = x;
    this.y = y;
    this.scale = clamp(scale, CONFIG.minScale, CONFIG.maxScale);
    this.flip = flip;
    this.held = false;
  }

  get kind() { return this.def.kind; }

  // Box around (x, y) that the pointer can grab: { left, top, right, bottom }.
  hitBox() { throw new Error('not implemented'); }

  // Box that must stay on screen. May be larger than the hit box.
  visualBox() { return this.hitBox(); }

  contains(px, py) {
    const b = this.hitBox();
    return px >= b.left && px <= b.right && py >= b.top && py <= b.bottom;
  }

  keepInside(width, height) {
    const b = this.visualBox();
    this.x = clamp(this.x, this.x - b.left, width - (b.right - this.x));
    this.y = clamp(this.y, this.y - b.top, height - (b.bottom - this.y));
  }

  toJSON() {
    return { kind: this.kind, type: this.def.id, scale: this.scale, flip: this.flip };
  }
}
