import { CONFIG } from '../config.js';

// Click and drag on the space itself. Several fingers can drag several things.
export function bindPointer({ world, onTap, onSelect, onDrop }) {
  const { canvas } = world;
  const drags = new Map();

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const entity = world.pick(e.clientX, e.clientY);
    if (world.editing) onSelect(entity);
    if (!entity || entity.held) return;
    canvas.setPointerCapture(e.pointerId);
    drags.set(e.pointerId, {
      entity,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: entity.x - e.clientX,
      offsetY: entity.y - e.clientY,
      moved: false,
    });
  });

  canvas.addEventListener('pointermove', (e) => {
    const drag = drags.get(e.pointerId);
    if (!drag) {
      canvas.style.cursor = world.pick(e.clientX, e.clientY) ? 'grab' : 'default';
      return;
    }
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < CONFIG.dragThreshold) return;
      drag.moved = true;
      drag.entity.held = true;
      world.bringToFront(drag.entity);
      if (world.editing) onSelect(drag.entity);
      canvas.style.cursor = 'grabbing';
    }
    drag.entity.x = e.clientX + drag.offsetX;
    drag.entity.y = e.clientY + drag.offsetY;
    drag.entity.keepInside(world.width, world.height);
  });

  const end = (e) => {
    const drag = drags.get(e.pointerId);
    if (!drag) return;
    drags.delete(e.pointerId);
    drag.entity.held = false;
    if (drag.moved) onDrop(drag.entity);
    else if (e.type === 'pointerup' && !world.editing) onTap(drag.entity);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}
