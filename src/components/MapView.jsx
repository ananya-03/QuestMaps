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
  const runRouteIdsRef = useRef([]);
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
  const run = useQuestStore((state) => state.run);
  const startRunAt = useQuestStore((state) => state.startRunAt);
  const setRunSelectedTargetId = useQuestStore((state) => state.setRunSelectedTargetId);
  const beginRunTravel = useQuestStore((state) => state.beginRunTravel);
  const resolveRunArrival = useQuestStore((state) => state.resolveRunArrival);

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
      const onCollect = () => {
        playUiClickSound();
        setSelectedPOI(poi);

        if (run.active) {
          if (run.status === 'pick_start') {
            startRunAt(poi.id);
            triggerFlash(`Quest run starts at ${poi.name}`);
            return;
          }

          const isTarget = run.targetOptions.some((option) => option.poi.id === poi.id);
          if (run.status === 'ready' && isTarget) {
            setRunSelectedTargetId(poi.id);
            triggerFlash(`${poi.name} selected. Press W to move.`);
            return;
          }

          if (run.status === 'traveling') {
            triggerFlash('Mascot is already on the move.');
          }
          return;
        }

        const added = collectPOI(poi.id);
        if (added) {
          playUnlockSound();
          triggerFlash(poi.name);
        }
      };

      const existing = markerMap.get(poi.id);
      const isCollected = collected.includes(poi.id);

      if (existing) {
        existing.update(isCollected, onCollect);
        return;
      }

      const markerHandle = createQuestMarker({
        map,
        poi,
        collected: isCollected,
        onCollect,
      });

      markerMap.set(poi.id, markerHandle);
    });

    return () => {
      if (pois.length === 0) {
        markerMap.forEach((markerHandle) => markerHandle.remove());
        markerMap.clear();
      }
    };
  }, [beginRunTravel, collectPOI, collected, map, pois, run.active, run.status, run.targetOptions, setRunSelectedTargetId, setSelectedPOI, startRunAt, triggerFlash]);

  useEffect(() => {
    markersRef.current.forEach((markerHandle, id) => {
      markerHandle.update(collected.includes(id));
    });
  }, [collected]);

  useEffect(() => {
    if (!map) {
      return;
    }

    clearRouteArtifacts(map, runRouteIdsRef.current);
    runRouteIdsRef.current = [];

    if (run.active) {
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
  }, [itinerary, map, run.active]);

  useEffect(() => {
    if (!map) {
      return;
    }

    clearRouteArtifacts(map, runRouteIdsRef.current);
    runRouteIdsRef.current = [];

    if (!run.active) {
      return;
    }

    run.targetOptions.forEach((option) => {
      if (!option.route?.geometry?.geometry) {
        return;
      }

      const id = `run-route-${option.poi.id}`;
      const selected = option.poi.id === run.selectedTargetId;
      runRouteIdsRef.current.push(id);

      map.addSource(id, {
        type: 'geojson',
        data: option.route.geometry,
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
          'line-color': option.poi.category === 'food' ? '#18c37e' : selected ? '#ffd166' : '#53d7ff',
          'line-width': selected ? 4 : 2,
          'line-opacity': selected ? 0.95 : 0.28,
          'line-dasharray': selected ? [1, 0] : [2, 2],
        },
      });
    });

    return () => {
      clearRouteArtifacts(map, runRouteIdsRef.current);
      runRouteIdsRef.current = [];
    };
  }, [map, run.active, run.selectedTargetId, run.targetOptions]);

  useEffect(() => {
    accommodationRef.current?.remove();
    accommodationRef.current = null;

    if (!map || !accommodation) {
      return;
    }

    accommodationRef.current = createAccommodationMarker({ map, accommodation });
  }, [accommodation, map]);

  if (run.active) {
    const idlePoi = pois.find((poi) => poi.id === run.currentPoiId);
    const travelRoute = run.currentLeg ? extractCoords(run.currentLeg.route) : [];
    mascotStopNamesRef.current = run.currentLeg ? [run.currentLeg.poi.name] : [];

    return (
      <>
        <div ref={containerRef} className="h-full w-full" />
        <Mascot
          map={map}
          routeCoordinates={travelRoute.length ? travelRoute : idlePoi ? [[idlePoi.lng, idlePoi.lat]] : []}
          stopCoordinates={run.currentLeg ? [[run.currentLeg.poi.lng, run.currentLeg.poi.lat]] : []}
          isAnimating={run.status === 'traveling'}
          onStopReached={() => {
            if (run.currentLeg?.poi?.name) {
              triggerFlash(`Arrived: ${run.currentLeg.poi.name}`);
            }
          }}
          onComplete={resolveRunArrival}
        />
      </>
    );
  }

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
