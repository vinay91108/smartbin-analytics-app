# SmartBin Analytics: Predictive Waste Collection & Monitoring System

A modern, zero-configuration predictive waste collection and route optimization dashboard designed for facility supervisors and sanitation dispatchers at **BMSIT Yelahanka, Bengaluru** (`13.1332° N, 77.5683° E`).

Runs out-of-the-box with **zero environment variables** and **zero paid API keys**, and deploys cleanly to Vercel.

## Key Capabilities

1. **Embedded Campus Waste Data Engine (`src/lib/campus-data.ts`)**:
   - Preloaded institutional waste dataset across 6 BMSIT campus zones:
     - **Campus Canteen** (Food waste, rapid surge accumulation)
     - **Main Academic Block** (Mixed paper/plastics, steady weekday flow)
     - **Student Hostels - Block A & Block B** (High morning and evening volume)
     - **Central Library** (Low volume, steady paper/packaging)
     - **Administrative Block** (Low-medium volume)
     - **Sports Complex & Ground** (Weekend / event surge)
   - In-memory historical collection records with timestamps, day of week, shift, recorded weights (`kg`), fill trends, and 24h / 7-day rolling lag averages.

2. **Predictive Analytics & Priority Scoring Engine (`src/lib/predictor.ts`)**:
   - Transparent regression simulator computing predicted fill `%` and estimated weight (`kg`) from selected **Shift** (Morning / Afternoon / Evening), **Day of Week**, **Footfall Factor** slider (`50%–200%`), **Weekend Surge**, and **Campus Fest Mode** toggles.
   - Automatic 3-tier priority scoring:
     - **High Priority** (`>= 80%`) — Red (`Dispatch Required`)
     - **Medium Priority** (`50%–79%`) — Amber (`Monitor for Next Shift`)
     - **Low Priority** (`< 50%`) — Green (`Defer / Skip Collection`)

3. **Interactive Leaflet Map & TSP Route Optimization (`src/components/CampusLeafletMap.tsx`, `src/lib/route-optimizer.ts`)**:
   - SSR-safe `react-leaflet` + OpenStreetMap map (`next/dynamic` with `ssr: false`) centered on BMSIT Yelahanka.
   - Custom color-coded priority markers with popups displaying Zone Name, Predicted Fill %, Waste Type, Last Cleared Time, and one-click clearance.
   - **Generate Optimized Collection Route**: Nearest-Neighbor / Greedy TSP solver starting and ending at the **Central Campus Waste Handling Depot**, drawing a directional polyline with turn-by-turn sequence, distance (`km`), fuel saved, and CO₂ emissions cut compared against an all-bins baseline.

4. **Executive Dashboard, 24h Chart & CSV Export**:
   - Top KPI ribbon (Total Monitored Bins, Immediate Collection Needed, Average Predicted Fill %, Estimated Daily Fuel/CO₂ Savings %).
   - Responsive 24-hour zone accumulation chart (`Recharts`).
   - Prioritized dispatch table with **Export Dispatch Sheet (CSV)** and **Mark as Collected** (resets fill level to `0%` with live toast feedback and historical log entry).

## Getting Started

```bash
npm install
npm run dev
```

To verify type-safety and create a production build:

```bash
npm run lint
npm run build
```
