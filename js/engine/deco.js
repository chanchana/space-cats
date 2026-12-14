import { CONFIG } from '../config.js';
import { Entity } from './entity.js';

export class Deco extends Entity {
  size(unit) {
    return unit * CONFIG.decoRatio * (this.def.scale ?? 1) * this.scale;
  }

  resize(unit) { this.px = this.size(unit); }

  hitBox() {
    const half = this.px / 2;
    return { left: this.x - half, top: this.y - half, right: this.x + half, bottom: this.y + half };
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.flip) ctx.scale(-1, 1);
    ctx.drawImage(this.def.thumb, -this.px / 2, -this.px / 2, this.px, this.px);
    ctx.restore();
  }
}
