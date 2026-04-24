import { useEffect, useRef } from 'react';
import { useGrabMap } from '../hooks/useGrabMap';
import useQuestStore from '../store/useQuestStore';
import { DAY_COLORS } from '../utils/constants';
import createAccommodationMarker from './AccommodationPin';
import createQuestMarker from './QuestPin';
import Mascot from './Mascot';
import { extractCoords } from '../utils/decodeRoute';
import { playUiClickSound, playUnlockSound } from '../utils/sound';

export default function MapView() {
  const containerRef = useRef(null);
  const markersRef = useRef(new Map());
  const accommodationRef = useRef(null);
  const routeIdsRef = useRef([]);
  const mascotStopNamesRef = useRef([]);

  const activeCity = useQuestStore((state) => state.activeCity);
  const pois = useQuestStore((state) => state.pois);
  const collected = useQuestStore((state) => state.collected);
  const itinerary = useQuestStore((state) => state.itinerary);
  const accommodation = useQuestStore((state) => state.accommodation);
  const setSelectedPOI = useQuestStore((state) => state.setSelectedPOI);
  const collectPOI = useQuestStore((state) => state.collectPOI);
  const triggerFlash = useQuestStore((state) => state.triggerFlash);
  const mascotTraveling = useQuestStore((state) => state.mascotTraveling);
  const setMascotTraveling = useQuestStore((state) => state.setMascotTraveling);

  const map = useGrabMap(containerRef, {
    center: [activeCity.lng, activeCity.lat],
    zoom: 12,
  });

  useEffect(() => {
    if (!map) {
      return;
    }

    map.flyTo({
      center: [activeCity.lng, activeCity.lat],
      zoom: 12.8,
      pitch: 58,
      bearing: -20,
      duration: 1800,
      essential: true,
    });
  }, [activeCity, map]);

  useEffect(() => {
    if (!map) {
      return;
    }

    const markerMap = markersRef.current;

    Array.from(markerMap.keys()).forEach((poiId) => {
      if (!pois.find((poi) => poi.id === poiId)) {
        markerMap.get(poiId)?.remove();
        markerMap.delete(poiId);
      }
    });

    pois.forEach((poi) => {
      const existing = markerMap.get(poi.id);
      const isCollected = collected.includes(poi.id);

      if (existing) {
        existing.update(isCollected);
        return;
      }

      const markerHandle = createQuestMarker({
        map,
        poi,
        collected: isCollected,
        onCollect: () => {
          playUiClickSound();
          const added = collectPOI(poi.id);
          setSelectedPOI(poi);
          if (added) {
            playUnlockSound();
            triggerFlash(poi.name);
          }
        },
      });

      markerMap.set(poi.id, markerHandle);
    });

    return () => {
      if (pois.length === 0) {
        markerMap.forEach((markerHandle) => markerHandle.remove());
        markerMap.clear();
      }
    };
  }, [collectPOI, collected, map, pois, setSelectedPOI, triggerFlash]);

  useEffect(() => {
    markersRef.current.forEach((markerHandle, id) => {
      markerHandle.update(collected.includes(id));
    });
  }, [collected]);

  useEffect(() => {
    if (!map) {
      return;
    }

    clearRouteArtifacts(map, routeIdsRef.current);
    routeIdsRef.current = [];

    itinerary.forEach((dayPlan) => {
      if (!dayPlan.route?.geometry?.geometry) {
        return;
      }

      const id = `route-day-${dayPlan.day}`;
      routeIdsRef.current.push(id);

      map.addSource(id, {
        type: 'geojson',
        data: dayPlan.route.geometry,
      });

      map.addLayer({
        id: `${id}-glow`,
        type: 'line',
        source: id,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': DAY_COLORS[(dayPlan.day - 1) % DAY_COLORS.length],
          'line-width': 12,
          'line-opacity': 0.25,
          'line-blur': 6,
        },
      });

      map.addLayer({
        id,
        type: 'line',
        source: id,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': DAY_COLORS[(dayPlan.day - 1) % DAY_COLORS.length],
          'line-width': 2.5,
          'line-opacity': 0.9,
          'line-dasharray': [3, 2],
        },
      });
    });

    return () => {
      clearRouteArtifacts(map, routeIdsRef.current);
      routeIdsRef.current = [];
    };
  }, [itinerary, map]);

  useEffect(() => {
    accommodationRef.current?.remove();
    accommodationRef.current = null;

    if (!map || !accommodation) {
      return;
    }

    accommodationRef.current = createAccommodationMarker({ map, accommodation });
  }, [accommodation, map]);

  mascotStopNamesRef.current = itinerary.flatMap((day) => day.stops.map((stop) => stop.name));
  const mascotRoute = itinerary.flatMap((day) => extractCoords(day.route));
  const mascotStops = itinerary.flatMap((day) => day.stops.map((stop) => [stop.lng, stop.lat]));

  return (
    <>
      <div ref={containerRef} className="h-full w-full" />
      <Mascot
        map={map}
        routeCoordinates={mascotRoute}
        stopCoordinates={mascotStops}
        isAnimating={mascotTraveling}
        onStopReached={(index) => {
          const name = mascotStopNamesRef.current[index];
          if (name) {
            triggerFlash(`Arrived: ${name}`);
          }
        }}
        onComplete={() => setMascotTraveling(false)}
      />
    </>
  );
}

function clearRouteArtifacts(map, routeIds) {
  routeIds.forEach((id) => {
    if (map.getLayer(`${id}-glow`)) {
      map.removeLayer(`${id}-glow`);
    }
    if (map.getLayer(id)) {
      map.removeLayer(id);
    }
    if (map.getSource(id)) {
      map.removeSource(id);
    }
  });
}
