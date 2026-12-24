# Phone checks

A small throwaway Android app for step 1 of
[ADR-0002](../knowledge/decisions/ADR-0002-first-real-version.md). It answers four
questions before the real app is built. It is not part of Vault, and has no internet
permission.

| Check | How to try it |
| --- | --- |
| Can a file be shared in? | In another app, share a PDF or picture and choose Vault Checks |
| Can its details be read on the phone? | The answer shows the kind, number and expiry date |
| Can a route be found offline? | Turn on flight mode, then press FIND A ROUTE |
| Can the app prepare an SMS? | Type one or two relatives' numbers and press WRITE TEST MESSAGE, then send it from the messaging app. Emergency numbers are refused |

The results are in the [evidence log](../knowledge/discovery/evidence/README.md),
`EVD-042` and `EVD-043`.

## Build

The route data is not in the repository. Make it first:

1. Download `western-zone-latest.osm.pbf` from
   [Geofabrik](https://download.geofabrik.de/asia/india/western-zone.html) and cut out the
   area around Ahmedabad and Gandhinagar (72.35 to 72.85 east, 22.85 to 23.35 north).
2. With the `pyvalhalla` 3.9.3 Python package, run `valhalla_build_tiles` and
   `valhalla_build_extract`.
3. Save the result as `app/src/main/assets/routes.tar`.

Then run `./gradlew :app:testDebugUnitTest :app:assembleDebug`.

The documents in `samples/` are made up. `make_samples.py` makes them; the locked PDF's
password is `sample123`. Never put a real document here: this repository is public.

Map data © OpenStreetMap contributors, under the Open Database License.
