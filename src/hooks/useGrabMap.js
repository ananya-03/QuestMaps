import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { fetchMapStyle } from '../api/grabmaps';

export function useGrabMap(containerRef, { center, zoom = 12 }) {
  const mapRef = useRef(null);
  const [mapInstance, setMapInstance] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!containerRef.current || mapRef.current) {
        return;
      }

      const style = await fetchMapStyle();
      if (cancelled) {
        return;
      }

      const map = new maplibregl.Map({
        container: containerRef.current,
        style,
        center,
        zoom,
        pitch: 55,
        bearing: -24,
        antialias: true,
        attributionControl: true,
      });

      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');

      mapRef.current = map;
      setMapInstance(map);
    }

    init().catch(() => {
      mapRef.current = null;
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      setMapInstance(null);
    };
  }, [containerRef, zoom]);

  return mapInstance;
}
