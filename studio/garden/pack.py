"""Packs the painted pieces of the garden for the game.
python pack.py land|things|room|life|built|flowers|book FROM OUT    python pack.py list SPECIES FLOWERS LIST"""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageFilter

SIDE, GAP = 2048, 4


def save(im, path, quality):
    im.save(path, quality=quality, method=6, exact=False, alpha_quality=92)


def land(src, out):
    """Evens out slow changes of light and tone, which would show as a pattern where a piece is laid side by side."""
    want = dict(lawn=(.345, .470, .165), soil=(.36, .255, .18), path=(.74, .62, .45), bed=(.56, .54, .44))
    for name, tone in want.items():
        a = np.asarray(Image.open(f'{src}/{name}.png').convert('RGB')).astype(np.float32) / 255
        h, w = a.shape[:2]
        f = np.fft.rfft2(a, axes=(0, 1))
        fy, fx = np.fft.fftfreq(h)[:, None] * 160, np.fft.rfftfreq(w)[None] * 160
        # what changes over more than half a unit is taken out, by most of it
        keep = 1 - .82 * np.exp(-((fx ** 2 + fy ** 2) / 1.1 ** 2))
        keep[0, 0] = 1
        b = np.fft.irfft2(f * keep[..., None], s=(h, w), axes=(0, 1))
        m = b.mean((0, 1))
        b = np.array(tone) * (np.clip(b, 0, 1) / m) ** (.80 if name == 'lawn' else .92)
        im = Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype(np.uint8)).filter(ImageFilter.UnsharpMask(.8, 45, 0))
        save(im, f'{out}/{name}.webp', 84)
        print(name, im.size, os.path.getsize(f'{out}/{name}.webp') // 1000, 'kB')


def tidy(im):
    """A shadow picture has a veil of almost nothing all over: take it away."""
    a = np.asarray(im).astype(np.float32)
    k = np.clip((a[..., 3] - 16) / 239, 0, 1) * 255
    return Image.fromarray(np.dstack([a[..., :3] * 0, k]).astype(np.uint8))


def cut(im):
    """Without the empty edges, and by how much it was cut at the left and the top."""
    box = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()
    return im.crop(box), box[0], box[1]


def things(src, out):
    parts, said = [], {}
    for path in sorted(glob.glob(f'{src}/*.json')):
        name, d = os.path.basename(path)[:-5], json.load(open(path))
        day, x, y = cut(Image.open(f'{src}/{name}.day.png').convert('RGBA'))
        said[name] = dict(x=round(d['x'] - x, 1), y=round(d['y'] - y, 1), ppu=d['ppu'])
        parts.append((name, 'day', day))
        if os.path.exists(f'{src}/{name}.night.png'):
            night = Image.open(f'{src}/{name}.night.png').convert('RGBA').crop((x, y, x + day.width, y + day.height))
            if name in ('table', 'chair', 'armchair'):  # furniture of the room, painted away from its fire: give it back the warm light
                night = Image.blend(night, Image.fromarray((np.asarray(day) * np.array([.78, .52, .33, 1])).astype(np.uint8)), .62)
            night.putalpha(day.getchannel('A'))
            parts.append((name, 'night', night))
        if name != 'lamp' and not name.startswith(('tuft', 'stone', 'step', 'room')):
            s, sx, sy = cut(tidy(Image.open(f'{src}/{name}.shadow.png').convert('RGBA')))
            said[name]['shadow'] = dict(x=round(d['shadow']['x'] - sx, 1), y=round(d['shadow']['y'] - sy, 1), ppu=d['ppu'] / 3)
            parts.append((name, 'shadow', s))
    # all pictures of one thing lie on one sheet
    sheets = []
    for name in sorted(said, key=lambda n: -max(p[2].height for p in parts if p[0] == n)):
        mine = [p for p in parts if p[0] == name]
        for k in range(len(sheets) + 1):
            if k == len(sheets):
                sheets.append([Image.new('RGBA', (SIDE, SIDE * 2)), []])
            spots = room(sheets[k][1], [p[2].size for p in mine])
            if spots:
                break
        for (_, kind, im), (x, y) in zip(mine, spots):
            sheets[k][0].paste(im, (x, y))
            box = [x, y, *im.size]
            if kind == 'shadow':
                said[name]['shadow']['at'] = box
            else:
                said[name][kind] = box
        said[name]['sheet'] = k
    for k, (im, shelves) in enumerate(sheets):
        save(im.crop((0, 0, SIDE, max(s[0] + s[1] for s in shelves))), f'{out}/things-{k}.webp', 88)
        print('sheet', k, os.path.getsize(f'{out}/things-{k}.webp') // 1000, 'kB')
    json.dump(dict(sheets=len(sheets), things=said), open(f'{out}/things.json', 'w'))


def room(shelves, sizes):
    """Finds a spot for each on the shelves of a sheet, or nothing if they do not all fit."""
    now, spots = [list(s) for s in shelves], []
    for w, h in sizes:
        w, h = w + GAP, h + GAP
        s = next((s for s in now if s[1] >= h and s[1] < h * 1.5 + 20 and s[2] + w <= SIDE), None)
        if not s:
            y = max((s[0] + s[1] for s in now), default=0)
            if y + h > SIDE * 2 or w > SIDE:
                return None
            s = [y, h, 0]
            now.append(s)
        spots.append((s[2], s[0]))
        s[2] += w
    shelves[:] = now
    return spots


def life(src, out):
    said = {}
    for path in sorted(glob.glob(f'{src}/*.json')):
        name = os.path.basename(path)[:-5]
        said[name] = json.load(open(path))
        save(Image.open(f'{src}/{name}.png').convert('RGBA'), f'{out}/{name}.webp', 88)
    json.dump(said, open(f'{out}/life.json', 'w'))
    print(sum(os.path.getsize(p) for p in glob.glob(f'{out}/*')) / 1e6, 'MB')


def built(src, out):
    """Turned round: a row for each way it stands, a column for each look. And a portrait of each for the book."""
    for path in sorted(glob.glob(f'{src}/*.json')):
        name, d = os.path.basename(path)[:-5], json.load(open(path))
        a = Image.open(f'{src}/{name}.png').convert('RGBA')
        w, h = d['w'], d['h']
        im = Image.new('RGBA', (w * d['rows'], h * d['ways']))
        for j in range(d['rows']):
            for i in range(d['ways']):
                im.paste(a.crop((i * w, j * h, (i + 1) * w, (j + 1) * h)), (j * w, i * h))
        save(im, f'{out}/{name}.webp', 86)
        if name.endswith('_back'):
            continue
        k = 1 if name == 'bridge' else 2 if name.endswith('_edge') and name != 'box_edge' else 0  # the side it looks best from
        one = im.crop((0, k * h, w, k * h + h))
        if os.path.exists(f'{src}/{name}_back.png'):
            one = Image.alpha_composite(Image.open(f'{src}/{name}_back.png').convert('RGBA').crop((k * w, 0, k * w + w, h)), one)
        one = one.crop(one.getbbox())
        k = min(220 / one.width, 290 / one.height, 1.6)
        one = one.resize((round(one.width * k), round(one.height * k)), Image.LANCZOS)
        card = Image.new('RGBA', (240, 320))
        card.paste(one, ((240 - one.width) // 2, 305 - one.height if one.height > 200 else (320 - one.height) // 2))
        save(card, f'{out}/{name}.book.webp', 86)
    print(sum(os.path.getsize(p) for p in glob.glob(f'{out}/*.webp')) / 1e6, 'MB')


def flowers(src, out):
    for path in sorted(glob.glob(f'{src}/*.json')):
        i = os.path.basename(path)[:-5]
        if not os.path.exists(f'{out}/{i}.webp'):
            save(Image.open(f'{src}/{i}.png').convert('RGBA'), f'{out}/{i}.webp', 82)
    print(sum(os.path.getsize(p) for p in glob.glob(f'{out}/*.webp')) / 1e6, 'MB')


def book(src, out):
    for path in sorted(glob.glob(f'{src}/*.png')):
        im = Image.open(path).convert('RGBA').resize((240, 320), Image.LANCZOS)
        save(im, f'{out}/{os.path.basename(path)[:-4]}.webp', 84)
    print(sum(os.path.getsize(p) for p in glob.glob(f'{out}/*.webp')) / 1e6, 'MB')


def listing(species, sheets, out):
    """Everything the game and the catalog know of each flower, one to a line."""
    rows = []
    for s in json.load(open(species)):
        at = f'{sheets}/{s["id"]}.json'
        if not os.path.exists(at):
            continue
        d = json.load(open(at))
        home = dict(deep='water', shallow='water', bank='edge').get(s.get('zone'), 'land')
        rows.append(dict(
            id=s['id'], name=s['name'], latin=s['latin'], native=s['native'], region=s['region'], seasons=s['seasons'], home=home,
            height=s['height'], apart=round(max(.12, s['spacing'] * 1.3), 2), colors=s['colors'][:5],
            sheet=[d['w'], d['h'], d['x'], d['y'], d['colors'], d['looks']]))
    open(out, 'w').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    print(len(rows), 'flowers')


if __name__ == '__main__':
    what, a, b = sys.argv[1:4]
    if what == 'list':
        listing(a, b, sys.argv[4])
    else:
        os.makedirs(b, exist_ok=True)
        dict(land=land, things=things, room=things, life=life, built=built, flowers=flowers, book=book)[what](a, b)
