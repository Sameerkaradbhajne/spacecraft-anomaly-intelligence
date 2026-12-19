# Spacecraft Anomaly Intelligence (`SAT-07`)

![SAT-07 monochrome solar array banner](./public/images/interlude-solar-array.webp)

A strictly monochrome orbital telemetry monitoring and anomaly isolation dashboard built for `SAT-07`. Designed around a 12-column hairline grid, zero border radius, tabular engineering readouts, interactive Plotly.js diagnostics, a procedural Three.js 3D spacecraft model, and a single plug-and-play data adapter layer.

> **Status:** UI complete with deterministic mock telemetry (`5,000` rows, `6` subsystem channels, `5` injected anomaly windows). Replace mock files via [`src/data/adapter.js`](./src/data/adapter.js) to connect a real dataset.

---

## Architecture & Sections

| Section | Purpose |
|---|---|
| **Hero** | `100vh` editorial cover with masked **Instrument Serif** headline, faint Earth limb backdrop, live UTC/orbit metadata, magnetic CTAs, adapter-driven marquee ticker, and a lazy-loaded procedural **Three.js / R3F** spacecraft (`SatelliteCanvasV2`) with studio `<Environment>` reflections, twinkling starfield, orbit ring, blinking beacon, click-drag rotation (`3s` auto-resume), and static SVG fallback. |
| **01 / Overview** | Asymmetric KPI block: large `TOTAL ALERTS` count-up anchor with severity breakdown (`LOW / MED / HIGH / CRIT`), `LATEST ANOMALY SCORE` sparkline, shared `SATELLITE HEALTH` indicator, `CHANNELS MONITORED`, and `DATA WINDOW`. |
| **Interlude Band** | Full-width monochrome solar array statement band with subtle scroll parallax (`max 40px`, reduced-motion safe). |
| **02 / Telemetry** | Sticky filter bar (channel toggles, `6H / 24H / 3D / ALL` + custom UTC range, prev/next `JUMP TO ALERT`, `RESET`), 6-tile **Channel Health** panel with 60-pt sparklines, stacked multi-channel time-series (`type: 'scatter'` with min/max bucket downsampling, dash differentiation, clickable `A-00X` hatched anomaly bands, synced vertical spike line + live hover readout bar), **Anomaly Score** (`0.70` threshold + square breach markers + `METHOD` strip), **Anomaly Heatmap** (timestamp-joined `Map`), and **Anomaly Count per Channel**. |
| **03 / Alerts** | Sortable hairline alerts table with severity tags (`CRIT / HIGH / MED / LOW`), empty state, and `EXPORT CSV`. **Explainability** panel with auto-generated attribution sentence, contribution bars, and mini zoomed trace. **Normal vs Abnormal** comparison with `BOX / HIST` toggle, `Δσ` shift readout, time-range sync, and summary stats table (`mean, std, min, max, delta`). |
| **04 / Insights** | Four data-derived editorial blocks (`01`–`04`): top alert channel frequency, orbit phase clustering (`95`-min cycle), peak anomaly score & UTC epoch, and max `σ` deviation magnitude — each paired with a mini monochrome visualization and thumbnail. |

---

## Tech Stack

- **Core:** React 18, Vite 5, Tailwind CSS 3
- **Charts:** `plotly.js-dist-min` + `react-plotly.js` (`scatter`, `bar`, `heatmap`, `box`, `histogram`)
- **3D:** `three`, `@react-three/fiber`, `@react-three/drei` (procedural primitives only — zero external model files)
- **Motion & Scroll:** `framer-motion`, `lenis` (exposed via `LenisContext` with nav-offset smooth scrolling)
- **Icons:** `lucide-react`
- **Typography:** `Instrument Serif` (display), `JetBrains Mono` (labels, tabular data, UI), `Inter Tight` (body descriptions)

---

## Quick Start

```bash
npm install
npm run dev      # Start local dev server (http://localhost:5173)
npm run build    # Build production bundle -> dist/
npm run preview  # Serve production build locally
```

To regenerate the deterministic mock dataset under `public/data/`:

```bash
node scripts/generate-mock-data.mjs
```

---

## Project Structure

