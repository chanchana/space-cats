import { CONFIG } from '../config.js';
import { Entity, clamp } from './entity.js';
import { MOVEMENTS } from './movements.js';

export class Cat extends Entity {
  constructor(def, options) {
    super(def, options);
    this.vx = this.vy = 0; // own walking
    this.kx = this.ky = 0; // knockback from bumps
    this.px = 0;
    this.calm = 1;         // no bump triggers right after spawning
    this.setState('idle');
  }

  resize(unit) {
    const next = unit * (this.def.scale ?? 1) * this.scale;
    const ratio = this.px ? next / this.px : 1;
    this.vx *= ratio;
    this.vy *= ratio;
    this.px = next;
  }

  get state() { return this.def.states[this.stateName]; }
  get movement() { return MOVEMENTS[this.state.movement] ?? MOVEMENTS.still; }
  get animation() {
    const name = this.resting ? this.state.restAnimation ?? this.state.animation : this.state.animation;
    return this.def.animations[name];
  }

  setState(name) {
    this.stateName = name;
    this.stateTime = 0;
    this.animTime = 0;
    this.movement.enter(this, this.state);
  }

  // Called on click (force) and on bumping another cat.
  activate({ force = false } = {}) {
    if (this.stateName === 'active' || (!force && this.calm > 0)) return;
    this.setState('active');
  }

  push(nx, ny, strength) {
    this.kx += nx * strength;
    this.ky += ny * strength;
  }

  update(dt, width, height) {
    if (this.held) {
      this.animTime += dt;
      return;
    }
    this.stateTime += dt;
    this.animTime += dt;
    this.calm = Math.max(0, this.calm - dt);

    if (this.stateName === 'active' && this.stateTime >= this.state.duration) {
      this.setState('idle');
      this.calm = CONFIG.calmDown;
    }

    // Walking was started before the size was known.
    if (this.state.movement !== 'still' && !this.resting && !this.vx && !this.vy) {
      this.movement.enter(this, this.state);
    }
    this.movement.update(this, this.state, dt);

    this.x += (this.vx + this.kx) * dt;
    this.y += (this.vy + this.ky) * dt;
    const decay = Math.exp(-CONFIG.friction * dt);
    this.kx *= decay;
    this.ky *= decay;

    if (Math.abs(this.vx) > 1) this.flip = this.vx < 0;
    this.bounce(width, height);
  }

  // Turn around at the screen edges.
  bounce(width, height) {
    const b = this.visualBox();
    if (b.left < 0) { this.vx = Math.abs(this.vx); this.kx = Math.abs(this.kx); }
    if (b.right > width) { this.vx = -Math.abs(this.vx); this.kx = -Math.abs(this.kx); }
    if (b.top < 0) { this.vy = Math.abs(this.vy); this.ky = Math.abs(this.ky); }
    if (b.bottom > height) { this.vy = -Math.abs(this.vy); this.ky = -Math.abs(this.ky); }
    this.keepInside(width, height);
  }

  // Converts a [x, y, w, h] rectangle in frame pixels to screen space.
  // (x, y) of the cat is the centre of def.body, and flipping mirrors around it.
  toScreen([x, y, w, h]) {
    const [bx, by, bw, bh] = this.def.body;
    const s = this.px / this.def.frameSize;
    let left = (x - (bx + bw / 2)) * s;
    let right = left + w * s;
    if (this.flip) [left, right] = [-right, -left];
    const top = (y - (by + bh / 2)) * s;
    return { left: this.x + left, right: this.x + right, top: this.y + top, bottom: this.y + top + h * s };
  }

  hitBox() { return this.toScreen(this.def.body); }
  visualBox() { return this.toScreen(this.animation.bounds ?? this.def.body); }

  // Circle used for cat-to-cat collisions.
  get radius() {
    const [, , w, h] = this.def.body;
    return clamp((w + h) / 4, 0, this.def.frameSize / 2) * 0.85 * (this.px / this.def.frameSize);
  }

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
}
