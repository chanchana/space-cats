import { CONFIG } from '../config.js';

// Draws a catalog entry, cropped to its body, into a square canvas.
function thumbnail(def, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const [x, y, w, h] = def.crop ?? [0, 0, def.thumb.width, def.thumb.height];
  const s = size / Math.max(w, h);
  ctx.drawImage(def.thumb, x, y, w, h, (size - w * s) / 2, (size - h * s) / 2, w * s, h * s);
  return canvas;
}

// onPlace(def, point) is called with a client point, or null for a plain tap.
export function createPalette({ catalog, onPlace, onChange, collapsed, tab }) {
  const root = document.getElementById('palette');
  const toggle = document.getElementById('palette-toggle');
  const tabs = [...root.querySelectorAll('.palette-tab')];
  let current = tab === 'deco' ? 'deco' : 'cat';

  function setCollapsed(value) {
    root.classList.toggle('collapsed', value);
    toggle.setAttribute('aria-expanded', String(!value));
    toggle.textContent = value ? '▲ Show' : '▼ Hide';
  }

  // Cats and decos each have their own palette; one shows at a time.
  function setTab(value) {
    current = value;
    for (const button of tabs) {
      const selected = button.dataset.tab === value;
      button.setAttribute('aria-selected', String(selected));
      document.getElementById(`palette-${button.dataset.tab}`).hidden = !selected;
    }
  }

  for (const kind of ['cat', 'deco']) {
    const list = document.getElementById(`palette-${kind}`);
    for (const def of catalog[kind].values()) list.append(item(def, onPlace, root));
  }
  setTab(current);
  setCollapsed(collapsed);

  toggle.addEventListener('click', () => {
    setCollapsed(!root.classList.contains('collapsed'));
    onChange();
  });
  for (const button of tabs) {
    button.addEventListener('click', () => {
      setTab(button.dataset.tab);
      setCollapsed(false);
      onChange();
    });
  }

  return {
    element: root,
    get collapsed() { return root.classList.contains('collapsed'); },
    get tab() { return current; },
  };
}

function item(def, onPlace, palette) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'palette-item';
  button.dataset.id = def.id;
  button.setAttribute('aria-label', def.name); // pictures only, still named for screen readers
  button.append(thumbnail(def));

  let drag = null;
  let dragged = false;

  const finish = () => {
    drag?.ghost?.remove();
    drag = null;
  };

  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    finish();
    dragged = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null };
    button.setPointerCapture(e.pointerId);
  });

  button.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < CONFIG.dragThreshold) return;
      dragged = true;
      drag.ghost = thumbnail(def, 192);
      drag.ghost.className = 'drag-ghost';
      document.body.append(drag.ghost);
    }
    drag.ghost.style.left = `${e.clientX}px`;
    drag.ghost.style.top = `${e.clientY}px`;
  });

  button.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    const overPalette = e.clientY >= palette.getBoundingClientRect().top;
    if (drag.ghost && !overPalette) onPlace(def, { x: e.clientX, y: e.clientY });
    finish();
  });
  button.addEventListener('pointercancel', finish);

  // Tap, click or keyboard: drop it somewhere random.
  button.addEventListener('click', () => {
    if (!dragged) onPlace(def, null);
    dragged = false;
  });

  return button;
}
