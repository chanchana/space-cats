#!/usr/bin/env python3
"""Add or update cats and decos from the drop folders.

    new-cats/<cat-name>/idle-1.png, active-1.png, (walk-1.png) ...
    new-decos/<deco-name>-1.png, <deco-name>-2.png ...

    python3 tools/onboard.py                        # everything in both folders
    python3 tools/onboard.py party-cat              # only this one
    python3 tools/onboard.py party-cat --style dash # sit, walk or dash (cats)

Settings already in a cat.json or deco.json (name, scale, speed, frame order)
are kept. Only Python's standard library is needed.
"""
import argparse
import json
import re
import shutil
import struct
import sys
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRAME = re.compile(r'^(.+)-(\d+)\.png$', re.IGNORECASE)
DEFAULT_FPS = {'cat': {'idle': 3, 'walk': 9, 'active': 8}, 'deco': {'idle': 3}}

# How a new cat behaves. "sit" and "walk" describe idle; "dash" describes active.
STYLES = {
    'sit': {
        'idle': {'animation': 'idle', 'movement': 'still'},
        'active': {'animation': 'active', 'movement': 'still', 'duration': 2},
    },
    'walk': {
        'idle': {'animation': 'walk', 'movement': 'wander', 'speed': 0.35,
                 'moveFor': [2, 5], 'restFor': [0.4, 1.2], 'restAnimation': 'idle'},
        'active': {'animation': 'active', 'movement': 'still', 'duration': 2.4},
    },
    'dash': {
        'idle': {'animation': 'idle', 'movement': 'still'},
        'active': {'animation': 'active', 'movement': 'wander', 'speed': 2.6,
                   'moveFor': [0.25, 0.7], 'duration': 4},
    },
}


def slug(name):
    return re.sub(r'[^a-z0-9]+', '_', name.lower()).strip('_')


