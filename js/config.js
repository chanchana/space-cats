// Game-wide tuning. Per-cat behaviour lives in assets/cats/<id>/cat.json.
export const CONFIG = {
  storageKey: 'space-cats:v1',

  // On-screen size of one full sprite frame, as a fraction of the shorter screen side.
  spriteRatio: 0.28,
  spriteMin: 110,
  spriteMax: 210,

  minScale: 0.5,
  maxScale: 2,
  scaleStep: 0.15,

  knockback: 1.6,      // bump strength, in sprite sizes per second
  friction: 3.5,       // how fast a bump wears off
  calmDown: 1.5,       // seconds after being active before a bump can trigger again
  dragThreshold: 6,    // pixels of movement before a press becomes a drag

  // Shown on the first visit only. x and y are fractions of the screen.
  starterScene: [
    { kind: 'deco', type: 'moon', x: 0.82, y: 0.22 },
    { kind: 'deco', type: 'flower', x: 0.14, y: 0.8 },
    { kind: 'deco', type: 'flower', x: 0.62, y: 0.86, flip: true },
    { kind: 'cat', type: 'cry_banana', x: 0.22, y: 0.55 },
    { kind: 'cat', type: 'huh_cat', x: 0.52, y: 0.4 },
    { kind: 'cat', type: 'oiia', x: 0.78, y: 0.64 },
  ],
};
