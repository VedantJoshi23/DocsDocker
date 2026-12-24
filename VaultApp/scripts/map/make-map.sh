#!/bin/zsh
# Makes the saved map, the route data and the list of places. See README.md.
set -euo pipefail

BOX=(72.35 22.85 72.85 23.35) # Ahmedabad and Gandhinagar: west south east north
HERE=${0:a:h}
APP=$HERE/../..
WORK=${WORK:?Set WORK to an empty folder for the downloads}
PYTHON=${PYTHON:?Set PYTHON to a Python with osmium and pyvalhalla}
PMTILES=${PMTILES:-pmtiles}
TILES_DAY=${TILES_DAY:-$(date -v-1d +%Y%m%d)}
OSM=${OSM:-$WORK/western-zone.osm.pbf}

ASSETS=$APP/android/app/src/main/assets/map
mkdir -p $WORK/tiles $ASSETS
[[ -f $OSM ]] || curl -fL -o $OSM https://download.geofabrik.de/asia/india/western-zone-latest.osm.pbf

# Takes about three minutes, so an earlier cut is used again.
[[ -f $WORK/area.osm.pbf ]] || $PYTHON -I $HERE/cut.py $OSM $WORK/area.osm.pbf $BOX
$PYTHON -I $HERE/places.py $WORK/area.osm.pbf $APP/src/map/savedPlaces.json $BOX

rm -rf $WORK/tiles && mkdir $WORK/tiles
$PYTHON -m valhalla.valhalla_build_config --mjolnir-tile-dir $WORK/tiles --mjolnir-tile-extract $WORK/routes.tar > $WORK/config.json
$($PYTHON -m valhalla print_bin_path)/valhalla_build_tiles -c $WORK/config.json $WORK/area.osm.pbf > $WORK/build.log 2>&1
$PYTHON -m valhalla.valhalla_build_extract -c $WORK/config.json -v --overwrite >> $WORK/build.log 2>&1
$PYTHON -I $HERE/config.py $WORK/config.json $ASSETS/routes.json
cp $WORK/routes.tar $ASSETS/routes.tar

$PMTILES extract https://build.protomaps.com/$TILES_DAY.pmtiles $WORK/map.pmtiles --bbox=${(j:,:)BOX} --maxzoom=15
cp $WORK/map.pmtiles $ASSETS/map.pmtiles
ls -l $ASSETS
