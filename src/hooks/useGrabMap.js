import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { fetchMapStyle } from '../api/grabmaps';

export function useGrabMap(containerRef, { center, zoom = 12 }) {
  const mapRef = useRef(null);
  const [mapInstance, setMapInstance] = useState(null);
  const apiKey = import.meta.env.VITE_GRABMAPS_API_KEY;
  const baseUrl = import.meta.env.VITE_GRABMAPS_BASE_URL || 'https://maps.grab.com';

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
        transformRequest: (url) => {
          if (url.startsWith(baseUrl)) {
            return {
              url,
              headers: apiKey
                ? {
                    Authorization: `Bearer ${apiKey}`,
                  }
                : {},
            };
          }

          return { url };
        },
      });

      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');

      map.on('load', () => {
        const labelLayerId = map
          .getStyle()
          .layers?.find((layer) => layer.type === 'symbol' && layer.layout?.['text-field'])?.id;

        const styleSources = map.getStyle().sources || {};
        const sourceId =
          ['grabmaptiles', 'composite', 'grab', 'openmaptiles'].find((id) => styleSources[id]) ??
          Object.keys(styleSources)[0];

        if (!sourceId || map.getLayer('quest-buildings-3d')) {
          return;
        }

        try {
          map.addLayer(
            {
              id: 'quest-buildings-3d',
              type: 'fill-extrusion',
              source: sourceId,
              'source-layer': 'building',
              filter: ['>', ['coalesce', ['get', 'render_height'], ['get', 'height'], 0], 0],
              minzoom: 11,
              paint: {
                'fill-extrusion-color': [
                  'interpolate',
                  ['linear'],
                  ['coalesce', ['get', 'render_height'], ['get', 'height'], 12],
                  0,
                  '#2c4cff',
                  20,
                  '#ff5db1',
                  80,
                  '#ffae00',
                  160,
                  '#6aff9a',
                ],
                'fill-extrusion-height': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  11,
                  0,
                  11.6,
                  ['coalesce', ['get', 'render_height'], ['get', 'height'], 16],
                ],
                'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
                'fill-extrusion-opacity': 0.92,
                'fill-extrusion-vertical-gradient': true,
              },
            },
            labelLayerId
          );
        } catch {
          // Style layers vary by city/style theme; map should still work without extrusion.
        }
      });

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
  }, [apiKey, baseUrl, containerRef, zoom]);

  return mapInstance;
}
