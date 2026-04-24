# QuestMap — Codex Implementation Spec
> Gamified 3D City Discovery App for Tourists | GrabMaps Hackathon Entry

---

## 0. Project Overview

**QuestMap** is a single-page React application that lets tourists discover, collect, and plan around the most popular destinations in any city. Destinations appear as glowing quest pins on an interactive 3D map. Users tap pins to "unlock" them, the app clusters collected spots into a day-by-day itinerary, and suggests an optimal accommodation zone — all powered by GrabMaps APIs.

**Hackathon Track:** 🗺️ Discover the City + 📍 Smarter Places

---

## 1. Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | React 18 (Vite) | Fast DX, component model suits the panel/map split |
| Map | MapLibre GL JS + GrabMaps style | Required by SKILL.md §2.8 |
| 3D Buildings | MapLibre `fill-extrusion` layer | Native to MapLibre, no extra lib |
| Animations | Framer Motion | Quest unlock animations, panel transitions |
| Styling | Tailwind CSS + CSS variables | Utility-first, custom theme tokens |
| State | Zustand | Lightweight global store |
| HTTP | Native `fetch` | No extra dependency needed |
| Fonts | `Syne` (display) + `DM Sans` (body) via Google Fonts | Distinctive, non-generic |

---

## 2. Environment Variables

Create `.env` at project root:

```
VITE_GRABMAPS_API_KEY=bm_YOUR_KEY_HERE
VITE_GRABMAPS_BASE_URL=https://maps.grab.com
```

Always read via `import.meta.env.VITE_GRABMAPS_API_KEY`. Never hardcode keys.

---

## 3. Project Structure

```
questmap/
├── public/
│   └── favicon.svg
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css               ← global styles, CSS vars, font imports
│   ├── store/
│   │   └── useQuestStore.js    ← Zustand global store
│   ├── api/
│   │   ├── grabmaps.js         ← All GrabMaps API calls
│   │   └── itinerary.js        ← Itinerary clustering logic
│   ├── components/
│   │   ├── MapView.jsx         ← MapLibre instance + layers
│   │   ├── QuestPin.jsx        ← Custom animated marker
│   │   ├── SidePanel.jsx       ← Itinerary list, day grouping
│   │   ├── PlaceCard.jsx       ← POI detail card
│   │   ├── DayGroup.jsx        ← Single day's stops
│   │   ├── AccommodationPin.jsx← Hotel suggestion marker
│   │   ├── CitySearch.jsx      ← Top search bar
│   │   ├── ProgressBar.jsx     ← Quests collected tracker
│   │   └── UnlockAnimation.jsx ← Full-screen quest unlock flash
│   ├── hooks/
│   │   ├── useGrabMap.js       ← MapLibre init + style loading
│   │   └── useNearbyPOIs.js    ← Fetch + cache nearby POIs
│   └── utils/
│       ├── cluster.js          ← K-means / proximity clustering
│       ├── centroid.js         ← Geometric centroid for hotel zone
│       └── constants.js        ← City seeds, category icons, etc.
├── .env
├── vite.config.js
└── package.json
```

---

## 4. GrabMaps API Reference (from SKILL.md)

All calls require header: `Authorization: Bearer <API_KEY>`  
Base URL: `https://maps.grab.com`

### 4.1 Load Map Style

```javascript
// src/api/grabmaps.js
const API_KEY = import.meta.env.VITE_GRABMAPS_API_KEY;
const BASE    = import.meta.env.VITE_GRABMAPS_BASE_URL;

export async function fetchMapStyle() {
  const res = await fetch(`${BASE}/api/style.json`, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
  if (!res.ok) throw new Error('Style fetch failed');
  return res.json();
}
```

### 4.2 Nearby POI Search (popular destinations)

Endpoint: `GET /api/v1/maps/place/v2/nearby`  
`radius` is in **kilometres**. Use `rankBy=popularity` to surface trending spots.

