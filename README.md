# Space Cats

A cozy browser game: put meme cats and space decorations into space, poke them, and watch them bump into each other.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Play

- **Add**: drag an item from the palette into space, or tap it to drop it at a random spot.
- **Move**: drag it.
- **Poke**: tap a cat.
- **Palettes**: cats and decos each have their own tab.
- **Settings**: the hint, dark mode and edit buttons sit under the palette. **Hide** clears them all away.
- **Dark mode**: the ◐ button. The game is monochrome, so keep new assets grayscale.
- **Edit**: resize, flip, duplicate or delete items. Cats freeze while editing.

The scene is saved in the browser's `localStorage`.

## Run locally

ES modules do not load from `file://`, so serve the folder:

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765>.

## Publish on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Choose **Deploy from a branch**, then `main` and `/ (root)`.

All paths are relative, so it works under `https://<user>.github.io/<repo>/`.

## Layout

```
index.html
css/style.css
js/
  main.js            wiring
  config.js          game-wide tuning
  catalog.js         loads assets
  storage.js         localStorage
  engine/            world, cat, deco, movement styles
  ui/                palette, pointer (drag/tap), edit mode
assets/
  cats/index.json    list of cat ids
  cats/<id>/         cat.json + PNG frames
  decos/index.json   list of decos
  decos/*.svg
```

## Add a cat

1. Create `assets/cats/<id>/` with the frames (square PNGs, transparent, **facing right**; the game mirrors them for walking left).
2. Add a `cat.json` (copy one from another cat).
3. Add `<id>` to `assets/cats/index.json`.

| Field | Meaning |
| --- | --- |
| `frameSize` | width of a frame in pixels |
| `scale` | size relative to other cats |
| `body` | `[x, y, width, height]` of the cat inside a frame, for tapping and bumping |
| `animations.<name>` | `fps`, `frames`, and `bounds` (everything drawn, kept on screen) |
| `states.idle`, `states.active` | how the cat behaves, see below |

An `idle` animation is required (it is also the palette picture).

State fields: `animation`, `movement` (`still` or `wander`), `speed` (frame widths per second), `moveFor` and `restFor` (`[min, max]` seconds), `restAnimation`, and `duration` (seconds, `active` only).

For a new kind of movement, add it to `js/engine/movements.js`.

## Add a deco

Put a square image in `assets/decos/` and add an entry to `assets/decos/index.json`.
