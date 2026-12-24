"""Lists the places that matter in an emergency: places.py in.osm.pbf out.json west south east north"""
import json
import math
import re
import sys
import unicodedata

import osmium

KINDS = {
    "hospital": "HOSPITAL",
    "clinic": "CLINIC",
    "doctors": "CLINIC",
    "pharmacy": "PHARMACY",
    "police": "POLICE",
    "fire_station": "FIRE",
    "blood_bank": "BLOOD BANK",
    "blood_donation": "BLOOD BANK",
}
# The same place is often there twice, as a point and as a building.
SAME_PLACE_M = 200


def latin(text):
    return all(unicodedata.name(c, "").startswith("LATIN") for c in text if c.isalpha())


def name_of(tags):
    for key in ("name:en", "name"):
        name = re.sub(r"\s+", " ", tags.get(key, "")).strip()
        if name and latin(name):
            return name
    return None


def phone_of(tags):
    """The first full Indian number, or nothing. A wrong number is worse than none.

    With +91, a landline written without its 0 cannot be mistaken for a mobile.
    """
    for key in ("phone", "contact:phone", "contact:mobile"):
        for part in re.split(r"[;,/]", tags.get(key, "")):
            digits = re.sub(r"[^\d+]", "", part)
            full = re.fullmatch(r"(?:\+91|0)?0?([1-9]\d{9})", digits)
            if full:
                return "+91" + full[1]
    return ""


def middle(area):
    points = [node.location for ring in area.outer_rings() for node in ring]
    lats, lons = [p.lat for p in points], [p.lon for p in points]
    return (min(lats) + max(lats)) / 2, (min(lons) + max(lons)) / 2


def metres(a, b):
    across = (a[4] - b[4]) * math.cos(math.radians(a[3]))
    return math.hypot(a[3] - b[3], across) * 111_195


source, target = sys.argv[1:3]
west, south, east, north = map(float, sys.argv[3:7])
found = []
for thing in osmium.FileProcessor(source).with_locations().with_areas():
    tags = dict(thing.tags)
    kind = KINDS.get(tags.get("amenity")) or KINDS.get(tags.get("healthcare"))
    if not kind or not (thing.is_node() or thing.is_area()):
        continue
    name = name_of(tags)
    if name is None:
        continue
    if thing.is_node():
        lat, lon, id = thing.lat, thing.lon, f"n{thing.id}"
    else:
        lat, lon = middle(thing)
        id = f"{'w' if thing.from_way() else 'r'}{thing.orig_id()}"
    if west <= lon <= east and south <= lat <= north:
        found.append([id, name, kind, round(lat, 5), round(lon, 5), phone_of(tags)])

# Those with a number first, so that the number survives.
found.sort(key=lambda p: (p[5] == "", p[0]))
kept = []
for place in found:
    same = next(
        (
            k
            for k in kept
            if k[2] == place[2]
            and k[1].lower() == place[1].lower()
            and metres(k, place) < SAME_PLACE_M
        ),
        None,
    )
    if same is None:
        kept.append(place)
kept.sort(key=lambda p: (p[2], p[1], p[0]))
with open(target, "w") as out:
    out.write("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False) for p in kept) + "\n]\n")
for kind in dict.fromkeys(KINDS.values()):
    of_kind = [p for p in kept if p[2] == kind]
    print(kind, len(of_kind), "with a number:", sum(p[5] != "" for p in of_kind))