```javascript
export async function fetchNearbyPOIs({ lat, lng, radius = 5, limit = 20 }) {
  const q = new URLSearchParams({
    location: `${lat},${lng}`,
    radius: String(radius),
    limit: String(limit),
    rankBy: 'popularity',   // critical for "popular destinations" feature
  });
  const res = await fetch(`${BASE}/api/v1/maps/place/v2/nearby?${q}`, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
  if (!res.ok) throw new Error('Nearby fetch failed');
  return res.json(); // { places: [...] }
}
```

### 4.3 Keyword / City Search

Endpoint: `GET /api/v1/maps/poi/v1/search`

```javascript
export async function searchCity(keyword, country = 'IDN') {
  const q = new URLSearchParams({ keyword, country, limit: '5' });
  const res = await fetch(`${BASE}/api/v1/maps/poi/v1/search?${q}`, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
  if (!res.ok) throw new Error('Search failed');
  return res.json();
}
```

### 4.4 Route / Directions Between POIs

Endpoint: `GET /api/v1/maps/eta/v1/direction`  
Coordinates are **lng,lat** (longitude first). Use `overview=full` for geometry.

```javascript
export async function fetchRoute(waypoints) {
  // waypoints: [{ lat, lng }, { lat, lng }, ...]
  const params = new URLSearchParams();
  waypoints.forEach(({ lat, lng }) => params.append('coordinates', `${lng},${lat}`));
  params.set('profile', 'driving');
  params.set('overview', 'full');

  const res = await fetch(`${BASE}/api/v1/maps/eta/v1/direction?${params}`, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
  if (!res.ok) throw new Error('Route fetch failed');
  return res.json(); // { routes: [{ geometry, legs, distance, duration }] }
}
```

---

## 5. Global Store (Zustand)

```javascript
// src/store/useQuestStore.js
import { create } from 'zustand';

const useQuestStore = create((set, get) => ({
  // City
  activeCity: null,         // { name, lat, lng, country }
  setActiveCity: (city) => set({ activeCity: city, pois: [], collected: [], itinerary: [] }),

  // POIs fetched from GrabMaps
  pois: [],                 // [{ id, name, lat, lng, category, popularityScore, ... }]
  setPois: (pois) => set({ pois }),

  // Quests collected by the user
  collected: [],            // array of poi.id
  collectPOI: (id) => {
    const { collected } = get();
    if (!collected.includes(id)) {
      set({ collected: [...collected, id] });
    }
  },
  removePOI: (id) => set((s) => ({ collected: s.collected.filter((c) => c !== id) })),

  // Computed itinerary (set after clustering)
  itinerary: [],            // [{ day: 1, stops: [poi, ...], route: {...} }]
  setItinerary: (itinerary) => set({ itinerary }),

  // Accommodation suggestion
  accommodation: null,      // { lat, lng, label }
  setAccommodation: (a) => set({ accommodation: a }),

  // UI state
  selectedPOI: null,
  setSelectedPOI: (poi) => set({ selectedPOI: poi }),
  panelOpen: true,
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
}));

export default useQuestStore;
```

---

## 6. Map Initialization Hook

```javascript
// src/hooks/useGrabMap.js
import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { fetchMapStyle } from '../api/grabmaps';

export function useGrabMap(containerRef, { center, zoom = 13 }) {
  const mapRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    fetchMapStyle().then((style) => {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style,
        center,       // [lng, lat]
        zoom,
        pitch: 45,    // 3D tilt
        bearing: -15,
        antialias: true,
      });

      map.on('load', () => {
        // Enable 3D building extrusion
        map.addLayer({
          id: 'quest-buildings-3d',
          type: 'fill-extrusion',
          source: 'composite',       // from GrabMaps style
          'source-layer': 'building',
          filter: ['==', 'extrude', 'true'],
          paint: {
            'fill-extrusion-color': '#0d0d1a',
            'fill-extrusion-height': ['get', 'height'],
            'fill-extrusion-base':   ['get', 'min_height'],
            'fill-extrusion-opacity': 0.85,
          },
        });
      });

      mapRef.current = map;
    });

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return mapRef;
}
```

