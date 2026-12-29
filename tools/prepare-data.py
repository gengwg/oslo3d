# Raw Overpass downloads and 3D-GloBFP heights -> the small files kept in data/.
# Run: uv run --no-project --with pillow --with numpy python tools/prepare-data.py <dir with osm.json, bld.json, tree.json, glb.json>
#   osm.json, bld.json, tree.json: data/osm.overpassql, data/buildings.overpassql, data/trees.overpassql (OpenStreetMap, ODbL)
#   glb.json: tools/fetch-heights.py from 3D-GloBFP (Che et al., CC BY 4.0)
import gzip, io, json, math, pathlib, sys, urllib.request
import numpy as np
from PIL import Image
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).parent.parent / 'data'
R = lambda p: [round(p['lon'], 6), round(p['lat'], 6)]
def save(name, rows):
    with gzip.GzipFile(out / name, 'wb', mtime=0) as f: f.write(('[' + ',\n'.join(json.dumps(r, separators=(',', ':'), ensure_ascii=False) for r in rows) + ']').encode())
    print(name, len(rows), (out / name).stat().st_size >> 10, 'KB')
def rings(e): # closed rings of a relation, open member ways joined end to end
    done = []
    for role in ('outer', 'inner'):
        open_ = []
        for m in e.get('members', []):
            if m.get('geometry') and (m['role'] or 'outer') == role:
                g = [R(p) for p in m['geometry'] if p]
                (done.append([role, g]) if g[0] == g[-1] and len(g) > 3 else open_.append(g))
        while open_:
            c = open_.pop(); again = True
            while again and c[0] != c[-1]:
                again = False
                for i, s in enumerate(open_):
                    if s[0] == c[-1]: c = c + s[1:]
                    elif s[-1] == c[-1]: c = c + s[-2::-1]
                    elif s[-1] == c[0]: c = s + c[1:]
                    elif s[0] == c[0]: c = s[::-1] + c[1:]
                    else: continue
                    open_.pop(i); again = True; break
            if c[0] == c[-1] and len(c) > 3: done.append([role, c])
    return done
KEEP = {'highway', 'name', 'name:en', 'oneway', 'bridge', 'tunnel', 'railway', 'service', 'waterway', 'natural', 'landuse', 'leisure', 'amenity', 'tourism', 'historic', 'place', 'man_made', 'lanes', 'area', 'layer', 'parking', 'barrier', 'height', 'usage', 'sport', 'surface', 'covered', 'colour', 'station', 'subway', 'cutting'}
rows = []
for e in json.load(open(src / 'osm.json'))['elements']:
    t = e.get('tags', {}); hw = t.get('highway'); rw = t.get('railway')
    if 'building' in t or 'building:part' in t or t.get('indoor') == 'yes': continue
    if e['type'] == 'node':
        if not (hw in ('traffic_signals', 'crossing') or 'place' in t or rw in ('tram_stop', 'subway_entrance', 'station', 'halt') or t.get('amenity') == 'bicycle_rental' or t.get('historic') in ('memorial', 'monument')): continue
    elif hw in ('steps', 'corridor', 'proposed', 'construction', 'platform', 'bus_stop') or t.get('footway') in ('sidewalk', 'crossing', 'traffic_island') or t.get('service') in ('driveway', 'parking_aisle', 'drive-through', 'emergency_access') or rw in ('disused', 'abandoned', 'razed', 'proposed', 'platform_edge', 'dismantled', 'construction'): continue
    elif e['type'] == 'way' and not (hw or rw or {'waterway', 'natural', 'landuse', 'leisure', 'amenity', 'barrier'} & t.keys()): continue
    o = {'y': e['type'][0], 'i': e['id'], 't': {k: v for k, v in t.items() if k in KEEP}}
    if e['type'] == 'node': o['p'] = R(e)
    elif e['type'] == 'way':
        if 'geometry' not in e: continue
        o['p'] = [R(p) for p in e['geometry']]
        if hw or rw: o['n'] = e['nodes']
    else:
        o['r'] = rings(e)
        if not o['r']: continue
    rows.append(o)
save('osm.json.gz', rows)
BK = {'building', 'building:part', 'building:levels', 'building:min_level', 'height', 'min_height', 'roof:shape', 'roof:height', 'roof:levels', 'roof:colour', 'roof:direction', 'roof:orientation', 'building:colour', 'building:material', 'roof:material', 'colour', 'material', 'name', 'start_date', 'amenity', 'shop', 'layer', 'location'}
# 3D-GloBFP heights matched by position: total height H from ground to roof
C = .0008; key = lambda p: (int(p[0] / C), int(p[1] / C)); bd = json.load(open(src / 'glb.json')); grid = {}
def pip(p, r):
    c = False; j = len(r) - 1
    for i in range(len(r)):
        (a, b), (d, e) = r[i], r[j]
        if (b > p[1]) != (e > p[1]) and p[0] < (d - a) * (p[1] - b) / (e - b) + a: c = not c
        j = i
    return c
