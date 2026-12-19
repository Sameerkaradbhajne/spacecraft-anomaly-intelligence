# Spacecraft Anomaly Intelligence (`SAT-07`)

Monochrome orbital telemetry monitoring and anomaly isolation UI. Built with React, Vite, Tailwind CSS, Plotly.js, Framer Motion, Three.js (`@react-three/fiber` + `@react-three/drei`), Lenis, and Lucide icons.

## Commands

```bash
npm install
npm run dev      # Local preview at http://localhost:5173
npm run build    # Production bundle -> dist/
npm run preview  # Serve dist/ locally
node scripts/generate-mock-data.mjs  # Regenerate mock files in public/data/
```

## Replacing Mock Data with Your Real Dataset

All data loading lives in a single adapter file: **`src/data/adapter.js`**. No components fetch or hardcode data directly.

1. Place your files under `public/data/`:
   - `telemetry.csv` (`timestamp, batt_v, temp_c, current_a, gyro_rads, solar_w, wheel_rpm`)
   - `anomaly_scores.csv` (`timestamp, anomaly_score`)
   - `alerts.json` (`[{ id, type, start_time, end_time, peak_score, severity, channel_contributions }]`)
   - `channels.json` (`[{ key, label, unit, line_style, normal_min, normal_max }]`)
   - `manifest.json` (`{ vehicle, orbit, link, mode, epoch, channels[], ticker[] }`)
2. If your dataset uses different column or field names, rename them in **`COLUMN_MAP`** inside `src/data/adapter.js` — no component changes required.

## Visual System

- **Strict 10-grey palette:** `#000000`, `#0A0A0A`, `#111111`, `#1A1A1A`, `#2A2A2A`, `#6B6B6B`, `#A3A3A3`, `#D4D4D4`, `#F2F2F2`, `#FFFFFF`
- **Fonts:** `Instrument Serif` (display) + `JetBrains Mono` (UI, labels, tabular numerals)
- **Geometry:** `0px` border radius, `1px` hairline rules, no shadows/blur/gradients
- **Theme:** Dark default with live monochrome invert toggle (`INV` / `DRK`) in the top nav
- **Sections:** Hero (with lazy-loaded procedural 3D satellite + SVG fallback) → `01 OVERVIEW` → `02 TELEMETRY` → `03 ALERTS` → `04 INSIGHTS` → Footer