> **Note:** The `source-layer` name (`building`) and `source` (`composite`) must match what's in the GrabMaps style JSON. Log `Object.keys(style.sources)` and inspect the style at runtime if layers don't appear. Adjust layer names to match GrabMaps' actual tile sources.

---

## 7. MapView Component

```jsx
// src/components/MapView.jsx
import { useRef, useEffect } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useGrabMap } from '../hooks/useGrabMap';
import useQuestStore from '../store/useQuestStore';
import { fetchRoute } from '../api/grabmaps';

export default function MapView() {
  const containerRef = useRef(null);
  const { activeCity, pois, collected, itinerary, accommodation } = useQuestStore();
  const center = activeCity ? [activeCity.lng, activeCity.lat] : [115.1889, -8.4095]; // Bali default
  const mapRef = useGrabMap(containerRef, { center, zoom: 13 });

  // Draw route lines for each day's itinerary
  useEffect(() => {
    const map = mapRef.current;
    if (!map || itinerary.length === 0) return;

    const drawRoutes = async () => {
      itinerary.forEach(async ({ day, stops, route }) => {
        const id = `route-day-${day}`;
        if (map.getSource(id)) map.removeLayer(id), map.removeSource(id);
        if (!route?.geometry) return;

        map.addSource(id, { type: 'geojson', data: route.geometry });
        map.addLayer({
          id,
          type: 'line',
          source: id,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': DAY_COLORS[day % DAY_COLORS.length],
            'line-width': 3,
            'line-dasharray': [2, 1],
          },
        });
      });
    };

    drawRoutes();
  }, [itinerary]);

  return <div ref={containerRef} className="w-full h-full" />;
}

const DAY_COLORS = ['#f97316', '#06b6d4', '#a855f7', '#22c55e', '#f43f5e'];
```

---

## 8. Quest Pin Component

Each POI gets a custom `maplibregl.Marker` built from a React root.

```jsx
// src/components/QuestPin.jsx
import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import maplibregl from 'maplibre-gl';
import useQuestStore from '../store/useQuestStore';

const HEAT_COLORS = ['#fde68a', '#fb923c', '#ef4444', '#7c3aed']; // low → viral

export default function QuestPin({ map, poi }) {
  const markerRef = useRef(null);
  const { collected, collectPOI, setSelectedPOI } = useQuestStore();
  const isCollected = collected.includes(poi.id);

  // popularity 0–1 → color index
  const heatIndex = Math.min(3, Math.floor((poi.popularityScore ?? 0.5) * 4));
  const color = HEAT_COLORS[heatIndex];
  const size  = 28 + heatIndex * 6; // bigger = more popular

  useEffect(() => {
    if (!map || markerRef.current) return;

    const el = document.createElement('div');
    const root = createRoot(el);
    root.render(
      <PinDot
        color={color}
        size={size}
        isCollected={isCollected}
        onClick={() => { collectPOI(poi.id); setSelectedPOI(poi); }}
      />
    );

    markerRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat([poi.lng, poi.lat])
      .addTo(map);

    return () => { markerRef.current?.remove(); markerRef.current = null; };
  }, [map]);

  return null;
}

function PinDot({ color, size, isCollected, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{ width: size, height: size, cursor: 'pointer' }}
      className={`relative flex items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform hover:scale-125 active:scale-95 ${isCollected ? 'opacity-50 scale-90' : ''}`}
    >
      {/* Glow pulse ring */}
      <div
        className="absolute inset-0 rounded-full animate-ping"
        style={{ backgroundColor: color, opacity: 0.35 }}
      />
      {/* Core */}
      <div
        className="relative rounded-full z-10"
        style={{ width: size - 6, height: size - 6, backgroundColor: color }}
      />
      {/* Collected checkmark */}
      {isCollected && (
        <span className="absolute text-white text-xs font-bold z-20">✓</span>
      )}
    </div>
  );
}
```

---

## 9. Itinerary Clustering Logic

