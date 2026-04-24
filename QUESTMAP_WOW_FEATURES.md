# QuestMap — WOW Factor Enhancement Spec
> Addendum to `QUESTMAP_CODEX.md` — New features, visual overhaul, mascot system, AI agent, reviews, place search

---

## 0. What Changes & Why

| Problem | Fix in this spec |
|---|---|
| Map feels flat, passive | 3D animated mascot avatar traverses the route in real time |
| Itinerary feels algorithmic, cold | AI Agent panel streams its reasoning step-by-step like a thinking companion |
| No hotel context | Hotel card with live review snippets, star breakdown, price tier |
| Right sidebar is a boring list | Rich place detail panel: photos, vibe tags, crowd heatmap, insider tips |
| Only hotspot pins show up | Manual place search + curated landmark seeds per city override weak API results |
| Visual design is generic dark-UI | Full redesign: bold retro-travel-poster aesthetic, illustrated elements, noise texture, ink stamp badges |

---

## 1. Visual Design Overhaul — "Retro Adventure Atlas"

### 1.1 Aesthetic Direction

Think **vintage travel poster meets cyberpunk atlas**. Rich ochre + deep navy + neon coral. Grainy texture overlaid on everything. Ink-stamp badges for achievements. Hand-drawn-style SVG decorations. NOT a standard dark SaaS dashboard.

### 1.2 New CSS Variables (`src/index.css` — full replacement)

```css
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Anybody:wght@300;400;600&family=Space+Mono&display=swap');

:root {
  /* Core palette */
  --ink:         #0f0e17;
  --paper:       #1a1825;
  --panel:       #13111f;
  --ochre:       #e8a838;       /* primary gold/ochre */
  --coral:       #ff6b6b;       /* quest accent */
  --teal:        #2ec4b6;       /* day-2 colour */
  --lavender:    #a78bfa;       /* day-3 */
  --moss:        #4ade80;       /* day-4 */
  --parchment:   #f2e8d0;       /* light text on dark */
  --parchment-dim: #a89f8c;

  /* Grain overlay (applied via pseudo-element) */
  --grain-opacity: 0.055;

  /* Mascot travel speed */
  --mascot-speed: 3s;
}

/* Grain overlay on every panel */
.grain::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
  opacity: var(--grain-opacity);
  border-radius: inherit;
  z-index: 50;
}

/* Typography */
.font-display { font-family: 'Playfair Display', serif; }
.font-body    { font-family: 'Anybody', sans-serif; }
.font-mono    { font-family: 'Space Mono', monospace; }

/* Ink stamp badge */
.stamp {
  border: 3px solid currentColor;
  border-radius: 4px;
  transform: rotate(-2deg);
  text-transform: uppercase;
  letter-spacing: 0.15em;
  font-family: 'Space Mono', monospace;
  font-size: 0.6rem;
  padding: 2px 6px;
  opacity: 0.9;
}

/* Quest unlock burst */
@keyframes unlock-burst {
  0%   { opacity: 0; transform: scale(0.5) rotate(-10deg); }
  40%  { opacity: 1; transform: scale(1.15) rotate(3deg); }
  70%  { transform: scale(0.98) rotate(-1deg); }
  100% { opacity: 0; transform: scale(1.2) rotate(0deg); }
}
.unlock-burst { animation: unlock-burst 1.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }

/* Mascot hop */
@keyframes mascot-hop {
  0%, 100% { transform: translateY(0) scaleY(1); }
  40%       { transform: translateY(-8px) scaleY(1.08); }
  60%       { transform: translateY(-5px) scaleY(0.95); }
}
.mascot-hop { animation: mascot-hop 0.55s ease-in-out infinite; }

/* Typewriter cursor */
@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
.cursor::after { content: '▮'; animation: blink 1s step-end infinite; color: var(--ochre); }

/* Shimmer for loading skeletons */
@keyframes shimmer {
  from { background-position: -200% center; }
  to   { background-position:  200% center; }
}
.skeleton {
  background: linear-gradient(90deg, #ffffff08 25%, #ffffff14 50%, #ffffff08 75%);
  background-size: 200% 100%;
  animation: shimmer 1.6s infinite;
  border-radius: 6px;
}
```

### 1.3 Map Visual Upgrades (inside `useGrabMap.js`)

```javascript
// After map loads, add atmosphere layers
map.on('load', () => {

  // 1. Dark 3D buildings with warm rim light
  map.addLayer({
    id: 'buildings-3d',
    type: 'fill-extrusion',
    source: 'composite',
    'source-layer': 'building',
    filter: ['==', 'extrude', 'true'],
    paint: {
      'fill-extrusion-color': [
        'interpolate', ['linear'], ['get', 'height'],
        0,   '#0f0e17',
        50,  '#1a1825',
        150, '#231f38',
      ],
      'fill-extrusion-height':  ['get', 'height'],
      'fill-extrusion-base':    ['get', 'min_height'],
      'fill-extrusion-opacity': 0.92,
    },
  });

  // 2. Collected-route "trail glow" blur pass (drawn under routes)
  // Add route glow layers in MapView.jsx using two line layers:
  // one thick + blurred for glow, one thin crisp on top
});
```

### 1.4 Route Line: Double-Layer Glow Effect (`MapView.jsx`)

For each day route, add TWO layers (glow + crisp):