def read_png(path):
    """Returns (width, height, [x0, y0, x1, y1] of the visible pixels)."""
    data = path.read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError(f'{path.name} is not a PNG')
    i, idat = 8, b''
    while i < len(data):
        length = struct.unpack('>I', data[i:i + 4])[0]
        kind, chunk = data[i + 4:i + 8], data[i + 8:i + 8 + length]
        i += 12 + length
        if kind == b'IHDR':
            width, height, depth, color, _, _, interlace = struct.unpack('>IIBBBBB', chunk)
            if (depth, color, interlace) != (8, 6, 0):
                raise ValueError(f'{path.name}: export it as a transparent (8-bit RGBA, not interlaced) PNG')
        elif kind == b'IDAT':
            idat += chunk

    raw, stride = zlib.decompress(idat), width * 4
    previous = bytearray(stride)
    xs, ys = [], []
    for y in range(height):
        start = y * (stride + 1)
        mode, row = raw[start], bytearray(raw[start + 1:start + 1 + stride])
        for x in range(stride):
            a = row[x - 4] if x >= 4 else 0
            b = previous[x]
            c = previous[x - 4] if x >= 4 else 0
            if mode == 1:
                row[x] = (row[x] + a) & 255
            elif mode == 2:
                row[x] = (row[x] + b) & 255
            elif mode == 3:
                row[x] = (row[x] + (a + b) // 2) & 255
            elif mode == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                row[x] = (row[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        visible = [x for x, alpha in enumerate(row[3::4]) if alpha > 40]
        if visible:
            xs += (visible[0], visible[-1])
            ys.append(y)
        previous = row
    if not xs:
        raise ValueError(f'{path.name} is completely transparent')
    return width, height, [min(xs), min(ys), max(xs) + 1, max(ys) + 1]


def union(boxes):
    """Smallest [x, y, width, height] around all the [x0, y0, x1, y1] boxes."""
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    return [x0, y0, max(b[2] for b in boxes) - x0, max(b[3] for b in boxes) - y0]


def sources():
    """Yields (kind, id, {animation: [frame paths in order]})."""
    for folder in sorted(p for p in (ROOT / 'new-cats').glob('*') if p.is_dir()):
        animations = {}
        for path in folder.iterdir():
            match = FRAME.match(path.name)
            if match:
                animations.setdefault(match[1].lower(), []).append((int(match[2]), path))
        yield 'cat', slug(folder.name), {k: [p for _, p in sorted(v)] for k, v in animations.items()}

    decos = {}
    for path in (ROOT / 'new-decos').glob('*'):
        match = FRAME.match(path.name)
        if match:
            decos.setdefault(slug(match[1]), []).append((int(match[2]), path))
    for name, frames in sorted(decos.items()):
        yield 'deco', name, {'idle': [p for _, p in sorted(frames)]}


def onboard(kind, asset_id, animations, style):
    if kind == 'cat' and not {'idle', 'active'} <= animations.keys():
        raise ValueError('a cat needs idle-1.png and active-1.png (walk-1.png is optional)')

    folder = ROOT / 'assets' / f'{kind}s' / asset_id
    manifest = folder / f'{kind}.json'
    old = json.loads(manifest.read_text()) if manifest.exists() else {}

    boxes, sizes = {}, set()
    for name, paths in animations.items():
        for path in paths:
            width, height, box = read_png(path)
            sizes.add((width, height))
            boxes.setdefault(name, []).append(box)
    if len(sizes) != 1 or len(set(next(iter(sizes)))) != 1:
        raise ValueError(f'all frames must be square and the same size, found {sorted(sizes)}')

    folder.mkdir(parents=True, exist_ok=True)
    result = {
        'name': old.get('name', asset_id.replace('_', ' ').title()),
        'frameSize': next(iter(sizes))[0],
        'scale': old.get('scale', 1),
        'body': old.get('body') or union(boxes['idle']),
        'animations': {},
    }
    for name, paths in animations.items():
        for path in paths:
            shutil.copyfile(path, folder / path.name)
        files = [p.name for p in paths]
        before = old.get('animations', {}).get(name, {})
        # Keep a hand-made order (such as a ping-pong) while the files are the same.
        keep = set(before.get('frames', [])) == set(files)
        result['animations'][name] = {
            'fps': before.get('fps', DEFAULT_FPS[kind].get(name, 6)),
            'frames': before['frames'] if keep else files,
            'bounds': union(boxes[name]),
        }

    if kind == 'cat':
        if style or 'states' not in old:
            chosen = style or ('walk' if 'walk' in animations else 'sit')
            if chosen == 'walk' and 'walk' not in animations:
                raise ValueError('the walk style needs walk-1.png')
            result['states'] = STYLES[chosen]
        else:
            result['states'] = old['states']

    manifest.write_text(json.dumps(result, indent=2) + '\n')

    index = ROOT / 'assets' / f'{kind}s' / 'index.json'
    ids = json.loads(index.read_text()) if index.exists() else []
    if asset_id not in ids:
        index.write_text(json.dumps(ids + [asset_id]) + '\n')
    return 'updated' if old else 'added'


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('names', nargs='*', help='only these cats or decos')
    parser.add_argument('--style', choices=STYLES, help='behaviour for the named cats')
    args = parser.parse_args()
    if args.style and not args.names:
        parser.error('--style needs the name of a cat')

    wanted = {slug(n) for n in args.names}
    found = [s for s in sources() if not wanted or s[1] in wanted]
    missing = wanted - {s[1] for s in found}
    failed = bool(missing)
    for name in sorted(missing):
        print(f'{name}: not found in new-cats/ or new-decos/')
    for kind, asset_id, animations in found:
        try:
            print(f'{kind} {asset_id}: {onboard(kind, asset_id, animations, args.style)}')
        except (ValueError, OSError) as error:
            print(f'{kind} {asset_id}: skipped, {error}')
            failed = True
    if not found and not wanted:
        print('Nothing in new-cats/ or new-decos/.')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