```javascript
// src/utils/cluster.js
/**
 * Groups collected POIs into days based on geographic proximity.
 * Uses a greedy nearest-neighbour approach capped at MAX_PER_DAY stops/day.
 */
const MAX_PER_DAY = 4;
const KM_PER_DEG  = 111;

function distKm(a, b) {
  const dlat = (a.lat - b.lat) * KM_PER_DEG;
  const dlng = (a.lng - b.lng) * KM_PER_DEG * Math.cos((a.lat * Math.PI) / 180);
  return Math.sqrt(dlat * dlat + dlng * dlng);
}

export function clusterByProximity(pois) {
  if (!pois.length) return [];
  const remaining = [...pois];
  const days = [];

  while (remaining.length) {
    const day = [remaining.shift()]; // seed with first remaining POI
    while (day.length < MAX_PER_DAY && remaining.length) {
      const last = day[day.length - 1];
      let bestIdx = 0, bestDist = Infinity;
      remaining.forEach((p, i) => {
        const d = distKm(last, p);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      });
      day.push(remaining.splice(bestIdx, 1)[0]);
    }
    days.push(day);
  }
  return days; // [[poi, poi, ...], [poi, poi, ...], ...]
}
```

```javascript
// src/utils/centroid.js
/**
 * Returns the geographic centroid of all collected POIs.
 * Used as the "ideal accommodation zone" suggestion.
 */
export function getCentroid(pois) {
  if (!pois.length) return null;
  const lat = pois.reduce((s, p) => s + p.lat, 0) / pois.length;
  const lng = pois.reduce((s, p) => s + p.lng, 0) / pois.length;
  return { lat, lng, label: 'Best stay zone' };
}
```

```javascript
// src/api/itinerary.js
import { clusterByProximity } from '../utils/cluster';
import { getCentroid }        from '../utils/centroid';
import { fetchRoute }         from './grabmaps';

export async function buildItinerary(collectedPOIs) {
  const days = clusterByProximity(collectedPOIs);

  // Fetch route geometry for each day's stops
  const itinerary = await Promise.all(
    days.map(async (stops, i) => {
      let route = null;
      try {
        if (stops.length >= 2) {
          route = await fetchRoute(stops);
          route = route.routes?.[0] ?? null;
        }
      } catch (_) { /* route optional */ }
      return { day: i + 1, stops, route };
    })
  );

  const accommodation = getCentroid(collectedPOIs);
  return { itinerary, accommodation };
}
```

---

## 10. Side Panel Component

```jsx
// src/components/SidePanel.jsx
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useQuestStore from '../store/useQuestStore';
import { buildItinerary } from '../api/itinerary';
import DayGroup from './DayGroup';
import ProgressBar from './ProgressBar';

export default function SidePanel() {
  const {
    pois, collected, itinerary, setItinerary,
    setAccommodation, panelOpen,
  } = useQuestStore();

  const collectedPOIs = pois.filter((p) => collected.includes(p.id));

  // Rebuild itinerary whenever the collected set changes
  useEffect(() => {
    if (collectedPOIs.length === 0) return;
    buildItinerary(collectedPOIs).then(({ itinerary, accommodation }) => {
      setItinerary(itinerary);
      setAccommodation(accommodation);
    });
  }, [collected.length]);

  return (
    <AnimatePresence>
      {panelOpen && (
        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="absolute right-0 top-0 h-full w-96 bg-[var(--panel-bg)] text-[var(--text-primary)] shadow-2xl flex flex-col z-20 overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 pt-8 pb-4 border-b border-white/10">
            <h2 className="font-display text-2xl font-bold tracking-tight">Your Quest</h2>
            <ProgressBar current={collected.length} total={pois.length} />
          </div>

          {/* Day groups */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {itinerary.length === 0 ? (
              <EmptyState />
            ) : (
              itinerary.map((day) => <DayGroup key={day.day} {...day} />)
            )}
          </div>

          {/* Accommodation footer */}
          {collectedPOIs.length >= 2 && (
            <div className="px-6 py-4 border-t border-white/10 bg-[var(--accent)]/10">
              <p className="text-xs uppercase tracking-widest text-[var(--accent)] font-semibold mb-1">🏨 Ideal Stay Zone</p>
              <p className="text-sm text-[var(--text-secondary)]">
                Optimal base camp calculated from your itinerary cluster — shown as a pulsing ring on the map.
              </p>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6 opacity-50">
      <span className="text-5xl mb-4">📍</span>
      <p className="font-display text-lg">Tap a glowing pin to start your quest.</p>
    </div>
  );
}
```