```javascript
// GLOW layer (thick, blurred)
map.addLayer({
  id: `${id}-glow`,
  type: 'line',
  source: id,
  layout: { 'line-join': 'round', 'line-cap': 'round' },
  paint: {
    'line-color': color,
    'line-width': 12,
    'line-opacity': 0.25,
    'line-blur': 6,
  },
});

// CRISP layer (thin, solid)
map.addLayer({
  id: `${id}-crisp`,
  type: 'line',
  source: id,
  layout: { 'line-join': 'round', 'line-cap': 'round' },
  paint: {
    'line-color': color,
    'line-width': 2.5,
    'line-opacity': 0.9,
    'line-dasharray': [3, 2],
  },
});
```

---

## 2. 3D Mascot Avatar System

### 2.1 Concept

A small illustrated character (SVG-based, no 3D engine needed) rides a glowing path between collected quest locations. When the user confirms their itinerary, the mascot animates along the route using MapLibre's `animateCamera` + a custom SVG marker that interpolates along GeoJSON LineString coordinates.

### 2.2 Mascot Component (`src/components/Mascot.jsx`)

```jsx
import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';

// SVG mascot: a tiny adventurer with a backpack
// Replace with any 80×80 SVG illustration you prefer
const MASCOT_SVG = `
<svg width="56" height="56" viewBox="0 0 56 56" xmlns="http://www.w3.org/2000/svg">
  <!-- Body -->
  <circle cx="28" cy="20" r="10" fill="#e8a838" stroke="#0f0e17" stroke-width="2"/>
  <!-- Face -->
  <circle cx="25" cy="19" r="1.5" fill="#0f0e17"/>
  <circle cx="31" cy="19" r="1.5" fill="#0f0e17"/>
  <path d="M24 23 Q28 27 32 23" stroke="#0f0e17" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <!-- Body -->
  <rect x="20" y="29" width="16" height="14" rx="4" fill="#ff6b6b" stroke="#0f0e17" stroke-width="2"/>
  <!-- Backpack -->
  <rect x="33" y="30" width="8" height="10" rx="3" fill="#2ec4b6" stroke="#0f0e17" stroke-width="1.5"/>
  <!-- Legs -->
  <rect x="22" y="42" width="5" height="8" rx="2" fill="#e8a838" stroke="#0f0e17" stroke-width="1.5"/>
  <rect x="29" y="42" width="5" height="8" rx="2" fill="#e8a838" stroke="#0f0e17" stroke-width="1.5"/>
  <!-- Shadow -->
  <ellipse cx="28" cy="54" rx="10" ry="2" fill="#000" opacity="0.2"/>
</svg>`;

export default function Mascot({ map, routeCoordinates, isAnimating }) {
  const markerRef  = useRef(null);
  const frameRef   = useRef(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!map || !routeCoordinates?.length) return;

    // Create marker element
    const el = document.createElement('div');
    el.style.cssText = 'cursor:default; z-index:999;';
    el.innerHTML = MASCOT_SVG;
    el.classList.add('mascot-hop');

    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat(routeCoordinates[0])
      .addTo(map);

    markerRef.current = marker;
    return () => marker.remove();
  }, [map, routeCoordinates]);

  // Animate along route when isAnimating becomes true
  useEffect(() => {
    if (!isAnimating || !markerRef.current || !routeCoordinates?.length) return;

    const totalPoints = routeCoordinates.length;
    let currentIdx    = 0;
    const STEP_MS     = 80; // ms per coordinate step

    const step = () => {
      if (currentIdx >= totalPoints - 1) return;
      currentIdx++;
      const coords = routeCoordinates[currentIdx];
      markerRef.current.setLngLat(coords);

      // Smoothly pan camera to follow mascot
      map.easeTo({ center: coords, duration: STEP_MS, easing: (t) => t });

      setProgress(currentIdx / totalPoints);
      frameRef.current = setTimeout(step, STEP_MS);
    };

    frameRef.current = setTimeout(step, 300);
    return () => clearTimeout(frameRef.current);
  }, [isAnimating]);

  return null; // renders via MapLibre marker
}
```

### 2.3 Route Coordinate Extraction

GrabMaps returns route geometry as an encoded polyline or GeoJSON. Decode to array of `[lng, lat]` pairs and pass to `Mascot`:

```javascript
// src/utils/decodeRoute.js

// If GrabMaps returns geometry as GeoJSON LineString:
export function extractCoords(route) {
  const geom = route?.geometry;
  if (!geom) return [];

  // GeoJSON LineString
  if (geom.type === 'LineString') return geom.coordinates; // [[lng,lat],...]

  // Encoded polyline string (fallback)
  if (typeof geom === 'string') return decodePolyline(geom);

  return [];
}

// Polyline decoder (Google/OSRM format)
function decodePolyline(encoded) {
  let index = 0, lat = 0, lng = 0;
  const coords = [];
  while (index < encoded.length) {
    let shift = 0, result = 0, b;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 32);
    lat += (result & 1) ? ~(result >> 1) : result >> 1;
    shift = result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 32);
    lng += (result & 1) ? ~(result >> 1) : result >> 1;
    coords.push([lng / 1e5, lat / 1e5]);
  }
  return coords;
}
```

### 2.4 "Travel Mode" UX Flow

Add a **"Send Mascot on Adventure!"** button in the SidePanel footer. When clicked:
1. Mascot spawns at the first stop of Day 1.
2. Camera follows mascot as it hops along the glowing route.
3. On arrival at each stop, a **toast card** pops up: `"🎉 Arrived at [Place Name]! Quest stamp earned."` with a rotating ink-stamp animation.
4. After the last stop, mascot does a celebration spin (CSS: `rotate 720deg 0.6s ease`).

