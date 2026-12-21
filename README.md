<div align="center">

# 🌍 ORBIS (`EARTH//LIVE`)

### *An Interactive 3D Global Knowledge, Live Intelligence, History & Exploration Platform*

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20Globe-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![API Keys](https://img.shields.io/badge/API%20Keys%20Required-ZERO-0abab5?style=for-the-badge)](#zero-config-open-data-sources)
[![License: MIT](https://img.shields.io/badge/License-MIT-ff7300?style=for-the-badge)](LICENSE)

Spin the planet, click any city or country, rewind historical borders to **300 BCE**, tune into live FM radio across continents, compare economies in **World Lab**, explore **20 planetary dimensions**, and play geography games right on the 3D globe — **all running locally on your laptop with zero API keys.** ✨

</div>

---

## 📸 Inside ORBIS

<p align="center">
  <img src="docs/screenshots/hero-globe.png" alt="ORBIS Interactive 3D Globe with Live News, Weather, Radio & Voice Copilot" width="100%" />
</p>

<details>
<summary>🖼️ <b>Click to see more screenshots (20 Dimensions, Photos & Video, World Radio)</b></summary>
<br />

| 🌊 **20 Dimensions + Photos & Video** | 📻 **World Radio Across Countries** |
| :---: | :---: |
| <img src="docs/screenshots/dimensions-media.png" alt="20 Dimensions Explorer with Great Barrier Reef Photos" width="100%" /> | <img src="docs/screenshots/world-radio.png" alt="World Radio Stations Panel" width="100%" /> |

<p align="center">
  <img src="docs/screenshots/dimensions-oceans.png" alt="Ocean Explorer Dimension & Deep Trenches" width="78%" />
</p>

</details>

---

## ⚡ Quick Start — Run on Your Laptop in 2 Minutes!

All you need is **[Node.js 18+](https://nodejs.org/)** and **Git**. No database setup, no Docker, and **no paid API keys** needed! 🎉

### 1️⃣ Clone the repository
```bash
git clone https://github.com/malhar2005web/ORBIS.git
cd ORBIS
```

### 2️⃣ Install dependencies (root + server + client)
```bash
npm install
npm run install:all
```

### 3️⃣ Launch ORBIS 🚀
```bash
npm run dev
```

That's it! Open your browser and visit:
- 🌐 **3D Globe Web App:** [`http://localhost:5173`](http://localhost:5173)
- 🔌 **API Health Check:** [`http://localhost:4001/api/health`](http://localhost:4001/api/health)

> 💡 **Tip for Windows / macOS / Linux:** `npm run dev` starts both the Vite frontend (`5173`) and the Express API backend (`4001`) together in one terminal with color-coded `WEB` and `API` logs. Press `Ctrl + C` anytime to stop both.

---

## ✨ What Can You Do in ORBIS?

### 🌍 1. Interactive 3D Earth, Moon & Living Timeline
- **3D Biome Globe**: Custom Three.js globe with coastal shelves, Fresnel atmospheric glow, smooth GSAP camera fly-to (`Ctrl + K` to jump anywhere), and clickable countries & cities.
- **🌌 NASA Black Marble Night Mode**: Toggle **Night Lights** in one click to inspect Earth's city lights, urban corridors, and night-time patterns.
- **🌙 Moon Mode & Cosmic Touch**: Switch from Earth to an interactive **3D Moon** (live lunar phase based on today's date, craters & missions) plus a **Daily Horoscope & Color of the Day** badge.
- **⏳ Living Timeline**: Time-travel between **2026 → 1947 → 1850 → 1674 → 300 BCE** with era-specific historical events, landmarks, and empire context.

### 🧭 2. Twenty Planetary Dimensions (`Dimensions`)
Open **Dimensions (20)** to inspect curated + live telemetry, orbital imagery comparisons, photos, and videos across 20 explorers:
- `🌊 Oceans` · `🛰️ Earth Obs` *(with before/after satellite sliders)* · `🚀 Space` · `🌌 Night Lights` · `🛡️ Geopolitics`
- `🌐 Economy` · `👥 Human Geo` · `⚡ Energy & Res` · `🏛️ Governance` · `🌦️ Climate Intel`
- `🌋 Geology` · `🏟️ Sports` · `🏢 Startups` · `🌱 Agri & Food` · `🏗️ Mega Builds`
- `🐘 Wildlife` · `🔭 Night Sky` · `📜 Culture` · `🔌 Cyber Infra` · `🚢 Trade`

### 🧪 3. World Lab (`Comparison · Relations · Case Studies · Data Lab`)
- **Country Comparison Studio**: Compare GDP, GDP per capita, population, HDI, inflation, energy mix, and indicators side-by-side.
- **International Relations Graph**: Visualize trade, diplomatic, and regional alliances (`G20`, `BRICS`, `NATO`, `EU`, `ASEAN`, `Quad`) with 3D globe arcs.
- **Global Case Studies**: Deep-dives into iconic engineering & geographical systems (e.g., flood management, megadams, canals, urban planning).
- **World Data Lab**: Query World Bank datasets across countries & years and export findings.

### 📡 4. Live World Intelligence & Radio
- **📰 Clustered Global News + Story Arcs**: Pulls live stories via GDELT & Google News RSS, clusters multi-publisher dispatches into single Event Cards, supports **About Country** vs **Local Media**, and draws cross-border Story Arcs on the globe.
- **📻 World Radio (`HLS` + Proxy)**: Listen to live stations worldwide with built-in CORS-safe streaming proxy (`/api/radio/proxy`) and `hls.js` support.
- **🌦️ Weather, AQI, Disasters, Flights & Satellites**: Live Open-Meteo weather/AQI, USGS earthquakes, NASA EONET natural events, flight tracks, and orbital satellite passes.

### 🎯 5. `Your World` & Community Discovery
- **For You & My Day**: Personalized discovery feed based on your chosen topics (saves locally in `server/data/yourWorldUserStore.json`).
- **🔥 Culture Pulse**: Date-aware feed of trending internet culture, upcoming concerts, cinema releases, running races, and city happenings.
- **📍 Around You & Weekend Planner**: Distance-filtered nearby spots and 1–2 day getaway plans with calendar (`.ics`) export.
- **🤝 Community // Submit**: Share local runs, workshops, or treks right onto the map with device photo upload and an optional privacy-first `@instagram` public toggle.

### 🎮 6. ORBIS Arcade & Voice Copilot (`Aarav` / `Meera`)
- **Geography Games on the Globe**: Play **Name Them All** (turn guessed countries/states red on the globe with anti-cheat hover hiding!), **State Explorer**, **GLOBLE**, **Daily Geo Challenge**, and multiplayer rooms.
- **🎙️ Voice Copilot (`Aarav` / `Meera`)**: Customizable mascot avatar that reads headlines, explains historical context, narrates Dimension cards, and answers *"Tell me in detail"* using speech synthesis.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Three.js (`0.174`), GSAP (`@gsap/react`), `hls.js`, `topojson-client`, `world-atlas`, `lucide-react` |
| **Backend** | Node.js, Express 4, TypeScript (`tsx`), `node-cache`, modular REST services (`/api/*`) |
| **3D & Geospatial** | Custom GLSL atmosphere/Earth shaders, spherical raycasting, TopoJSON polygons, Natural Earth & GeoNames centroids |

---

## 🌐 Zero-Config Open Data Sources

ORBIS works right after `npm run dev` because it connects to public/open feeds and local curated JSON catalogs — **no `.env` file required**:

| Module | Data Source |
| :--- | :--- |
| **Weather & Marine** | [Open-Meteo](https://open-meteo.com/) |
| **Earthquakes & Natural Events** | [USGS Earthquake API](https://earthquake.usgs.gov/) & [NASA EONET](https://eonet.gsfc.nasa.gov/) |
| **Macroeconomics & Data Lab** | [World Bank Open Data API](https://data.worldbank.org/) |
| **Global News & Dispatches** | [GDELT Project](https://www.gdeltproject.org/) & Google News RSS |
| **Live Radio Stations** | [Radio Browser](https://www.radio-browser.info/) + Curated Streams |
| **Landmarks & Media** | Curated local catalogs (`server/data/`) + Wikimedia / Wikipedia |

*(Optional: If you want the API server on a custom port instead of `4001`, copy `server/.env.example` to `server/.env` and update `PORT`.)*

---

## 📁 Project Structure

```text
ORBIS/
├── client/                  # React + Vite + Three.js 3D globe frontend (port 5173)
│   └── src/
│       ├── components/      # HUD, LocationPanel, Dimensions, World Lab, Your World, Arcade, Copilot
│       ├── three/           # Three.js GlobeCanvas, custom GLSL shaders, geo utilities
│       └── data/            # Global cities, Admin-1 states, zodiac & static catalogs
├── server/                  # Express + TypeScript API gateway (port 4001)
│   ├── data/                # Static JSON catalogs (landmarks, arcade sets, curated catalogs)
│   └── src/
│       ├── routes/          # /api/{news,radio,weather,events,space,explore,arcade,dimensions,knowledge,yourworld,voice}
│       └── services/        # Clustering, economy, live feeds, media resolution & engines
├── docs/screenshots/        # UI previews shown in this README
├── DESIGN.md                # UI tokens & motion rules
└── package.json             # Root workspace scripts (dev, build, install:all)
```

---

## ❓ Troubleshooting

<details>
<summary><b>Port 4001 or 5173 is already in use</b></summary>

Kill any leftover Node process using the port, or change `PORT` in `server/.env`:
```bash
# Windows PowerShell
Get-NetTCPConnection -LocalPort 4001,5173 -ErrorAction SilentlyContinue | Select-Object OwningProcess
```
</details>

<details>
<summary><b><code>tsc</code> or build check</b></summary>

Run a full production build for both backend and frontend:
```bash
npm run build
```
</details>

<details>
<summary><b>Blank 3D globe on older laptops</b></summary>

Make sure **Hardware Acceleration** is enabled in Chrome/Edge (`chrome://settings/system`) so WebGL 2 renders smoothly.
</details>

---

## 🤝 Contributing

Contributions, bug fixes, new radio streams, historical timelines, and Dimension cards are welcome!

1. Fork the repo
2. Create a feature branch (`git checkout -b feat/awesome-layer`)
3. Commit your changes (`git commit -m "Add awesome layer"`)
4. Push & open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.

<div align="center">
  <sub>Built with 🌍 Three.js, React, Express & curiosity — <b>ORBIS (`EARTH//LIVE`)</b></sub>
</div>