---

## 11. City Search Bar

```jsx
// src/components/CitySearch.jsx
import { useState } from 'react';
import { searchCity } from '../api/grabmaps';
import useQuestStore from '../store/useQuestStore';

const PRESETS = [
  { name: 'Bali',      lat: -8.4095,  lng: 115.1889, country: 'IDN' },
  { name: 'Singapore', lat:  1.3521,  lng: 103.8198, country: 'SGP' },
  { name: 'Bangkok',   lat: 13.7563,  lng: 100.5018, country: 'THA' },
  { name: 'Tokyo',     lat: 35.6762,  lng: 139.6503, country: 'JPN' },
];

export default function CitySearch() {
  const { setActiveCity } = useQuestStore();
  const [query, setQuery]   = useState('');
  const [results, setResults] = useState([]);

  const handleSearch = async () => {
    if (!query.trim()) return;
    const data = await searchCity(query);
    setResults(data.places ?? []);
  };

  const select = (place) => {
    setActiveCity({
      name: place.name,
      lat:  place.location.lat,
      lng:  place.location.lng,
      country: place.address?.countryCode ?? 'IDN',
    });
    setResults([]);
    setQuery('');
  };

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-80">
      <div className="flex gap-2">
        <input
          className="flex-1 px-4 py-2 rounded-xl bg-[var(--panel-bg)] text-[var(--text-primary)] border border-white/10 placeholder:text-white/30 outline-none font-body text-sm focus:border-[var(--accent)]"
          placeholder="Search a city…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button
          onClick={handleSearch}
          className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white font-semibold text-sm hover:brightness-110 transition"
        >
          Go
        </button>
      </div>

      {/* Quick presets */}
      <div className="flex gap-2 mt-2 flex-wrap">
        {PRESETS.map((p) => (
          <button
            key={p.name}
            onClick={() => setActiveCity(p)}
            className="px-3 py-1 rounded-full bg-white/10 text-white/70 text-xs hover:bg-[var(--accent)]/30 transition"
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Search results dropdown */}
      {results.length > 0 && (
        <ul className="mt-2 rounded-xl bg-[var(--panel-bg)] border border-white/10 overflow-hidden shadow-xl">
          {results.map((r) => (
            <li
              key={r.id}
              onClick={() => select(r)}
              className="px-4 py-3 text-sm text-[var(--text-primary)] hover:bg-white/10 cursor-pointer"
            >
              {r.name} <span className="text-white/40">{r.address?.city}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

---

## 12. Visual Design System

### 12.1 CSS Variables (`src/index.css`)

```css
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

:root {
  --panel-bg:       #0a0a12;
  --map-bg:         #0d0d1a;
  --accent:         #f97316;    /* quest orange */
  --accent-cool:    #06b6d4;    /* day-2 cyan */
  --text-primary:   #f1f0ec;
  --text-secondary: #8b8a8e;
  --success:        #22c55e;
  --day1:           #f97316;
  --day2:           #06b6d4;
  --day3:           #a855f7;
  --day4:           #22c55e;
  --day5:           #f43f5e;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
html, body, #root { height: 100%; width: 100%; overflow: hidden; }
body { background: var(--map-bg); font-family: 'DM Sans', sans-serif; }
.font-display { font-family: 'Syne', sans-serif; }
.font-body    { font-family: 'DM Sans', sans-serif; }

/* Glowing heat pulse for POI pins */
@keyframes heat-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(249,115,22,0.6); }
  50%       { box-shadow: 0 0 0 12px rgba(249,115,22,0); }
}
.heat-pulse { animation: heat-pulse 2s ease-in-out infinite; }

