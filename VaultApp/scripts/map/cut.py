"""Cuts a box out of an OpenStreetMap file, keeping whole roads: cut.py in out west south east north"""
import sys

import osmium

source, target = sys.argv[1:3]
west, south, east, north = map(float, sys.argv[3:7])

inside = {
    node.id
    for node in osmium.FileProcessor(source, osmium.osm.NODE)
    if west <= node.lon <= east and south <= node.lat <= north
}
with osmium.BackReferenceWriter(target, ref_src=source, overwrite=True) as writer:
    for node in osmium.FileProcessor(source, osmium.osm.NODE):
        if node.tags and node.id in inside:
            writer.add(node)
    for way in osmium.FileProcessor(source, osmium.osm.WAY):
        if any(ref.ref in inside for ref in way.nodes):
            writer.add(way)
