# Arlberg Snow Atlas

[Open the live Snow Atlas](https://arlberg-snow.gregrosnerman.chatgpt.site/)

An interactive 3D snowfall map covering Lech, Zürs and the Arlberg region. The weekend opens by default. Drag to rotate, pinch to zoom and select a location to see its elevation and hourly totals. The share button sends the public page URL without query strings.

## Run and deploy

Serve the seven site files at the repository root as static files, including the binary terrain file. No build step, secrets or API keys are needed. For local use, run `python3 -m http.server 8000` and visit http://localhost:8000.

On Cloudflare Pages, choose the main branch, no framework, a blank build command and the repository root as the output directory. A direct upload should contain index.html at the root. Keep all six data, script and style dependencies beside it.

## Data and limitations

- The app requests Open-Meteo Best Match on each visit, on return, on reconnection and hourly while visible. A complete response must include the past week, next week and Austrian weekend at all 90 points. A failed request is labeled, with a last-known snapshot for reference.
- The map uses distance-weighted interpolation. Model data may differ from observations. The separate measurement table uses GeoSphere Austria manual readings for Warth and Langen. A missing station value is left blank with a dash. The weather data are for visualization only.
- Weather data © [Open-Meteo](https://open-meteo.com/) and [GeoSphere Austria](https://data.hub.geosphere.at/dataset/klima-v2-1d), CC BY 4.0. Terrain derived from [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) via AWS Open Data.

Run `node periods.cjs` and `node refresh.cjs` for the snapshot and lifecycle checks.