```jsx
// Trigger in SidePanel.jsx
const [traveling, setTraveling] = useState(false);
const allCoords = itinerary.flatMap(day =>
  extractCoords(day.route)
);

<button
  onClick={() => setTraveling(true)}
  disabled={itinerary.length === 0}
  className="w-full py-3 rounded-2xl font-display font-bold text-lg
             bg-gradient-to-r from-[var(--ochre)] to-[var(--coral)]
             text-[var(--ink)] hover:brightness-110 transition shadow-lg
             disabled:opacity-30 disabled:cursor-not-allowed"
>
  🎒 Send Mascot on Adventure!
</button>

<Mascot map={mapRef.current} routeCoordinates={allCoords} isAnimating={traveling} />
```

---

## 3. AI Agent Itinerary Planner

### 3.1 Concept

Replace the silent cluster algorithm with a visible **AI Agent panel** that streams its reasoning. The agent reasons out loud: it considers travel times, opening hours, meal breaks, and writes a narrative for each day. Uses the Anthropic Claude API (already available in the environment).

### 3.2 New File: `src/api/agent.js`

```javascript
const AGENT_SYSTEM = `
You are QuestMap's adventure planning agent. Given a list of collected places with lat/lng, 
you plan a day-by-day itinerary optimised for:
- Geographic proximity (cluster nearby places on the same day)
- Logical flow (morning calm → afternoon busy → evening dining)  
- Realistic travel times between spots
- Including meal break suggestions

Respond in this exact JSON structure (no markdown, no preamble):
{
  "days": [
    {
      "day": 1,
      "theme": "Short evocative day theme",
      "narrative": "2-3 sentence description of the day's vibe and flow",
      "stops": [
        {
          "poiId": "string",
          "arrivalTime": "9:00 AM",
          "duration": "1.5 hours",
          "tip": "Insider tip for this stop"
        }
      ],
      "mealBreak": {
        "time": "12:30 PM",
        "suggestion": "Area or cuisine suggestion for lunch"
      }
    }
  ],
  "accommodationAdvice": "Short paragraph on ideal stay zone and hotel tier",
  "totalDays": 2
}`;

export async function runPlannerAgent(pois, city, onChunk) {
  const poiList = pois.map(p =>
    `- ${p.name} (id:${p.id}, lat:${p.lat}, lng:${p.lng}, category:${p.category})`
  ).join('\n');

  const userMsg = `Plan an itinerary for a tourist visiting ${city}. Collected places:\n${poiList}`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      stream: true,
      system: AGENT_SYSTEM,
      messages: [{ role: 'user', content: userMsg }],
    }),
  });

  const reader  = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText  = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value);
    const lines = chunk.split('\n').filter(l => l.startsWith('data: '));
    for (const line of lines) {
      try {
        const json = JSON.parse(line.slice(6));
        const delta = json.delta?.text ?? '';
        if (delta) { fullText += delta; onChunk(fullText); }
      } catch (_) {}
    }
  }

  // Parse final JSON
  try {
    const clean = fullText.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch {
    return null;
  }
}
```

### 3.3 Agent Panel Component (`src/components/AgentPanel.jsx`)

This slides up from the bottom-left. Shows streaming text with a typewriter effect, then reveals the structured itinerary cards when done.

