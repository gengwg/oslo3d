# Oslo in 3D

A 3D model of central Oslo that runs in the browser, hills included. Ride a bike, fly, take tram 12 across the city or follow a tour, in Norwegian and English. Built with [Three.js](https://threejs.org), inspired by Roy Tan's [Singapore in 3D](https://sg3d.chazrt.com). Its siblings are [Paris](https://github.com/gengwg/paris3d), [Budapest](https://github.com/gengwg/budapest3d), [Geneva](https://github.com/gengwg/geneva3d), [Warsaw](https://github.com/gengwg/warsaw3d), [Fremont](https://github.com/gengwg/fremont3d), [Baoding](https://github.com/gengwg/baoding3d) and [Wangdu](https://github.com/gengwg/wangdu3d).

## Run it

There is no build step for the site. Serve the `site` folder and open it:

```sh
python3 -m http.server -d site 8000
```

## Rebuild the map

`site/city.json` is made from the files in `data/`:

```sh
node tools/build-city.mjs
```

To refresh `data/` itself, run the three `.overpassql` queries in it against an Overpass server, save the results as `osm.json`, `bld.json` and `tree.json`, then:

1. Download the 3D-GloBFP grid tile 995 (`995_10.0_58.75_11.25_60.0_NO_SW.zip` from [3D-GloBFP](https://doi.org/10.5281/zenodo.15459025)) and unzip it.
2. Make the height list: `uv run --no-project --with pyogrio --with shapely python tools/fetch-heights.py <tile>.shp 10.675,59.880,10.815,59.945 glb.json`
3. Run `uv run --no-project --with pillow --with numpy python tools/prepare-data.py <folder with osm.json, bld.json, tree.json and glb.json>`. That step also downloads the terrain.

## What is real and what is not

Streets, tram tracks, railways, the Oslofjord and its islands, zebra crossings, mapped trees and buildings are at their mapped positions, and the trams follow real tracks and stop at real stops. Some parking-space layouts are generated inside mapped car parks, and additional trees scattered through parks, woods, allotments and cemeteries are illustrative. The hills and the shoreline come from public elevation data, smoothed. Building heights come from 3D-GloBFP estimates matched to the map, and from mapped storeys; where neither gives a height, it is a guess. Bridges are lifted wherever the map marks one, and tunnels are left out. Walls, roofs, shop signs, people, traffic and the trees inside the woods are illustrative. Most landmarks are modelled by hand, and their cards say what is estimated.

## Data

- OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)
- [3D-GloBFP](https://doi.org/10.5281/zenodo.15459025): building height estimates, Che et al., CC BY 4.0
- [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) on AWS: EU-DEM, produced using Copernicus data and information funded by the European Union

The code is under the [MIT licence](LICENSE).
