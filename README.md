# Ali3N: onchain data analyst

Portfolio with recent live work, experience and method: https://ali3n110.github.io/

Each live dashboard is shown as the question it answers, with today's answer read from that dashboard's own data files when the page opens. If a file cannot be read, the text from the last build stays, with its date.

## Files

| File | Role |
|---|---|
| `assets/projects.js` | The list of dashboards: question, description, and how the answer is read from the data |
| `assets/profile.js` | Career facts, roles and links to earlier work |
| `assets/live.js` | Refreshes answers, dates and run results in the browser |
| `scripts/build.mjs` | Writes `index.html` and `sitemap.xml` from the list and the live data |
| `scripts/og.html` | Source of the social image `assets/og.png` (1200x630) |
| `assets/shots/` | Screenshots, 1280 and 640 pixels wide |

## Add a dashboard

1. Add two screenshots: `assets/shots/<repo>-1280.webp` and `assets/shots/<repo>-640.webp`.
2. Add an entry to `PROJECTS` in `assets/projects.js`.
3. Run `node scripts/build.mjs` (Node 20 or newer, no packages) and commit the result.

The build stops if a data file, a field or a screenshot is missing.

Font: Archivo, SIL Open Font License (`assets/Archivo-OFL.txt`). Code: MIT.

The dashboards are my own work and do not speak for Team1, Ava Labs, the Avalanche Foundation or the protocols covered. Not financial advice.
