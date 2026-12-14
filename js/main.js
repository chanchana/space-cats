import { CONFIG } from './config.js';
import { loadCatalog } from './catalog.js';
import { loadSave, writeSave } from './storage.js';
import { World } from './engine/world.js';
import { random } from './engine/entity.js';
import { createPalette } from './ui/palette.js';
import { createTheme } from './ui/theme.js';
import { createEditor } from './ui/editor.js';
import { bindPointer } from './ui/pointer.js';

async function main() {
  const saved = loadSave();
  let world = null;
  let palette = null;

  const save = () => {
    if (!palette) return; // still loading
    writeSave({ themeChoice: theme.choice, paletteCollapsed: palette.collapsed, paletteTab: palette.tab, items: world.serialize() });
  };

  // Applied before the assets load, so the theme does not flash while loading.
  const theme = createTheme({ initial: saved?.themeChoice, onChange: save });

  const catalog = await loadCatalog();
  world = new World(document.getElementById('space'), catalog);
  theme.attach(world);

  // The palette is a wall: entities stay above it while it is open.
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const floor = palette.collapsed ? height : palette.element.getBoundingClientRect().top;
    world.resize(width, height, floor);
  };

  palette = createPalette({
    catalog,
    collapsed: saved?.paletteCollapsed ?? false,
    tab: saved?.paletteTab,
    onChange: () => {
      // Collapsing hides the Done button, so it also ends edit mode.
      if (palette.collapsed) editor.stop();
      resize();
      save();
    },
    onPlace: (def, point) => {
      const x = point?.x ?? random([0.15, 0.85]) * world.width;
      const y = point?.y ?? random([0.2, 0.8]) * world.height;
      const entity = world.spawn({ kind: def.kind, type: def.id }, x, y);
      if (world.editing) editor.select(entity);
      save();
    },
  });

  const editor = createEditor({ world, onChange: save });

  bindPointer({
    world,
    onTap: (entity) => entity.activate?.({ force: true }),
    onSelect: editor.select,
    onDrop: save,
  });

  resize();
  world.load(saved?.items ?? CONFIG.starterScene);
  window.addEventListener('resize', resize);

  // Cats wander, so also save positions from time to time and on leaving.
  setInterval(save, 5000);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  world.start();
  window.spaceCats = world; // handy in the browser console
}

main().catch((error) => {
  console.error(error);
  document.getElementById('hint').textContent =
    'Could not load the game. Run it through a web server, not by opening the file.';
});
