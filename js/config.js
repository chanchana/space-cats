// Game-wide tuning. Per-cat behaviour lives in assets/cats/<id>/cat.json.
export const CONFIG = {
  storageKey: 'space-cats:v1',

  // On-screen size of one full sprite frame, as a fraction of the shorter screen side.
  spriteRatio: 0.28,
  spriteMin: 110,
  spriteMax: 210,
  decoRatio: 0.65, // decos relative to a cat frame

  minScale: 0.5,
  maxScale: 2,
  scaleStep: 0.15,

  knockback: 1.6,      // bump strength, in sprite sizes per second
  friction: 3.5,       // how fast a bump wears off
  calmDown: 1.5,       // seconds after being active before a bump can trigger again
  dragThreshold: 6,    // pixels of movement before a press becomes a drag

  // Shown on the first visit only. x and y are fractions of the screen.
  starterScene: [
    { kind: 'deco', type: 'ringed_planet', x: 0.18, y: 0.22 },
    { kind: 'deco', type: 'moon', x: 0.82, y: 0.28 },
    { kind: 'deco', type: 'star', x: 0.55, y: 0.14 },
    { kind: 'cat', type: 'cry_banana', x: 0.22, y: 0.62 },
    { kind: 'cat', type: 'huh_cat', x: 0.55, y: 0.5 },
    { kind: 'cat', type: 'oiia', x: 0.8, y: 0.66 },
  ],
};
