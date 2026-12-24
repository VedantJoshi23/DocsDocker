"""Writes the route planner's settings without anything that depends on this computer."""
import json
import sys

config = json.load(open(sys.argv[1]))
config["mjolnir"] = {
    key: value
    for key, value in config["mjolnir"].items()
    if not (isinstance(value, str) and value.startswith("/"))
}
# The planner must not write positions to the phone's log.
config["logging"] = {"type": "", "color": False}
config["mjolnir"]["logging"] = {"type": "", "color": False}
config["mjolnir"]["max_cache_size"] = 64 * 1024 * 1024
json.dump(config, open(sys.argv[2], "w"), indent=1)