```text
├── public/
│   ├── data/                   # Mock datasets (replace with real files here)
│   │   ├── telemetry.csv       # 5,000 rows, 1-min cadence (6 channels)
│   │   ├── anomaly_scores.csv  # 5,000 rows, anomaly_score in [0, 1]
│   │   ├── alerts.json         # 5 injected anomaly windows
│   │   ├── channels.json       # Channel metadata & monochrome line styles
│   │   └── manifest.json       # Vehicle ID, orbit, link, alt_km, inc_deg
│   └── images/                 # Local monochrome .webp assets (385 KB total)
├── scripts/
│   └── generate-mock-data.mjs  # Deterministic mock telemetry generator
└── src/
    ├── config.js               # Feature flags, TEAM_NAME, ANOMALY_THRESHOLD
    ├── data/
    │   ├── adapter.js          # Single data access boundary + COLUMN_MAP
    │   └── FilterContext.jsx   # Shared channels, timeRange, preset, alertId
    ├── hooks/
    │   ├── LenisContext.jsx    # Shared Lenis smooth scroll + offset helper
    │   ├── useData.js          # Unified loading/error data loader
    │   ├── useTheme.js         # Dark / inverted light mode toggle
    │   └── useUtcClock.js      # Live UTC clock
    ├── components/             # Nav, Logo, CustomCursor, Magnetic, Figure,
    │                           # ChannelHealth, InterludeBand, IntroCurtain,
    │                           # ScrollProgress, Section, Panel, ChartFrame,
    │                           # Tag, Button, Ticker, SatelliteCanvas/V2
    ├── sections/               # Hero, Overview, Telemetry (lazy), Alerts (lazy), Insights
    ├── styles/                 # tokens.js & globals.css
    └── utils/
        └── plotlyTheme.js      # Shared monochrome Plotly layout/config helper
```

---

## Connecting Your Real Dataset

All data fetching and parsing lives exclusively in **[`src/data/adapter.js`](./src/data/adapter.js)**. Components never fetch or hardcode telemetry.

1. Place your files inside `public/data/`:
   - `telemetry.csv` — `timestamp, batt_v, temp_c, current_a, gyro_rads, solar_w, wheel_rpm`
   - `anomaly_scores.csv` — `timestamp, anomaly_score` (`0` to `1`)
   - `alerts.json` — `[{ id, type, start_time, end_time, peak_score, severity, channel_contributions }]`
   - `channels.json` — `[{ key, label, unit, line_style, normal_min, normal_max }]`
   - `manifest.json` — `{ vehicle, orbit, link, alt_km, inc_deg, epoch }`
2. If your column or JSON field names differ, map them inside `COLUMN_MAP` at the top of `src/data/adapter.js`. No component edits are needed.

---

## Configuration Flags (`src/config.js`)

| Flag / Constant | Default | Description |
|---|---|---|
| `TEAM_NAME` | `'[TEAM NAME PLACEHOLDER]'` | Footer team credit string |
| `USE_SATELLITE_V2` | `true` | `true` uses `SatelliteCanvasV2.jsx`; `false` falls back to legacy `SatelliteCanvas.jsx` |
| `IMAGES_ENABLED` | `true` | Shows/hides Hero limb, Interlude band, Insights thumbnails, and Footer horizon |
| `INTRO_ENABLED` | `true` | Session-once `1.2s` mono intro curtain (skipped under `prefers-reduced-motion`) |
| `ANOMALY_THRESHOLD` | `0.7` | Shared threshold used across Overview sparkline, Telemetry score plot/`METHOD` strip, and Insights gauge |

---

## Visual System & Performance

- **Strict monochrome palette:** `#000000`, `#0A0A0A`, `#111111`, `#1A1A1A`, `#2A2A2A`, `#6B6B6B`, `#A3A3A3`, `#D4D4D4`, `#F2F2F2`, `#FFFFFF` (with live dark ↔ light invert toggle in the top nav).
- **Geometry:** `0px` border radius, `1px` hairline borders, no shadows, blur, or colored glows.
- **Accessibility:** `prefers-reduced-motion` support across Framer Motion, Lenis, custom cursor, intro curtain, parallax, and 3D scene; keyboard-accessible alerts rows and focus rings; `aria-expanded` + `Escape` handling on mobile nav drawer.
- **Code splitting:** `Telemetry`, `Alerts`, `plotly.js-dist-min`, and `SatelliteCanvasV2` are lazy-loaded off the critical path — initial JS bundle is **349 kB (`108.6 kB` gzip)**.

---

## License

Built for hackathon demonstration. Replace mock telemetry and placeholder team credit via `src/data/adapter.js` and `src/config.js`.
