# 3D-GloBFP building heights (Che et al., CC BY 4.0) -> glb.json: [ring, height]
# Run: uv run --no-project --with pyogrio --with shapely python tools/fetch-heights.py <tile .shp> <west,south,east,north> <glb.json>
import json, sys
import pyogrio, shapely, shapely.wkb
shp, bb, out = sys.argv[1], [float(x) for x in sys.argv[2].split(',')], sys.argv[3]
meta, fids, geoms, fields = pyogrio.raw.read(shp, bbox=tuple(bb))
h = fields[list(meta['fields']).index('Height')]
rows = []
for g, v in zip(geoms, h):
    if not (v > 0): continue
    p = shapely.wkb.loads(g)
    rings = [p.exterior] if p.geom_type == 'Polygon' else [q.exterior for q in p.geoms]
    for r in rings:
        rows.append(([[round(x, 6), round(y, 6)] for x, y in r.coords[:-1]] + [[round(r.coords[0][0], 6), round(r.coords[0][1], 6)]], round(float(v), 1)))
json.dump(rows, open(out, 'w'))
print(len(rows), 'buildings')