mid = lambda r: [(min(q[0] for q in r) + max(q[0] for q in r)) / 2, (min(q[1] for q in r) + max(q[1] for q in r)) / 2]
def size(r): return abs(sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r))))
for b in bd:
    b.append(mid(b[0])); b.append(size(b[0])); xs, ys = [q[0] for q in b[0]], [q[1] for q in b[0]]
    for i in range(int(min(xs) / C), int(max(xs) / C) + 1):
        for j in range(int(min(ys) / C), int(max(ys) / C) + 1): grid.setdefault((i, j), []).append(b)
def match(r):
    m = mid(r); a = size(r); best = None
    for b in grid.get(key(m), []):
        if pip(m, b[0]) or pip(b[2], r):
            k = min(a, b[3]) / max(a, b[3], 1e-12)
            if b[1] and (not best or k > best[0]): best = [k, b]
    return best and best[1]
rows = []; hit = 0
for e in json.load(open(src / 'bld.json'))['elements']:
    t = {k: v for k, v in e.get('tags', {}).items() if k in BK}
    if t.get('location') == 'underground': continue
    if e['type'] == 'way': r = [['outer', [R(p) for p in e['geometry']]]]
    else: r = rings(e)
    if not r: continue
    if 'building:part' not in t:
        b = match(r[0][1])
        if b:
            hit += 1
            if 'height' not in t: t['height'] = b[1]
    if e['type'] == 'way': rows.append({'i': e['id'], 't': t, 'r': r, 'n': e['nodes']})
    else: rows.append({'i': -e['id'], 't': t, 'r': r})
print('heights matched', hit)
save('buildings.json.gz', rows)
save('trees.json.gz', [R(e) + [1 if e['tags'].get('leaf_type') == 'needleleaved' else 0] for e in json.load(open(src / 'tree.json'))['elements']])

# ---------- terrain: decimetres above the sea, one height every 32 m. Terrain Tiles on AWS (zoom 14).
# The source is a surface model, so roofs and trees are taken off by an opening (minimum, then maximum, over about 130 m).
LAT0, LON0, BOX, STEP, PAD, BASE = 59.9130, 10.7400, (-3400, -3400, 3400, 3600), 32, 1500, 0
KX, KZ, Z = 111320 * math.cos(math.radians(LAT0)), 111190, 14
X = lambda lo: (lo + 180) / 360 * 2 ** Z; Y = lambda la: (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * 2 ** Z
x0, z0 = BOX[0] - PAD, BOX[1] - PAD; nx, nz = (BOX[2] - BOX[0] + 2 * PAD) // STEP + 2, (BOX[3] - BOX[1] + 2 * PAD) // STEP + 2
lon = lambda x: LON0 + x / KX; lat = lambda z: LAT0 - z / KZ
tx0, tx1, ty0, ty1 = int(X(lon(x0))), int(X(lon(x0 + nx * STEP))), int(Y(lat(z0))), int(Y(lat(z0 + nz * STEP))); im = Image.new('RGB', ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
for a in range(tx0, tx1 + 1):
    for b in range(ty0, ty1 + 1): im.paste(Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{a}/{b}.png', timeout=30).read())).convert('RGB'), ((a - tx0) * 256, (b - ty0) * 256))
A = np.asarray(im).astype(float); A = A[..., 0] * 256 + A[..., 1] + A[..., 2] / 256 - 32768
H = np.array([[A[min(A.shape[0] - 1, int((Y(lat(z0 + j * STEP)) - ty0) * 256)), min(A.shape[1] - 1, int((X(lon(x0 + i * STEP)) - tx0) * 256))] for i in range(nx)] for j in range(nz)])
def window(M, r, f): P = np.pad(M, r, mode='edge'); return f(np.stack([P[r + a:r + a + M.shape[0], r + b:r + b + M.shape[1]] for a in range(-r, r + 1) for b in range(-r, r + 1) if a * a + b * b <= r * r + 1]), axis=0)
H = window(window(H, 2, np.min), 2, np.max); H = window(H, 1, np.mean)
j, i = np.mgrid[0:nz, 0:nx]; edge = np.clip(np.minimum(np.minimum(i, j), np.minimum(nx - 1 - i, nz - 1 - j)) / 12, 0, 1)
H = np.maximum(0, H - BASE) * edge; H[H < .4] = 0
json.dump({'x': x0, 'z': z0, 'step': STEP, 'nx': nx, 'nz': nz, 'h': [round(v * 10) for v in H.ravel().tolist()]}, open(out / 'terrain.json', 'w'), separators=(',', ':'))
print('terrain', nx, nz, 'highest', H.max(), 'level cells', int((H == 0).sum()), 'of', H.size)
