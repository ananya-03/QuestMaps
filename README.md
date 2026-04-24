# QuestMaps

QuestMaps is a Vite + React travel game built on GrabMaps. Instead of making trip planning feel like admin work, it turns city discovery into a playable map experience: pick a starting point, route through iconic hotspots, keep the mascot alive, and turn your choices into a usable trip plan.

## What It Does

### Star Feature: Quest Run

Quest Run is the main game loop.

- Pick one starting hotspot on the map.
- QuestMaps uses GrabMaps routing to connect that start node to the remaining pins.
- Use the keyboard to guide the mascot through the city:
  - `A / D` to choose the next route
  - `W` to travel
  - `S` to snap to a food stop
- The mascot loses life as it travels longer distances.
- To survive, you need to stop and eat. That is not just a game mechanic, it also reflects a better travel experience: the best city runs should include food, local pauses, and cultural texture, not just checklist sightseeing.
- Ignore food for too long and the mascot faints.

Quest Run reframes exploration as a small survival game: move, choose, recover, and keep going.

### Itinerary Planner

For users who want a more guided travel mode, QuestMaps also builds a routebook automatically.

- Collect hotspots manually from the map.
- QuestMaps clusters them into day plans.
- GrabMaps directions are used to draw real route overlays between stops.
- The planner can be used alongside the game layer, so discovery becomes a usable itinerary instead of a dead-end visual.

### Hotel Recommender

QuestMaps also recommends a stay zone based on the selected route.

- The app computes a central accommodation zone from the chosen quest stops.
- A hotel/stay marker is shown directly on the map.
- This helps users answer the practical question that always follows inspiration:
  - "If these are the places I want to see, where should I stay?"

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and set your GrabMaps key:

```bash
VITE_GRABMAPS_API_KEY=bm_YOUR_KEY_HERE
VITE_GRABMAPS_BASE_URL=https://maps.grab.com
```

3. Start the app:

```bash
npm run dev
```

4. Build for production:

```bash
npm run build
```

## Notes

- `GET https://maps.grab.com/api/style.json` is fetched with Bearer auth, then the parsed style object is passed to MapLibre.
- GrabMaps routing is used for route geometry between quest stops.
- Browsers require a user interaction before sound effects can play.

## Deployment

This repo is Vercel-ready as a static Vite app. Import the repo into Vercel, set the same `VITE_GRABMAPS_*` environment variables, and deploy.

## Short Script

"QuestMaps turns travel planning into a game. The star feature is Quest Run: you pick a starting point, GrabMaps links that point to the rest of the hotspots, and you guide the mascot through the city with the keyboard. But this is not just about moving fast, you have to stop and eat as well, because the full cultural experience of a city includes food, pauses, and local discovery. On top of that, QuestMaps also builds a usable itinerary and recommends where to stay based on the route you create." 
