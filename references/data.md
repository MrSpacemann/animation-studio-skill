# Real places, maps and data

Real material is what separates these films from the generic version (a real coastline, a real protein, a real
receipt on a real chain). Rules:

1. **Download once, into the film folder.** The renderer is offline on purpose; a film never fetches at render time.
2. **Record each source in `NOTES.md`:** what, from where (URL), the date fetched, and its licence.
3. **Give the credit the licence requires,** on screen (a small corner line on the frame that shows the data, or the
   end card) or in the post text when the licence allows that. Never drop it.
4. **Never invent data that looks real** (depths, hazards, coordinates, prices, numbers). If a picture is
   illustrative, label it so ("diagram, not to scale").

## Common sources (licences as published by each source; re-check the page before relying on it)

| What | Source | Licence and credit |
|---|---|---|
| Coastlines, roads, buildings, points of interest, sea marks | OpenStreetMap via the Overpass API (the main server can be at capacity; public mirrors exist, e.g. `overpass.kumi.systems`, `overpass.private.coffee`), or a Geofabrik extract | ODbL: credit "© OpenStreetMap contributors" where the map is shown |
| Nautical marks and lights | OpenSeaMap (its data lives in OpenStreetMap); lighthouse characters from the national lighthouse authority's list (e.g. Trinity House in England) | ODbL for OSM data; the authority's terms for its list |
| World land, countries, rivers at small scale | Natural Earth | public domain |
| Sea depth (Europe) | EMODnet Bathymetry | open data with attribution (check the data page) |
| Molecules, proteins | RCSB Protein Data Bank | free to use (check RCSB's usage policy) |
| Photos, drawings | Wikimedia Commons | per file: read each file's licence |
| Blockchain facts (blocks, payments) | the chain's public explorer or its RPC | public chain data; say the network and the date |

## Turning data into pictures

- Project coordinates yourself (equirectangular for small areas, or a simple Mercator) into the film's units; keep
  the projection function in the film so labels and shapes agree.
- Simplify lines to the film's resolution (a coastline needs no detail smaller than 2 px at output size).
- Keep real names upright on land and italic on water if the look is a chart; follow the source's own conventions.
