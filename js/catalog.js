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

async function loadCat(id) {
  const def = await json(`cats/${id}/cat.json`);
  const cache = new Map();
  const load = (file) => {
    if (!cache.has(file)) cache.set(file, image(`cats/${id}/${file}`));
    return cache.get(file);
  };
  await Promise.all(Object.values(def.animations).map(async (anim) => {
    anim.images = await Promise.all(anim.frames.map(load));
  }));
  return { ...def, id, kind: 'cat', thumb: def.animations.idle.images[0], crop: def.body };
}

async function loadDeco(def) {
  const img = await image(`decos/${def.file}`);
  return { ...def, kind: 'deco', thumb: img, crop: null };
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

export async function loadCatalog() {
  const [catIds, decoDefs] = await Promise.all([json('cats/index.json'), json('decos/index.json')]);
  const [cat, deco] = await Promise.all([loadAll(catIds, loadCat), loadAll(decoDefs, loadDeco)]);
  return { cat, deco };
}
