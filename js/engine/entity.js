import { CONFIG } from '../config.js';

export const clamp = (v, min, max) => (max < min ? (min + max) / 2 : Math.min(max, Math.max(min, v)));
export const random = ([min, max]) => min + Math.random() * (max - min);

const MIN_HIT = 44; // smallest comfortable finger target

// Base class for anything placed in space: an animated sprite whose (x, y) is
// the centre of def.body, in screen pixels.
export class Entity {
  constructor(def, { x = 0, y = 0, scale = 1, flip = false } = {}) {
    this.def = def;
    this.x = x;
    this.y = y;
    this.scale = clamp(scale, CONFIG.minScale, CONFIG.maxScale);
    this.flip = flip;
    this.held = false;
    this.px = 0; // on-screen size of one frame
    this.animTime = 0;
  }

  get kind() { return this.def.kind; }
  get animation() { return this.def.animations.idle; }

  resize(unit) { this.px = unit * (this.def.scale ?? 1) * this.scale; }

  update(dt) { this.animTime += dt; }

  // Converts a [x, y, w, h] rectangle in frame pixels to screen space.
  // Flipping mirrors around the centre of the body.
  toScreen([x, y, w, h]) {
    const [bx, by, bw, bh] = this.def.body;
    const s = this.px / this.def.frameSize;
    let left = (x - (bx + bw / 2)) * s;
    let right = left + w * s;
    if (this.flip) [left, right] = [-right, -left];
    const top = (y - (by + bh / 2)) * s;
    return { left: this.x + left, right: this.x + right, top: this.y + top, bottom: this.y + top + h * s };
  }

  // Box the pointer can grab: { left, top, right, bottom }.
  hitBox() {
    const b = this.toScreen(this.def.body);
    const padX = Math.max(0, MIN_HIT - (b.right - b.left)) / 2;
    const padY = Math.max(0, MIN_HIT - (b.bottom - b.top)) / 2;
    return { left: b.left - padX, right: b.right + padX, top: b.top - padY, bottom: b.bottom + padY };
  }

  // Everything drawn, which must stay on screen.
  visualBox() { return this.toScreen(this.animation.bounds ?? this.def.body); }

  draw(ctx) {
    const { images, fps } = this.animation;
    const img = images[Math.floor(this.animTime * fps) % images.length];
    const [bx, by, bw, bh] = this.def.body;
    const s = this.px / this.def.frameSize;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -(bx + bw / 2) * s, -(by + bh / 2) * s, this.px, this.px);
    ctx.restore();
  }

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
