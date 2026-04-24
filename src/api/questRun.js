import { decodeRouteGeometry, fetchRoute } from './grabmaps';

export async function buildQuestRunOptions({ currentPoi, pois, visitedIds }) {
  const remaining = pois.filter((poi) => poi.id !== currentPoi.id && !visitedIds.includes(poi.id));

  const built = await Promise.allSettled(
    remaining.map(async (poi) => {
      try {
        const response = await fetchRoute([currentPoi, poi]);
        const primary = response?.routes?.[0] ?? null;
        const geometry = primary ? decodeRouteGeometry(primary) ?? buildFallbackRouteGeometry(currentPoi, poi) : buildFallbackRouteGeometry(currentPoi, poi);
        const distance = primary?.distance ?? distanceBetween(currentPoi, poi) * 1000;
        const duration = primary?.duration ?? Math.max(240, Math.round(distance / 8));

        return {
          poi,
          route: {
            ...(primary ?? {}),
            distance,
            duration,
            geometry,
          },
          lifeCost: lifeCostFromDistance(distance),
        };
      } catch {
        const distance = distanceBetween(currentPoi, poi) * 1000;
        return {
          poi,
          route: {
            distance,
            duration: Math.max(240, Math.round(distance / 8)),
            geometry: buildFallbackRouteGeometry(currentPoi, poi),
          },
          lifeCost: lifeCostFromDistance(distance),
        };
      }
    })
  );

  return built
    .filter((result) => result.status === 'fulfilled')
    .map((result) => result.value)
    .sort((a, b) => {
      if (a.poi.category === 'food' && b.poi.category !== 'food') {
        return 1;
      }
      if (a.poi.category !== 'food' && b.poi.category === 'food') {
        return -1;
      }
      return (a.route.distance ?? Infinity) - (b.route.distance ?? Infinity);
    });
}

function buildFallbackRouteGeometry(from, to) {
  return {
    type: 'Feature',
    properties: { synthetic: true },
    geometry: {
      type: 'LineString',
      coordinates: [
        [from.lng, from.lat],
        [to.lng, to.lat],
      ],
    },
  };
}

function distanceBetween(from, to) {
  const toRad = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return earthRadiusKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function lifeCostFromDistance(distanceMeters = 0) {
  const km = distanceMeters / 1000;
  return Math.max(8, Math.min(38, Math.round(km * 4.75)));
}
