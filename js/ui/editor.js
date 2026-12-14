import { CONFIG } from '../config.js';
import { clamp, random } from '../engine/entity.js';

// Edit mode: cats freeze, and the selected item can be changed or removed.
export function createEditor({ world, onChange }) {
  const editButton = document.getElementById('edit-btn');
  const clearButton = document.getElementById('clear-btn');
  const tools = document.getElementById('edit-tools');
  const hint = document.getElementById('hint');

  const actions = {
    smaller: (e) => resize(e, -CONFIG.scaleStep),
    bigger: (e) => resize(e, CONFIG.scaleStep),
    flip: (e) => { e.flip = !e.flip; world.fit(e); },
    copy: (e) => {
      const offset = () => random([-1, 1]) * world.unit * 0.5;
      select(world.spawn(e.toJSON(), e.x + offset(), e.y + offset()));
    },
    delete: (e) => { world.remove(e); select(null); },
  };

  function resize(entity, step) {
    entity.scale = clamp(entity.scale + step, CONFIG.minScale, CONFIG.maxScale);
    world.fit(entity);
  }

  function refresh() {
    editButton.setAttribute('aria-pressed', String(world.editing));
    editButton.textContent = world.editing ? 'Done' : 'Edit';
    clearButton.hidden = !world.editing;
    tools.hidden = !world.editing;
    for (const button of tools.querySelectorAll('button')) button.disabled = !world.selected;
    hint.textContent = world.editing
      ? 'Tap something to select it. Drag to move.'
      : 'Drag cats and decos into space. Tap a cat!';
  }

  function select(entity) {
    world.selected = entity;
    refresh();
  }

  function setEditing(value) {
    world.editing = value;
    select(null);
  }

  editButton.addEventListener('click', () => {
    setEditing(!world.editing);
    onChange();
  });

  clearButton.addEventListener('click', () => {
    if (!window.confirm('Remove every cat and deco?')) return;
    world.clear();
    refresh();
    onChange();
  });

  tools.addEventListener('click', (event) => {
    const action = event.target.closest('button')?.dataset.action;
    if (!action || !world.selected) return;
    actions[action](world.selected);
    onChange();
  });

  window.addEventListener('keydown', (event) => {
    if (!world.selected || (event.key !== 'Delete' && event.key !== 'Backspace')) return;
    event.preventDefault();
    actions.delete(world.selected);
    onChange();
  });

  refresh();
  return { select, stop: () => setEditing(false) };
}