/* Unlock flash animation */
@keyframes quest-unlock {
  0%   { opacity: 0; transform: scale(0.8); }
  30%  { opacity: 1; transform: scale(1.05); }
  100% { opacity: 0; transform: scale(1.1); }
}
.quest-unlock { animation: quest-unlock 1.2s ease-out forwards; }
```

### 12.2 Tailwind Config additions (`tailwind.config.js`)

```javascript
export default {
  content: ['./index.html', './src/**/*.{jsx,js}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body:    ['DM Sans', 'sans-serif'],
      },
    },
  },
};
```

---

## 13. App Root Layout

```jsx
// src/App.jsx
import MapView    from './components/MapView';
import SidePanel  from './components/SidePanel';
import CitySearch from './components/CitySearch';
import ProgressBar from './components/ProgressBar';
import { useEffect } from 'react';
import useQuestStore from './store/useQuestStore';
import { fetchNearbyPOIs } from './api/grabmaps';

export default function App() {
  const { activeCity, setPois, togglePanel, panelOpen } = useQuestStore();

  // When city changes, fetch nearby popular POIs
  useEffect(() => {
    if (!activeCity) return;
    fetchNearbyPOIs({ lat: activeCity.lat, lng: activeCity.lng, radius: 8, limit: 25 })
      .then((data) => {
        // Normalise POI shape. Adjust field names to match actual API response.
        const pois = (data.places ?? []).map((p, i) => ({
          id:              p.id ?? String(i),
          name:            p.name,
          lat:             p.location?.lat ?? p.coordinate?.latitude,
          lng:             p.location?.lng ?? p.coordinate?.longitude,
          category:        p.category ?? 'attraction',
          popularityScore: p.popularity ?? Math.random(), // fallback for demo
          address:         p.address?.formatted ?? '',
          photoUrl:        p.photos?.[0]?.url ?? null,
        }));
        setPois(pois);
      });
  }, [activeCity?.name]);

  return (
    <div className="relative w-full h-full">
      {/* Base map */}
      <MapView />

      {/* City search overlay */}
      <CitySearch />

      {/* Toggle panel button */}
      <button
        onClick={togglePanel}
        className="absolute right-4 top-4 z-30 px-3 py-2 rounded-xl bg-[var(--panel-bg)] border border-white/10 text-white text-sm font-semibold hover:bg-white/10 transition"
      >
        {panelOpen ? '✕ Close' : '📋 Itinerary'}
      </button>

      {/* Itinerary side panel */}
      <SidePanel />
    </div>
  );
}
```

---

## 14. API Response Normalisation Guide

GrabMaps API responses may vary. Use this mapping to safely extract fields:

| UI Field | Try first | Fallback |
|---|---|---|
| `poi.lat` | `place.location.lat` | `place.coordinate.latitude` |
| `poi.lng` | `place.location.lng` | `place.coordinate.longitude` |
| `poi.id` | `place.id` | `place.placeId` |
| `poi.name` | `place.name` | `place.displayName` |
| `poi.popularityScore` | `place.popularity` | `0.5` (neutral) |
| `poi.address` | `place.address.formatted` | `place.vicinity` |
| Route geometry | `routes[0].geometry` | Skip route layer |

Log the raw API response during development with `console.log(JSON.stringify(data, null, 2))` and adjust mapping accordingly.

---

## 15. Component: ProgressBar

```jsx
// src/components/ProgressBar.jsx
export default function ProgressBar({ current, total }) {
  const pct = total > 0 ? (current / total) * 100 : 0;
  return (
    <div className="mt-3">
      <div className="flex justify-between text-xs text-[var(--text-secondary)] mb-1">
        <span>{current} quests unlocked</span>
        <span>{total} available</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
```

---

## 16. Component: DayGroup

```jsx
// src/components/DayGroup.jsx
import useQuestStore from '../store/useQuestStore';

const DAY_COLORS = ['var(--day1)','var(--day2)','var(--day3)','var(--day4)','var(--day5)'];

export default function DayGroup({ day, stops, route }) {
  const color = DAY_COLORS[(day - 1) % DAY_COLORS.length];
  const totalMin = route ? Math.round(route.duration / 60) : null;
  const totalKm  = route ? (route.distance / 1000).toFixed(1) : null;

  return (
    <div className="rounded-2xl border border-white/10 overflow-hidden">
      {/* Day header */}
      <div
        className="px-4 py-2 flex items-center justify-between"
        style={{ backgroundColor: color + '22', borderBottom: `1px solid ${color}44` }}
      >
        <span className="font-display font-bold text-sm" style={{ color }}>
          Day {day}
        </span>
        {totalMin && (
          <span className="text-xs text-[var(--text-secondary)]">
            {totalMin}min · {totalKm}km
          </span>
        )}
      </div>

      {/* Stops list */}
      <ul className="divide-y divide-white/5">
        {stops.map((poi, i) => (
          <li key={poi.id} className="px-4 py-3 flex items-center gap-3">
            <span
              className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
              style={{ backgroundColor: color }}
            >
              {i + 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--text-primary)] truncate">{poi.name}</p>
              <p className="text-xs text-[var(--text-secondary)] truncate">{poi.address}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

---

## 17. `package.json` Dependencies

```json
{
  "dependencies": {
    "framer-motion": "^11.0.0",
    "maplibre-gl": "^4.0.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "zustand": "^4.5.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.0.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "vite": "^5.0.0"
  }
}
```

Install: `npm install`  
Dev: `npm run dev`  
Build: `npm run build`

---

## 18. Implementation Order (7-Hour Sprint)

| Hour | Task | Files |
|---|---|---|
| 1 | Vite + Tailwind + MapLibre setup. Load GrabMaps style. Render 3D map for Bali. | `main.jsx`, `useGrabMap.js`, `index.css` |
| 2 | Zustand store. City search bar. Preset city buttons fly the map to location. | `useQuestStore.js`, `CitySearch.jsx` |
| 3 | Fetch nearby POIs. Render `QuestPin` markers with heat glow and pulse animation. | `grabmaps.js`, `QuestPin.jsx`, `MapView.jsx` |
| 4 | Tap-to-collect mechanic. Side panel opens. Collected pins dim. Progress bar updates. | `SidePanel.jsx`, `ProgressBar.jsx` |
| 5 | Itinerary clustering. Day groups rendered. Route lines drawn on map per day. | `cluster.js`, `itinerary.js`, `DayGroup.jsx` |
| 6 | Accommodation centroid pin + pulsing ring on map. POI detail popover on click. | `centroid.js`, `AccommodationPin.jsx`, `PlaceCard.jsx` |
| 7 | Polish: unlock animation, panel slide, badge on 5th quest collected. Demo prep. | `UnlockAnimation.jsx`, final CSS |

---

## 19. Demo Script (for judges)

1. Open app → Bali is pre-loaded with 25 glowing pins.
2. Point out: **hotter glow = more popular**. Buildings extruded in 3D.
3. Tap 3 pins → side panel shows Day 1 auto-planned. Route drawn.
4. Tap 3 more → Day 2 appears. Route line changes colour.
5. Show **"Best Stay Zone"** ring pulse at the geographic centroid.
6. Switch to Singapore via search bar → map flies over, new POIs load.
7. Talk track: *"This stress-tests Places V2 nearby with popularity ranking, the Directions API for multi-waypoint route optimisation, and the Maps SDK's 3D tile rendering — all in a single real-time consumer flow."*

---

## 20. Attribution

Per GrabMaps SKILL.md constraint §6:  
Add `© Grab | © OpenStreetMap contributors` to the map. MapLibre's attribution control handles this automatically if the style embeds attribution text. Verify at runtime.

---

*Good luck at the hackathon. Build something unforgettable.* 🏆
