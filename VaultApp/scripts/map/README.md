# The saved map

Oritra shows a map and works out routes without a network. This folder makes the data for that,
for Ahmedabad and Gandhinagar (72.35 to 72.85 east, 22.85 to 23.35 north).

| File                                          | What it is                                          | Size                    |
| --------------------------------------------- | --------------------------------------------------- | ----------------------- |
| `android/app/src/main/assets/map/map.pmtiles` | The map picture, down to single streets             | 12 MB                   |
| `android/app/src/main/assets/map/routes.tar`  | The roads for the route planner                     | 34 MB, 12 MB in the app |
| `android/app/src/main/assets/map/routes.json` | The planner's settings                              | 8 KB                    |
| `src/map/savedPlaces.json`                    | Hospitals, pharmacies, police, fire and blood banks | 0.1 MB                  |

Only the last one is in the repository. The app does not build without the others.

```sh
python3 -m venv .venv && .venv/bin/pip install osmium==4.4.0 pyvalhalla==3.9.3
# pmtiles: https://github.com/protomaps/go-pmtiles/releases (1.31.2)
WORK=/some/empty/folder PYTHON=.venv/bin/python PMTILES=/path/to/pmtiles ./make-map.sh
```

It downloads about 240 MB from Geofabrik and Protomaps, and takes about five minutes. Another
area means changing `BOX` in `make-map.sh` and `AREA` in `src/map/area.ts`.

Map data © OpenStreetMap contributors, under the Open Database License. The map tiles are from
[Protomaps](https://protomaps.com). The font is Noto Sans, under the SIL Open Font License
(`fonts/OFL.txt`).
