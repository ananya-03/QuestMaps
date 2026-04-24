import { useEffect, useMemo, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { playArrivalSound, playTravelStartSound, startGameMusic, stopGameMusic } from '../utils/sound';
import ananyaMascotUrl from '../../ananya_mascot.png';

export default function Mascot({ map, routeCoordinates, stopCoordinates, isAnimating, onStopReached, onComplete }) {
  const markerRef = useRef(null);
  const timerRef = useRef(null);
  const checkpointIndexes = useMemo(
    () => buildCheckpointIndexes(routeCoordinates, stopCoordinates),
    [routeCoordinates, stopCoordinates]
  );

  useEffect(() => {
    if (!map || !routeCoordinates?.length) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const el = document.createElement('div');
    el.style.cssText = 'cursor:default; z-index:999;';

    const inner = document.createElement('div');
    inner.classList.add('mascot-hop');
    inner.innerHTML = `
      <div style="position: relative; width: 102px; height: 116px; display: flex; align-items: center; justify-content: center;">
        <span style="position:absolute; left:50%; top:58px; transform:translateX(-50%); width:0; height:0; border-left:18px solid transparent; border-right:18px solid transparent; border-top:30px solid #18c37e; filter: drop-shadow(0 0 10px rgba(24,195,126,.22));"></span>
        <span style="position:absolute; left:50%; top:58px; transform:translateX(-50%); width:0; height:0; border-left:13px solid transparent; border-right:13px solid transparent; border-top:22px solid white;"></span>
        <div style="position:relative; z-index:1; width:74px; height:74px; border-radius:9999px; background:white; border:5px solid #18c37e; box-shadow:0 0 20px rgba(24,195,126,.18); overflow:hidden; display:flex; align-items:center; justify-content:center;">
          <img src="${ananyaMascotUrl}" alt="Ananya mascot" style="width:100%; height:100%; object-fit:cover;" />
        </div>
      </div>
    `;
    el.appendChild(inner);

    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat(routeCoordinates[0])
      .addTo(map);

    markerRef.current = marker;

    return () => {
      window.clearTimeout(timerRef.current);
      marker.remove();
      markerRef.current = null;
    };
  }, [map, routeCoordinates]);

  useEffect(() => {
    if (!isAnimating || !markerRef.current || !routeCoordinates?.length || !map) {
      if (!isAnimating) {
        stopGameMusic();
      }
      return;
    }

    playTravelStartSound();
    startGameMusic();
    let index = 0;
    let checkpointCursor = 0;
    const stepMs = 42;

    const step = () => {
      if (index >= routeCoordinates.length - 1) {
        stopGameMusic();
        onComplete?.();
        return;
      }

      index += 1;
      const coords = routeCoordinates[index];
      markerRef.current.setLngLat(coords);
      map.easeTo({
        center: coords,
        zoom: Math.max(map.getZoom(), 13.5),
        pitch: 62,
        bearing: map.getBearing(),
        duration: stepMs,
        easing: (t) => t,
      });

      if (checkpointIndexes[checkpointCursor] === index) {
        playArrivalSound();
        onStopReached?.(checkpointCursor);
        checkpointCursor += 1;
      }

      timerRef.current = window.setTimeout(step, stepMs);
    };

    timerRef.current = window.setTimeout(step, 220);
    return () => {
      window.clearTimeout(timerRef.current);
      stopGameMusic();
    };
  }, [checkpointIndexes, isAnimating, map, onComplete, onStopReached, routeCoordinates]);

  return null;
}

function buildCheckpointIndexes(routeCoordinates = [], stopCoordinates = []) {
  if (!routeCoordinates.length) {
    return [];
  }

  if (!stopCoordinates.length) {
    return [routeCoordinates.length - 1];
  }

  return stopCoordinates.map((stop) => {
    let bestIndex = 0;
    let bestDistance = Infinity;

    routeCoordinates.forEach((coord, index) => {
      const distance = Math.hypot(coord[0] - stop[0], coord[1] - stop[1]);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });

    return bestIndex;
  });
}
