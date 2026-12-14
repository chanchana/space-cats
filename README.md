# Space Cats

A cozy browser game: put meme cats and space decorations into space, poke them, and watch them bump into each other.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Play

- **Add**: drag an item from the palette into space, or tap it to drop it at a random spot.
- **Move**: drag it.
- **Poke**: tap a cat.
- **Palettes**: cats and decos each have their own tab.
- **Settings**: the hint, dark mode and edit buttons sit under the palette. **Hide** clears them all away.
- **Dark mode**: on by default, the ◐ button switches to light. The game is monochrome, so keep new assets grayscale.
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
  decos/index.json   list of deco ids
  decos/<id>/        deco.json + PNG frames
tools/onboard.py     adds cats and decos from the drop folders
```

## Add a cat or a deco

1. Draw the frames as transparent square PNGs, all the same size, **facing right** (the game mirrors them for walking left). Keep them grayscale.
2. Put them in a drop folder:

   ```
   new-cats/party-cat/idle-1.png, idle-2.png, active-1.png, ... (walk-1.png is optional)
   new-decos/star-1.png, star-2.png, ...
   ```

3. Run:

   ```bash
   python3 tools/onboard.py
   ```

4. Reload the game, then commit the new files in `assets/`.

Run it again after changing frames. It keeps the settings you edited in the JSON files. The drop folders are not committed.

A new cat sits still, or walks around if it has `walk` frames. To choose, name it and give a style: `sit`, `walk`, or `dash` (runs around when poked).

```bash
python3 tools/onboard.py party-cat --style dash
```

## Fine-tuning

| Field | Meaning |
| --- | --- |
| `name` | read out by screen readers |
| `scale` | size on screen, `1` keeps the proportions you drew |
| `body` | `[x, y, width, height]` used for tapping and bumping |
| `animations.<name>` | `fps`, `frames` (repeat a file to change the order), `bounds` |
| `states.idle`, `states.active` | cats only: how it behaves |

State fields: `animation`, `movement` (`still` or `wander`), `speed` (frame widths per second), `moveFor` and `restFor` (`[min, max]` seconds), `restAnimation`, and `duration` (seconds, `active` only).

For a new kind of movement, add it to `js/engine/movements.js`.