```jsx
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { runPlannerAgent } from '../api/agent';
import useQuestStore from '../store/useQuestStore';

export default function AgentPanel() {
  const { pois, collected, activeCity, setItinerary } = useQuestStore();
  const [open,      setOpen]      = useState(false);
  const [thinking,  setThinking]  = useState(false);
  const [stream,    setStream]    = useState('');
  const [result,    setResult]    = useState(null);

  const collectedPOIs = pois.filter(p => collected.includes(p.id));

  const runAgent = async () => {
    if (collectedPOIs.length < 2) return;
    setOpen(true);
    setThinking(true);
    setStream('');
    setResult(null);

    const plan = await runPlannerAgent(
      collectedPOIs,
      activeCity?.name ?? 'the city',
      (chunk) => setStream(chunk),
    );

    setThinking(false);
    if (plan) {
      setResult(plan);
      // Convert agent plan back to store format
      const itinerary = plan.days.map(d => ({
        day: d.day,
        theme: d.theme,
        narrative: d.narrative,
        mealBreak: d.mealBreak,
        stops: d.stops.map(s => ({
          ...pois.find(p => p.id === s.poiId),
          arrivalTime: s.arrivalTime,
          duration: s.duration,
          tip: s.tip,
        })).filter(Boolean),
      }));
      setItinerary(itinerary);
    }
  };

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={runAgent}
        disabled={collectedPOIs.length < 2}
        className="absolute bottom-6 left-6 z-30 flex items-center gap-2 px-5 py-3
                   bg-[var(--panel)] border border-[var(--ochre)]/40 text-[var(--ochre)]
                   font-display font-bold rounded-2xl shadow-2xl
                   hover:border-[var(--ochre)] hover:shadow-[0_0_20px_var(--ochre)33]
                   transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed grain"
      >
        <span className="text-xl">🧠</span>
        Plan with AI Agent
      </button>

      {/* Agent drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="absolute bottom-0 left-0 right-96 h-[55%] bg-[var(--panel)] border-t border-[var(--ochre)]/20
                       z-40 flex flex-col overflow-hidden grain"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${thinking ? 'bg-[var(--ochre)] animate-pulse' : 'bg-[var(--moss)]'}`} />
                <span className="font-display font-bold text-[var(--parchment)]">
                  {thinking ? 'Agent is planning…' : 'Your Adventure Plan'}
                </span>
              </div>
              <button onClick={() => setOpen(false)} className="text-[var(--parchment-dim)] hover:text-white">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {/* Streaming raw text — visible while thinking */}
              {thinking && (
                <div className="px-6 py-4 font-mono text-xs text-[var(--teal)] leading-relaxed whitespace-pre-wrap cursor">
                  {stream || 'Analysing your quest list…'}
                </div>
              )}

              {/* Structured result cards */}
              {!thinking && result && (
                <div className="px-6 py-4 space-y-4">
                  {result.days.map((day) => (
                    <AgentDayCard key={day.day} day={day} />
                  ))}
                  {result.accommodationAdvice && (
                    <div className="p-4 rounded-2xl bg-[var(--ochre)]/10 border border-[var(--ochre)]/20">
                      <p className="text-xs text-[var(--ochre)] font-mono uppercase tracking-widest mb-1">🏨 Stay Advice</p>
                      <p className="text-sm text-[var(--parchment-dim)]">{result.accommodationAdvice}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function AgentDayCard({ day }) {
  const COLORS = ['var(--ochre)','var(--teal)','var(--lavender)','var(--moss)','var(--coral)'];
  const color  = COLORS[(day.day - 1) % COLORS.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: day.day * 0.15 }}
      className="rounded-2xl border overflow-hidden"
      style={{ borderColor: color + '33' }}
    >
      <div className="px-4 py-3" style={{ background: color + '18' }}>
        <div className="flex items-center justify-between">
          <span className="font-display font-bold text-sm" style={{ color }}>
            Day {day.day} — {day.theme}
          </span>
          {day.mealBreak && (
            <span className="text-xs text-[var(--parchment-dim)]">🍜 {day.mealBreak.time}</span>
          )}
        </div>
        <p className="text-xs text-[var(--parchment-dim)] mt-1">{day.narrative}</p>
      </div>
      <ul className="divide-y divide-white/5">
        {day.stops.map((stop, i) => (
          <li key={stop.poiId ?? i} className="px-4 py-2 flex gap-3 items-start">
            <span className="text-xs font-mono text-[var(--parchment-dim)] mt-0.5 w-14 flex-shrink-0">
              {stop.arrivalTime}
            </span>
            <div>
              <p className="text-sm text-[var(--parchment)] font-semibold">{stop.name}</p>
              <p className="text-xs text-[var(--parchment-dim)]">⏱ {stop.duration}</p>
              {stop.tip && (
                <p className="text-xs text-[var(--ochre)] mt-0.5 italic">💡 {stop.tip}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
```

---

## 4. Rich Right Sidebar — Place Detail Panel

### 4.1 Concept

When the user clicks any pin (collected or not), a full-height detail panel slides in from the right. It shows photos, vibe tags, crowd patterns, insider tips, and a review summary. Think Airbnb meet a travel magazine.

### 4.2 `src/components/PlaceDetailPanel.jsx`

```jsx
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useQuestStore from '../store/useQuestStore';
import HotelWidget from './HotelWidget';

const VIBE_TAGS = {
  attraction: ['📸 Iconic', '🌅 Scenic', '🎒 Tourist Favourite'],
  nature:     ['🌿 Outdoorsy', '🦎 Wildlife', '☀️ Best at Dawn'],
  food:       ['🍜 Local Eats', '🔥 Spicy Zone', '👨‍👩‍👧 Family Friendly'],
  culture:    ['🏛️ Heritage', '🎨 Artsy', '🕌 Spiritual'],
  nightlife:  ['🌙 Night Owl', '🎵 Live Music', '🍸 Cocktails'],
  default:    ['📍 Points of Interest'],
};

const CROWD_HOURS = {
  morning:   0.4,
  midday:    0.85,
  afternoon: 0.65,
  evening:   0.45,
};

export default function PlaceDetailPanel() {
  const { selectedPOI, setSelectedPOI, collected, collectPOI, removePOI } = useQuestStore();
  const [tab, setTab] = useState('overview'); // 'overview' | 'hotels'
  const isCollected = collected.includes(selectedPOI?.id);

  const tags = VIBE_TAGS[selectedPOI?.category] ?? VIBE_TAGS.default;

  return (
    <AnimatePresence>
      {selectedPOI && (
        <motion.div
          key={selectedPOI.id}
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '110%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="absolute right-0 top-0 h-full w-[380px] bg-[var(--panel)] z-50
                     flex flex-col overflow-hidden shadow-2xl grain"
        >
          {/* Hero image / gradient header */}
          <div className="relative h-48 flex-shrink-0 overflow-hidden">
            {selectedPOI.photoUrl ? (
              <img src={selectedPOI.photoUrl} alt={selectedPOI.name}
                   className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[var(--ochre)]/30 to-[var(--coral)]/20 flex items-center justify-center">
                <span className="text-7xl opacity-30">🗺️</span>
              </div>
            )}
            {/* Gradient scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--panel)] via-transparent to-transparent" />

            {/* Close button */}
            <button
              onClick={() => setSelectedPOI(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 text-white
                         flex items-center justify-center hover:bg-black/60 transition"
            >✕</button>

            {/* Popularity heat badge */}
            {selectedPOI.popularityScore !== undefined && (
              <div className="absolute top-3 left-3 px-2 py-1 rounded-full bg-black/50
                              text-xs font-mono text-[var(--ochre)]">
                🔥 {Math.round(selectedPOI.popularityScore * 100)}% hot
              </div>
            )}
          </div>

          {/* Place name + address */}
          <div className="px-5 pt-4 pb-2">
            <h2 className="font-display text-xl font-bold text-[var(--parchment)] leading-tight">
              {selectedPOI.name}
            </h2>
            <p className="text-xs text-[var(--parchment-dim)] mt-1">{selectedPOI.address}</p>

            {/* Vibe tags */}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {tags.map((tag) => (
                <span key={tag}
                  className="px-2.5 py-0.5 rounded-full bg-white/10 text-[var(--parchment)] text-xs">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Tab bar */}
          <div className="flex border-b border-white/10 px-5 mt-2">
            {['overview', 'hotels'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`pb-2 mr-6 text-sm font-semibold capitalize transition border-b-2
                  ${tab === t
                    ? 'text-[var(--ochre)] border-[var(--ochre)]'
                    : 'text-[var(--parchment-dim)] border-transparent hover:text-white'
                  }`}
              >
                {t === 'overview' ? '📍 Overview' : '🏨 Hotels'}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {tab === 'overview' && <OverviewTab poi={selectedPOI} />}
            {tab === 'hotels'   && <HotelWidget poi={selectedPOI} />}
          </div>

          {/* Collect / remove CTA */}
          <div className="px-5 py-4 border-t border-white/10">
            <button
              onClick={() => isCollected ? removePOI(selectedPOI.id) : collectPOI(selectedPOI.id)}
              className={`w-full py-3 rounded-2xl font-display font-bold text-base transition shadow-lg
                ${isCollected
                  ? 'bg-white/10 text-[var(--parchment-dim)] hover:bg-white/15'
                  : 'bg-gradient-to-r from-[var(--ochre)] to-[var(--coral)] text-[var(--ink)] hover:brightness-110'
                }`}
            >
              {isCollected ? '✓ Quest Collected — Remove?' : '⚔️ Add to Quest'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---- Overview Tab ---- */
function OverviewTab({ poi }) {
  return (
    <div className="space-y-5">
      {/* Crowd heatmap */}
      <CrowdHeatmap />

      {/* Fun fact / insider tip placeholder */}
      <div className="p-4 rounded-2xl bg-[var(--teal)]/10 border border-[var(--teal)]/20">
        <p className="text-xs font-mono uppercase tracking-widest text-[var(--teal)] mb-1">💡 Insider Tip</p>
        <p className="text-sm text-[var(--parchment-dim)]">
          Visit early in the morning on weekdays to avoid crowds. Golden hour here is spectacular.
        </p>
        {/* In production: fetch from Claude API with poi.name for a real tip */}
      </div>

      {/* Coordinates (handy for hackers) */}
      <div className="text-xs font-mono text-[var(--parchment-dim)]/50 text-right">
        {poi.lat?.toFixed(5)}, {poi.lng?.toFixed(5)}
      </div>
    </div>
  );
}

/* ---- Crowd Heatmap ---- */
function CrowdHeatmap() {
  const slots = [
    { label: 'Morning',   value: 0.38, icon: '🌅' },
    { label: 'Midday',    value: 0.90, icon: '☀️' },
    { label: 'Afternoon', value: 0.65, icon: '🌤️' },
    { label: 'Evening',   value: 0.42, icon: '🌙' },
  ];

  return (
    <div>
      <p className="text-xs font-mono uppercase tracking-widest text-[var(--parchment-dim)] mb-2">
        Crowd Levels
      </p>
      <div className="flex gap-2 items-end h-14">
        {slots.map(({ label, value, icon }) => (
          <div key={label} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="w-full rounded-t-md transition-all duration-700"
              style={{
                height: `${value * 100}%`,
                backgroundColor: value > 0.75
                  ? 'var(--coral)'
                  : value > 0.5
                    ? 'var(--ochre)'
                    : 'var(--teal)',
                opacity: 0.8,
              }}
            />
            <span className="text-[9px] text-[var(--parchment-dim)]">{icon}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-2 mt-1">
        {slots.map(({ label }) => (
          <span key={label} className="flex-1 text-center text-[9px] text-[var(--parchment-dim)]/60">
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
```

---

## 5. Hotel Widget with Review Stars

### 5.1 `src/components/HotelWidget.jsx`

Uses the AI Agent (Claude API) to generate 3 realistic hotel suggestions near the selected POI with review-style summaries.

```jsx
import { useEffect, useState } from 'react';

export default function HotelWidget({ poi }) {
  const [hotels,  setHotels]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!poi) return;
    setLoading(true);
    fetchHotelSuggestions(poi).then((h) => {
      setHotels(h);
      setLoading(false);
    });
  }, [poi.id]);

  if (loading) return (
    <div className="space-y-3">
      {[1,2,3].map(i => <div key={i} className="skeleton h-28 rounded-2xl" />)}
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--parchment-dim)]">
        Best stays near <span className="text-[var(--ochre)]">{poi.name}</span>
      </p>
      {hotels.map((hotel, i) => (
        <HotelCard key={i} hotel={hotel} />
      ))}
    </div>
  );
}

function HotelCard({ hotel }) {
  return (
    <div className="rounded-2xl border border-white/10 overflow-hidden hover:border-[var(--ochre)]/30 transition">
      {/* Header */}
      <div className="px-4 pt-3 pb-2 bg-white/5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display font-bold text-sm text-[var(--parchment)]">{hotel.name}</p>
            <p className="text-xs text-[var(--parchment-dim)]">{hotel.distance} from here</p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xs font-mono text-[var(--ochre)]">{hotel.priceRange}</p>
            <StarRating rating={hotel.rating} />
          </div>
        </div>
      </div>

      {/* Review snippet */}
      <div className="px-4 py-2">
        <p className="text-xs text-[var(--parchment-dim)] italic leading-relaxed">
          "{hotel.reviewSnippet}"
        </p>
        <div className="flex gap-2 mt-2">
          {hotel.tags.map((tag) => (
            <span key={tag} className="px-2 py-0.5 rounded-full bg-white/10 text-[9px] text-[var(--parchment-dim)]">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function StarRating({ rating }) {
  return (
    <div className="flex gap-0.5 mt-0.5">
      {[1,2,3,4,5].map(i => (
        <span
          key={i}
          className="text-xs"
          style={{ color: i <= Math.round(rating) ? 'var(--ochre)' : 'var(--parchment-dim)', opacity: i <= Math.round(rating) ? 1 : 0.3 }}
        >
          ★
        </span>
      ))}
      <span className="text-[10px] text-[var(--parchment-dim)] ml-1">{rating.toFixed(1)}</span>
    </div>
  );
}

// Claude-powered hotel suggestions
async function fetchHotelSuggestions(poi) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{
        role: 'user',
        content: `Suggest 3 hotels near "${poi.name}" (${poi.address}). 
Respond ONLY in raw JSON array (no markdown, no preamble):
[
  {
    "name": "Hotel Name",
    "distance": "5 min walk",
    "priceRange": "$$",
    "rating": 4.3,
    "reviewSnippet": "One sentence guest review",
    "tags": ["Pool", "Free WiFi", "Breakfast"]
  }
]
Make suggestions realistic and specific to the location.`,
      }],
    }),
  });

  const data = await res.json();
  const text = data.content?.find(c => c.type === 'text')?.text ?? '[]';
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch {
    return [];
  }
}
```

---

## 6. Manual Place Search — Add ANY Location

### 6.1 Problem

GrabMaps nearby API may miss iconic landmarks (Universal Studios Singapore, Gardens by the Bay, Singapore Zoo). Solve with two approaches:

**A. Curated City Seeds** — hardcoded landmark list per city that is merged with API results.  
**B. Manual Search** — users type any place and add it directly.

### 6.2 City Seeds (`src/utils/constants.js`)

```javascript
export const CITY_SEEDS = {
  SGP: [
    { id: 'seed-uss',  name: 'Universal Studios Singapore', lat:  1.2540, lng: 103.8238, category: 'attraction', popularityScore: 0.97, address: 'Resorts World Sentosa' },
    { id: 'seed-gbb',  name: 'Gardens by the Bay',          lat:  1.2816, lng: 103.8636, category: 'nature',     popularityScore: 0.95, address: '18 Marina Gardens Dr' },
    { id: 'seed-zoo',  name: 'Singapore Zoo',               lat:  1.4043, lng: 103.7930, category: 'nature',     popularityScore: 0.88, address: '80 Mandai Lake Rd' },
    { id: 'seed-mbs',  name: 'Marina Bay Sands',            lat:  1.2838, lng: 103.8607, category: 'attraction', popularityScore: 0.96, address: '10 Bayfront Ave' },
    { id: 'seed-sr',   name: 'Sentosa Island',              lat:  1.2494, lng: 103.8303, category: 'attraction', popularityScore: 0.90, address: 'Sentosa Island' },
    { id: 'seed-cn',   name: 'Chinatown',                   lat:  1.2838, lng: 103.8440, category: 'culture',    popularityScore: 0.82, address: 'Chinatown, Singapore' },
    { id: 'seed-lc',   name: 'Little India',                lat:  1.3066, lng: 103.8518, category: 'culture',    popularityScore: 0.78, address: 'Little India, Singapore' },
  ],
  IDN: [
    { id: 'seed-uluwatu', name: 'Uluwatu Temple',      lat: -8.8291,  lng: 115.0849, category: 'culture',    popularityScore: 0.93, address: 'Bali, Indonesia' },
    { id: 'seed-tanah',   name: 'Tanah Lot Temple',    lat: -8.6209,  lng: 115.0868, category: 'culture',    popularityScore: 0.92, address: 'Tabanan, Bali' },
    { id: 'seed-tegallalang', name: 'Tegallalang Rice Terrace', lat: -8.4316, lng: 115.2786, category: 'nature', popularityScore: 0.89, address: 'Ubud, Bali' },
    { id: 'seed-kuta',    name: 'Kuta Beach',          lat: -8.7190,  lng: 115.1686, category: 'nature',     popularityScore: 0.85, address: 'Kuta, Bali' },
    { id: 'seed-ubud',    name: 'Ubud Monkey Forest',  lat: -8.5188,  lng: 115.2585, category: 'nature',     popularityScore: 0.87, address: 'Ubud, Bali' },
  ],
  THA: [
    { id: 'seed-grandpalace', name: 'Grand Palace', lat: 13.7500, lng: 100.4913, category: 'culture',    popularityScore: 0.96, address: 'Bangkok Old City' },
    { id: 'seed-chatuchak',   name: 'Chatuchak Weekend Market', lat: 13.7999, lng: 100.5500, category: 'food', popularityScore: 0.88, address: 'Chatuchak, Bangkok' },
    { id: 'seed-lumphini',    name: 'Lumphini Park',  lat: 13.7310, lng: 100.5418, category: 'nature',    popularityScore: 0.75, address: 'Lumphini, Bangkok' },
  ],
};

// Merge seeds with API results, dedup by proximity (~100m)
export function mergeWithSeeds(apiPOIs, country) {
  const seeds = CITY_SEEDS[country] ?? [];
  const merged = [...apiPOIs];
  for (const seed of seeds) {
    const isDupe = apiPOIs.some(p =>
      Math.abs(p.lat - seed.lat) < 0.001 && Math.abs(p.lng - seed.lng) < 0.001
    );
    if (!isDupe) merged.push(seed);
  }
  return merged;
}
```

### 6.3 Manual Place Search Bar (`src/components/ManualPlaceSearch.jsx`)

A secondary search bar at the top of the SidePanel that lets users search for any place and drop a custom pin.

```jsx
import { useState } from 'react';
import { searchCity } from '../api/grabmaps';
import useQuestStore from '../store/useQuestStore';

export default function ManualPlaceSearch() {
  const { pois, setPois, collectPOI, activeCity } = useQuestStore();
  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState([]);

  const doSearch = async () => {
    if (!query.trim()) return;
    const data = await searchCity(query, activeCity?.country ?? 'SGP');
    setResults(data.places ?? []);
  };

  const addPlace = (place) => {
    const custom = {
      id:              `custom-${place.id ?? Date.now()}`,
      name:            place.name,
      lat:             place.location?.lat ?? place.coordinate?.latitude,
      lng:             place.location?.lng ?? place.coordinate?.longitude,
      category:        'custom',
      popularityScore: 0.5,
      address:         place.address?.formatted ?? '',
      isCustom:        true,
    };
    setPois([...pois, custom]);
    collectPOI(custom.id);
    setResults([]);
    setQuery('');
  };

  return (
    <div className="px-4 py-3 border-b border-white/10">
      <p className="text-[9px] font-mono uppercase tracking-widest text-[var(--parchment-dim)] mb-2">
        + Add Any Place
      </p>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && doSearch()}
          placeholder="Universal Studios…"
          className="flex-1 px-3 py-1.5 rounded-xl bg-white/10 text-sm text-[var(--parchment)]
                     placeholder:text-white/25 border border-white/10 outline-none
                     focus:border-[var(--ochre)]/50 font-body"
        />
        <button
          onClick={doSearch}
          className="px-3 py-1.5 rounded-xl bg-[var(--ochre)]/20 text-[var(--ochre)]
                     text-sm font-semibold hover:bg-[var(--ochre)]/30 transition"
        >
          Search
        </button>
      </div>

      {results.length > 0 && (
        <ul className="mt-2 rounded-xl bg-[var(--ink)] border border-white/10 overflow-hidden shadow-xl">
          {results.slice(0, 5).map((r) => (
            <li
              key={r.id}
              onClick={() => addPlace(r)}
              className="px-3 py-2 flex items-center justify-between text-sm
                         text-[var(--parchment)] hover:bg-white/10 cursor-pointer"
            >
              <span>{r.name}</span>
              <span className="text-xs text-[var(--ochre)]">+ Add</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

---

## 7. Quest Unlock Celebration (`src/components/UnlockToast.jsx`)

Full-screen burst that plays when a new place is added to quests.

```jsx
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useQuestStore from '../store/useQuestStore';

export default function UnlockToast() {
  const { pois, collected } = useQuestStore();
  const [flash, setFlash] = useState(null);
  const prevCount = useRef(0);

  useEffect(() => {
    if (collected.length > prevCount.current) {
      const newId  = collected[collected.length - 1];
      const newPOI = pois.find(p => p.id === newId);
      if (newPOI) { setFlash(newPOI); setTimeout(() => setFlash(null), 2200); }
    }
    prevCount.current = collected.length;
  }, [collected.length]);

  return (
    <AnimatePresence>
      {flash && (
        <motion.div
          initial={{ scale: 0.6, opacity: 0, y: 40 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 1.1, opacity: 0, y: -30 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          className="fixed inset-0 pointer-events-none flex items-center justify-center z-[100]"
        >
          <div className="px-8 py-6 rounded-3xl bg-[var(--ink)]/90 border-2 border-[var(--ochre)]
                          text-center shadow-[0_0_60px_var(--ochre)55] max-w-xs mx-4">
            {/* Stamp */}
            <div className="inline-block stamp text-[var(--coral)] mb-2">Quest Unlocked</div>
            <div className="text-4xl my-3">🏅</div>
            <p className="font-display font-bold text-xl text-[var(--parchment)]">{flash.name}</p>
            <p className="text-xs text-[var(--parchment-dim)] mt-1">{flash.address}</p>
            <div className="mt-3 text-xs font-mono text-[var(--ochre)]">
              +1 adventure stamp collected
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

---

## 8. Updated App Layout (`src/App.jsx` — full replacement)

```jsx
import { useEffect, useRef } from 'react';
import MapView          from './components/MapView';
import SidePanel        from './components/SidePanel';
import PlaceDetailPanel from './components/PlaceDetailPanel';
import CitySearch       from './components/CitySearch';
import AgentPanel       from './components/AgentPanel';
import UnlockToast      from './components/UnlockToast';
import useQuestStore    from './store/useQuestStore';
import { fetchNearbyPOIs } from './api/grabmaps';
import { mergeWithSeeds }  from './utils/constants';

export default function App() {
  const { activeCity, setPois } = useQuestStore();

  useEffect(() => {
    if (!activeCity) return;
    fetchNearbyPOIs({ lat: activeCity.lat, lng: activeCity.lng, radius: 8, limit: 25 })
      .then(data => {
        const raw = (data.places ?? []).map((p, i) => ({
          id:              p.id ?? String(i),
          name:            p.name,
          lat:             p.location?.lat ?? p.coordinate?.latitude,
          lng:             p.location?.lng ?? p.coordinate?.longitude,
          category:        p.category ?? 'attraction',
          popularityScore: p.popularity ?? Math.random(),
          address:         p.address?.formatted ?? '',
          photoUrl:        p.photos?.[0]?.url ?? null,
          isCustom:        false,
        }));
        // Merge with curated seeds so landmarks always appear
        const merged = mergeWithSeeds(raw, activeCity.country);
        setPois(merged);
      });
  }, [activeCity?.name]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--ink)]">
      {/* Base 3D map — full bleed */}
      <MapView />

      {/* City search — top centre */}
      <CitySearch />

      {/* Left: Agent drawer trigger (bottom-left) */}
      <AgentPanel />

      {/* Right: Itinerary side panel */}
      <SidePanel />

      {/* Right: Place detail panel (overlays SidePanel when a pin is selected) */}
      <PlaceDetailPanel />

      {/* Full-screen quest unlock celebration */}
      <UnlockToast />

      {/* Attribution — bottom left above agent button */}
      <div className="absolute bottom-20 left-6 z-20 text-[9px] font-mono text-white/30 pointer-events-none">
        © Grab | © OpenStreetMap contributors
      </div>
    </div>
  );
}
```

---

## 9. Updated Store (`src/store/useQuestStore.js` additions)

Add these fields to the existing store:

```javascript
// Add to useQuestStore:
mascotTraveling: false,
setMascotTraveling: (v) => set({ mascotTraveling: v }),

// Extended itinerary shape (from AgentPanel):
// itinerary[i].theme       — day theme string
// itinerary[i].narrative   — day narrative string
// itinerary[i].mealBreak   — { time, suggestion }
// itinerary[i].stops[j].arrivalTime — from AI agent
// itinerary[i].stops[j].tip         — insider tip from AI agent
```

---

## 10. New Components Summary

| File | What It Does |
|---|---|
| `src/components/Mascot.jsx` | SVG avatar that animates along route coordinates on the MapLibre map |
| `src/components/AgentPanel.jsx` | Streaming AI itinerary planner with typewriter reasoning + structured day cards |
| `src/components/PlaceDetailPanel.jsx` | Full-height right drawer: photos, vibe tags, crowd heatmap, insider tips |
| `src/components/HotelWidget.jsx` | Claude-generated hotel cards with star ratings, review snippets, price tier |
| `src/components/ManualPlaceSearch.jsx` | Search bar inside SidePanel to add ANY place, not just API hotspots |
| `src/components/UnlockToast.jsx` | Ink-stamp celebration burst when a quest is collected |
| `src/utils/constants.js` | Curated CITY_SEEDS + mergeWithSeeds() to always show famous landmarks |
| `src/utils/decodeRoute.js` | Route geometry decoder (GeoJSON + polyline fallback) |
| `src/api/agent.js` | Streaming Claude API call → structured JSON itinerary plan |

---

## 11. Implementation Order (layered on top of original CODEX hours)

| Session | New Work | Depends On |
|---|---|---|
| After Hour 3 | Add `CITY_SEEDS` + `mergeWithSeeds` → Singapore Zoo shows up | POI fetch done |
| After Hour 3 | `ManualPlaceSearch` in SidePanel top | Store + search API |
| After Hour 4 | `PlaceDetailPanel` with photos, vibe tags, crowd bars | `setSelectedPOI` in store |
| After Hour 5 | `HotelWidget` with Claude-generated reviews inside detail panel | Detail panel done |
| After Hour 5 | `AgentPanel` streaming planner | Itinerary store shape |
| After Hour 6 | `Mascot` SVG + animate-along-route | Route coords + `extractCoords` |
| After Hour 6 | `UnlockToast` celebration | `collectPOI` side-effects |
| Hour 7 | Polish all animations, test demo flow end-to-end | Everything |

---

## 12. Demo Wow Moments (for judges)

1. **City loads** → seeds + API results merge → Gardens by the Bay, USS, Zoo all appear as pins
2. **Tap a pin** → detail panel slides in with crowd heatmap, vibe tags, hotel tab
3. **Hotel tab** → Claude generates 3 realistic hotel suggestions with star ratings + review snippets live
4. **Collect 4 spots** → unlock toasts fire one by one, ink-stamp animation
5. **"Plan with AI Agent"** → panel opens, typewriter streams the agent's reasoning, day cards reveal
6. **"Send Mascot on Adventure!"** → mascot hops along glowing route, camera follows, arrival toasts pop
7. **Manual search** → type "Night Safari" → drops a custom pin → agent replans

---

*Attach this file alongside `QUESTMAP_CODEX.md`. Tell Codex: "Implement all features in `QUESTMAP_WOW_FEATURES.md` on top of the existing codebase."*
