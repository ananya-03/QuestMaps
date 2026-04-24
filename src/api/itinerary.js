import { fetchRoute, decodeRouteGeometry } from './grabmaps';
import { getCentroid } from '../utils/centroid';
import { clusterByProximity } from '../utils/cluster';

export async function buildItinerary(collectedPOIs) {
  const dayGroups = clusterByProximity(collectedPOIs);

  const itinerary = await Promise.all(
    dayGroups.map(async (stops, index) => {
      let route = null;

      if (stops.length >= 2) {
        try {
          const response = await fetchRoute(stops);
          const primary = response?.routes?.[0] ?? null;
          if (primary) {
            const decodedGeometry = decodeRouteGeometry(primary);
            route = {
              ...primary,
              geometry: decodedGeometry ?? buildFallbackRouteGeometry(stops),
            };
          }
        } catch {
          route = null;
        }
      }

      if (!route && stops.length >= 2) {
        route = {
          distance: 0,
          duration: 0,
          geometry: buildFallbackRouteGeometry(stops),
        };
      }

      return {
        day: index + 1,
        stops,
        route,
      };
    })
  );

  return {
    itinerary,
    accommodation: getCentroid(collectedPOIs),
  };
}

function buildFallbackRouteGeometry(stops) {
  return {
    type: 'Feature',
    properties: { synthetic: true },
    geometry: {
      type: 'LineString',
      coordinates: stops.map((stop) => [stop.lng, stop.lat]),
    },
  };
}
