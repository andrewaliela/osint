# Bundled static geodata attribution

These datasets are reference copies from `gods-eye-view/src/data/local_data`, kept under their own licences. They are observations of mapped features, not generated or inferred points.

- `datacenters.geojsonl`, © OpenStreetMap contributors, ODbL 1.0. Contact tags stripped by the source project.
- `dams.geojson`, © OpenStreetMap contributors / OpenInfraMap, ODbL 1.0.
- `natural-regions.json`, `natural-marine.json`, Natural Earth 10m physical vectors, public domain; courtesy credit "Made with Natural Earth".
- `sf-neighborhoods.json`, DataSF (j2bu-swwd), PDDL 1.0.

ODbL share-alike applies to the data itself. These files are served only through the project's own feed proxy with per-feature attribution; they are not sold as a standalone dataset.

- `cables/*`, TeleGeography / Submarine Cable Map. Present in the working tree but **not copied into the production image, not served as live data and not included in the demonstration snapshot**. Current TeleGeography terms (checked 2026-12-09) license map images for citation under CC BY-SA 4.0 with credit, but the underlying geocoded data requires a paid licence and the interactive map is not embeddable. This project does not hold that licence, so `cables` and `cableLandings` report `unavailable` with a licence reason.

- `geonames-cities.json`, GeoNames `cities15000` (34,246 cities), CC BY 4.0. Attribution: "© GeoNames, geonames.org".
