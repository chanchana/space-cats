import { CONFIG } from './config.js';

// Returns null when there is nothing usable saved.
export function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(CONFIG.storageKey));
    if (!Array.isArray(data?.items)) return null;
    data.items = data.items.filter((i) => i && Number.isFinite(i.x) && Number.isFinite(i.y));
    return data;
  } catch {
    return null;
  }
}

export function writeSave(data) {
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(data));
  } catch {
    // Storage can be full or blocked (private mode); the game still works.
  }
}
