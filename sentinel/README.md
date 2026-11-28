# Sentinel — Command Dashboard (v0.1)

Manufacturer-independent CCTV **infrastructure** monitoring for enterprise and government estates.
This is a **frontend prototype**: every camera, alert and metric is **simulated**. Sentinel does not
connect to cameras, does not display or record video, and does not perform facial recognition or tracking.

## Run it locally

Requirements: [Node.js](https://nodejs.org) 18 or newer (check with `node -v`).

```bash
cd sentinel
npm install        # downloads dependencies into node_modules/ (first time only)
npm run dev        # starts the dev server
```

Open http://localhost:5173. Edits to files in `src/` appear in the browser instantly.

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Produces an optimised production build in `dist/` |
| `npm run preview` | Serves the `dist/` build locally to check it |

## Live demo (GitHub Pages)

Every push to this branch or `main` runs `.github/workflows/deploy-sentinel.yml`, which builds the app
and publishes it to **https://lazynk15.github.io/RANDOM-PROJECT/**.
One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Dependencies

| Package | Why |
|---|---|
| `react`, `react-dom` | UI library: build the interface from components |
| `react-router-dom` | Maps URLs (`/fleet`, `/alerts`…) to pages; makes Back/bookmarks work |
| `lucide-react` | Open-source icon set, imported per icon (small bundle) |
| `vite`, `@vitejs/plugin-react` (dev) | Fast dev server and production bundler |

No UI framework or CSS library — styling is plain CSS with variables, so you can see exactly how it works.

## Project structure

```
sentinel/
├── index.html                  # The single HTML page React mounts into
├── vite.config.js              # Dev server / build config
└── src/
    ├── main.jsx                # Entry: wraps <App/> in Router, FleetProvider, ToastProvider
    ├── App.jsx                 # Route table: URL → page
    ├── data/mockData.js        # SIMULATED fleet generator (seeded → same data each load)
    ├── domain/rules.js         # Business rules: severity classification, health score
    ├── context/
    │   ├── fleetReducer.js     # Every state change (tick, acknowledge, resolve…) in one pure function
    │   └── FleetContext.jsx    # Shares state + actions with all components; runs the simulation timer
    ├── hooks/                  # useNow (live clock), usePersistentState (localStorage settings)
    ├── utils/                  # Formatting, CSV export, seeded random
    ├── components/
    │   ├── layout/             # AppLayout, Sidebar, Topbar, navigation.js (menu config)
    │   ├── ui/                 # Generic pieces: Panel, StatCard, Badge, Drawer, FilterBar, Toast…
    │   ├── alerts/AlertActions.jsx   # Acknowledge / Resolve / Re-open buttons (reused everywhere)
    │   └── fleet/CameraDrawer.jsx    # Camera detail panel + simulated connectivity check
    ├── pages/                  # One file per sidebar item
    └── styles/global.css       # Design tokens + all styles + responsive rules
```

### How data flows

```
mockData.js ──► fleetReducer (state) ──► FleetContext ──► useFleet() in any page
                     ▲                                         │
                     └──────── dispatch(action) ◄──────────────┘  (button clicks, simulation ticks)
```

Pages never modify data directly — they call actions like `acknowledgeAlert(id)`. When a real backend
exists, only `FleetContext.jsx` (and `mockData.js`) need to change; the pages stay the same.

## Extending

- **Add a page:** create `src/pages/MyPage.jsx`, add a `<Route>` in `App.jsx`, add one line in `components/layout/navigation.js`.
- **Change a rule:** edit `src/domain/rules.js` (e.g. what counts as critical).
- **Change colours:** edit the variables at the top of `src/styles/global.css`.
