// Movement styles that cat.json can name. Each sets cat.vx / cat.vy.
// Add a new style here and use its key as "movement" in any cat state.
import { random } from './entity.js';

export const MOVEMENTS = {
  still: {
    enter(cat) { cat.vx = cat.vy = 0; cat.resting = false; },
    update() {},
  },

  // Walk in a random direction, optionally resting in between.
  wander: {
    enter(cat, state) { heading(cat, state); },
    update(cat, state, dt) {
      cat.moveTimer -= dt;
      if (cat.moveTimer > 0) return;
      if (!cat.resting && state.restFor) {
        cat.resting = true;
        cat.vx = cat.vy = 0;
        cat.moveTimer = random(state.restFor);
      } else {
        heading(cat, state);
      }
    },
  },
};

function heading(cat, state) {
  const angle = Math.random() * Math.PI * 2;
  const speed = (state.speed ?? 0.3) * cat.px;
  cat.vx = Math.cos(angle) * speed;
  cat.vy = Math.sin(angle) * speed;
  cat.moveTimer = random(state.moveFor ?? [1, 3]);
  cat.resting = false;
}
