import { CONFIG } from '../config.js';
import { Cat } from './cat.js';
import { Deco } from './deco.js';
import { clamp } from './entity.js';

const TYPES = { cat: Cat, deco: Deco };
const WORDS = ['bonk!', 'meow!', 'huh?', 'oof', '!!'];

// Owns the canvas, the entities and the game loop.
export class World {
  constructor(canvas, catalog) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.catalog = catalog;
    this.entities = [];
    this.effects = [];
    this.stars = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.4, p: Math.random() * 6 }));
    this.width = this.height = this.unit = 0;
    this.time = 0;
    this.editing = false;
    this.selected = null;
    this.colors = { star: '#999', line: '#999', ink: '#eee', bg: '#222', glow: '#fffc' }; // set by the theme
  }

  // width/height: the whole canvas. floor: the lowest point entities may reach.
  resize(width, height, floor) {
    const sx = this.width ? width / this.width : 1;
    const sy = this.height ? floor / this.height : 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = width;
    this.height = floor;
    this.canvasHeight = height;
    this.unit = clamp(Math.min(width, height) * CONFIG.spriteRatio, CONFIG.spriteMin, CONFIG.spriteMax);
    for (const e of this.entities) {
      e.x *= sx;
      e.y *= sy;
      this.fit(e);
    }
  }

  fit(entity) {
    entity.resize(this.unit);
    entity.keepInside(this.width, this.height);
  }

  // item: { kind, type, scale, flip }. Position is in pixels.
  spawn(item, x, y) {
    const def = this.catalog[item.kind]?.get(item.type);
    if (!def) return null;
    const entity = new TYPES[item.kind](def, { ...item, x, y });
    this.entities.push(entity);
    this.fit(entity);
    return entity;
  }

  remove(entity) {
    this.entities = this.entities.filter((e) => e !== entity);
    if (this.selected === entity) this.selected = null;
  }

  clear() {
    this.entities = [];
    this.effects = [];
    this.selected = null;
  }

  bringToFront(entity) {
    this.remove(entity);
    this.entities.push(entity);
  }

  // Decos first (behind), then cats ordered by depth. A held item is on top.
  drawOrder() {
    const layer = (e) => (e.held ? 2 : e.kind === 'cat' ? 1 : 0);
    return [...this.entities].sort((a, b) => layer(a) - layer(b) || (a.kind === 'cat' ? a.y - b.y : 0));
  }

  pick(x, y) {
    return this.drawOrder().reverse().find((e) => e.contains(x, y)) ?? null;
  }

  // Saved form, with positions as fractions so it works on any screen size.
  serialize() {
    return this.entities.map((e) => ({
      ...e.toJSON(),
      x: +(e.x / this.width).toFixed(4),
      y: +(e.y / this.height).toFixed(4),
    }));
  }

  load(items) {
    this.clear();
    for (const item of items) this.spawn(item, item.x * this.width, item.y * this.height);
  }

  update(dt) {
    this.time += dt;
    if (this.editing) return;
    for (const e of this.entities) e.update(dt, this.width, this.height);
    this.collide(this.entities.filter((e) => e.kind === 'cat'));
    for (const fx of this.effects) fx.age += dt;
    this.effects = this.effects.filter((fx) => fx.age < 0.6);
  }

  collide(cats) {
    for (let i = 0; i < cats.length; i++) {
      for (let j = i + 1; j < cats.length; j++) {
        const a = cats[i];
        const b = cats[j];
        if (a.held || b.held) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        const overlap = a.radius + b.radius - dist;
        if (overlap <= 0) continue;
        if (dist < 0.01) {
          const angle = Math.random() * Math.PI * 2;
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          dist = 1;
        }
        const nx = dx / dist;
        const ny = dy / dist;

        // Separate them, then send both flying apart.
        a.x -= (nx * overlap) / 2;
        a.y -= (ny * overlap) / 2;
        b.x += (nx * overlap) / 2;
        b.y += (ny * overlap) / 2;

        const fresh = Math.hypot(a.kx - b.kx, a.ky - b.ky) < this.unit * CONFIG.knockback;
        if (fresh) {
          const strength = this.unit * CONFIG.knockback;
          a.push(-nx, -ny, strength);
          b.push(nx, ny, strength);
          turnAway(a, -nx, -ny);
          turnAway(b, nx, ny);
          this.bonk(a.x + nx * a.radius, a.y + ny * a.radius);
        }
        a.activate();
        b.activate();
        a.keepInside(this.width, this.height);
        b.keepInside(this.width, this.height);
      }
    }
  }

  bonk(x, y) {
    if (this.effects.length > 12) return;
    this.effects.push({ x, y, age: 0, word: WORDS[Math.floor(Math.random() * WORDS.length)] });
  }

  draw() {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.width, this.canvasHeight);

    ctx.fillStyle = this.colors.star;
    for (const s of this.stars) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(this.time * 1.5 + s.p);
      ctx.beginPath();
      ctx.arc(s.x * this.width, s.y * this.canvasHeight, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const e of this.drawOrder()) {
      // Cats are white and stand out already; decos need the glow.
      ctx.shadowColor = e.kind === 'deco' ? this.colors.glow : 'transparent';
      ctx.shadowBlur = e.kind === 'deco' ? 8 : 0;
      e.draw(ctx);
    }
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    ctx.textAlign = 'center';
    ctx.font = '800 18px ui-rounded, system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = this.colors.bg;
    ctx.fillStyle = this.colors.ink;
    for (const fx of this.effects) {
      ctx.globalAlpha = 1 - fx.age / 0.6;
      ctx.strokeText(fx.word, fx.x, fx.y - fx.age * 40);
      ctx.fillText(fx.word, fx.x, fx.y - fx.age * 40);
    }
    ctx.globalAlpha = 1;

    if (this.editing) this.drawOutlines();
  }

  drawOutlines() {
    const { ctx } = this;
    ctx.save();
    ctx.setLineDash([6, 5]);
    for (const e of this.entities) {
      const b = e.hitBox();
      const active = e === this.selected;
      ctx.lineWidth = active ? 3 : 1.5;
      ctx.strokeStyle = active ? this.colors.ink : this.colors.line;
      ctx.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
    }
    ctx.restore();
  }

  start() {
    let last = performance.now();
    const frame = (now) => {
      // The first frame time can be slightly before "last", so never go backwards.
      this.update(Math.max(0, Math.min((now - last) / 1000, 0.05)));
      last = now;
      this.draw();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

// A walking cat changes course so that it leaves what it bumped into.
function turnAway(cat, nx, ny) {
  const speed = Math.hypot(cat.vx, cat.vy);
  cat.vx = nx * speed;
  cat.vy = ny * speed;
}
