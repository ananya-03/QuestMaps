# QuestMaps

QuestMaps is a Vite + React single-page app for the GrabMaps hackathon. It renders a 3D MapLibre city view, loads live GrabMaps style and nearby POIs, lets users unlock destinations as quests, and auto-builds a day-by-day itinerary with route overlays and an accommodation zone.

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

## Deployment

This repo is Vercel-ready as a static Vite app. Import the repo into Vercel, set the same `VITE_GRABMAPS_*` environment variables, and deploy.
