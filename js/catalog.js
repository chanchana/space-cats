// Loads every cat and deco listed under assets/.
const ASSETS = new URL('../assets/', import.meta.url);

async function json(path) {
  const res = await fetch(new URL(path, ASSETS));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

function image(path) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Cannot load ${path}`));
    img.src = new URL(path, ASSETS);
  });
}

// Cats and decos share one layout: <kind>s/<id>/<kind>.json plus PNG frames.
async function loadSprite(kind, id) {
  const dir = `${kind}s/${id}`;
  const def = await json(`${dir}/${kind}.json`);
  const cache = new Map();
  const load = (file) => {
    if (!cache.has(file)) cache.set(file, image(`${dir}/${file}`));
    return cache.get(file);
  };
  await Promise.all(Object.values(def.animations).map(async (anim) => {
    anim.images = await Promise.all(anim.frames.map(load));
  }));
  return { ...def, id, kind, thumb: def.animations.idle.images[0], crop: def.body };
}

// A broken entry is skipped so that one bad asset does not stop the game.
async function loadAll(list, loader) {
  const results = await Promise.allSettled(list.map(loader));
  const map = new Map();
  for (const result of results) {
    if (result.status === 'fulfilled') map.set(result.value.id, result.value);
    else console.error(result.reason);
  }
  return map;
}

async function loadKind(kind) {
  const ids = await json(`${kind}s/index.json`);
  return loadAll(ids, (id) => loadSprite(kind, id));
}

export async function loadCatalog() {
  const [cat, deco] = await Promise.all([loadKind('cat'), loadKind('deco')]);
  return { cat, deco };
}
