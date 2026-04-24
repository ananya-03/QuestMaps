const API_KEY = import.meta.env.VITE_GRABMAPS_API_KEY;
const BASE_URL = import.meta.env.VITE_GRABMAPS_BASE_URL || 'https://maps.grab.com';

const FALLBACK_CATEGORIES = ['waterfall', 'beach', 'hike', 'temple', 'monument', 'amusement', 'nature', 'attraction'];
const TOURIST_PRIORITY = new Set(['attraction', 'nature', 'beach', 'waterfall', 'hike', 'monument', 'temple', 'amusement', 'culture']);

function getHeaders() {
  if (!API_KEY) {
    throw new Error('Missing VITE_GRABMAPS_API_KEY');
  }

  return {
    Authorization: `Bearer ${API_KEY}`,
  };
}

async function fetchJSON(path) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: getHeaders(),
  });

  if (!response.ok) {
    throw new Error(`GrabMaps request failed: ${response.status}`);
  }

  return response.json();
}

export async function fetchMapStyle() {
  return fetchJSON('/api/style.json');
}

export async function searchCity(keyword, country = 'IDN') {
  const query = new URLSearchParams({
    keyword,
    country,
    limit: '6',
  });

  return fetchJSON(`/api/v1/maps/poi/v1/search?${query}`);
}

export async function fetchNearbyPOIs({ lat, lng, radius = 5, limit = 24 }) {
  const query = new URLSearchParams({
    location: `${lat},${lng}`,
    radius: String(radius),
    limit: String(limit),
    rankBy: 'popularity',
  });

  return fetchJSON(`/api/v1/maps/place/v2/nearby?${query}`);
}

export async function fetchRoute(waypoints) {
  const query = new URLSearchParams();
  waypoints.forEach(({ lat, lng }) => {
    query.append('coordinates', `${lng},${lat}`);
  });
  query.set('profile', 'driving');
  query.set('overview', 'full');

  return fetchJSON(`/api/v1/maps/eta/v1/direction?${query}`);
}

export function normalizePlaces(data, activeCity) {
  const places = data?.places ?? data?.results ?? [];

  const normalized = places
    .map((place, index) => {
      const lat =
        place.location?.lat ??
        place.location?.latitude ??
        place.coordinate?.latitude ??
        place.latitude;
      const lng =
        place.location?.lng ??
        place.location?.longitude ??
        place.coordinate?.longitude ??
        place.longitude;

      if (typeof lat !== 'number' || typeof lng !== 'number') {
        return null;
      }

      const popularityRaw =
        place.popularity ??
        place.popularityScore ??
        place.rating ??
        place.score ??
        0.55 + ((index % 5) * 0.09);

      return {
        id: String(place.id ?? place.poi_id ?? place.placeId ?? `${place.name}-${index}`),
        name: place.name ?? place.displayName ?? 'Unknown place',
        lat,
        lng,
        category: normalizeCategory(place),
        popularityScore: Math.max(0.15, Math.min(0.98, Number(popularityRaw) || 0.5)),
        address:
          place.address?.formatted ??
          place.formatted_address ??
          place.vicinity ??
          place.addressLine ??
          'Popular city stop',
        city: place.address?.city ?? place.city ?? '',
        country: place.address?.countryCode ?? place.country_code ?? place.country ?? '',
      };
    })
    .filter(Boolean);

  return preparePlacesForMap(filterTouristyPlaces(normalized), activeCity);
}

export function normalizeCityResults(data, fallbackCountry) {
  const places = data?.places ?? data?.results ?? [];

  return places
    .map((place, index) => {
      const lat =
        place.location?.lat ??
        place.location?.latitude ??
        place.coordinate?.latitude ??
        place.latitude;
      const lng =
        place.location?.lng ??
        place.location?.longitude ??
        place.coordinate?.longitude ??
        place.longitude;

      if (typeof lat !== 'number' || typeof lng !== 'number') {
        return null;
      }

      return {
        id: String(place.id ?? place.placeId ?? `city-${index}`),
        name: place.name ?? place.displayName ?? 'Unknown city',
        lat,
        lng,
        country: place.address?.countryCode ?? fallbackCountry ?? 'IDN',
        address: place.address?.formatted ?? place.vicinity ?? '',
      };
    })
    .filter(Boolean);
}

export function decodeRouteGeometry(route) {
  const geometry = route?.geometry;
  if (!geometry) {
    return null;
  }

  if (typeof geometry === 'string') {
    return {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: decodePolyline6(geometry),
      },
    };
  }

  if (geometry.type === 'LineString' || geometry.type === 'Feature' || geometry.type === 'FeatureCollection') {
    return geometry.type === 'Feature'
      ? geometry
      : {
          type: 'Feature',
          geometry: geometry.type === 'LineString' ? geometry : geometry.features?.[0]?.geometry,
          properties: {},
        };
  }

  return null;
}

function decodePolyline6(encoded) {
  let index = 0;
  let lat = 0;
  let lng = 0;
  const coordinates = [];

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte = null;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 32);

    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 32);

    lng += result & 1 ? ~(result >> 1) : result >> 1;
    coordinates.push([lng / 1e6, lat / 1e6]);
  }

  return coordinates;
}

function normalizeCategory(place) {
  const raw =
    place.category ??
    place.primaryCategory ??
    place.business_type ??
    place.categories?.[0]?.category_name ??
    'attraction';

  const value = String(raw).toLowerCase();

  if (value.includes('waterfall') || value.includes('falls')) {
    return 'waterfall';
  }
  if (value.includes('beach') || value.includes('coast') || value.includes('island')) {
    return 'beach';
  }
  if (value.includes('hike') || value.includes('trail') || value.includes('terrace') || value.includes('trek')) {
    return 'hike';
  }
  if (value.includes('temple') || value.includes('shrine') || value.includes('pagoda')) {
    return 'temple';
  }
  if (value.includes('monument') || value.includes('tower') || value.includes('landmark') || value.includes('palace')) {
    return 'monument';
  }
  if (value.includes('theme park') || value.includes('amusement') || value.includes('studio') || value.includes('water park')) {
    return 'amusement';
  }
  if (value.includes('food') || value.includes('cafe') || value.includes('restaurant')) {
    return 'food';
  }
  if (value.includes('shop') || value.includes('mall') || value.includes('retail')) {
    return 'shopping';
  }
  if (value.includes('park') || value.includes('beach') || value.includes('nature')) {
    return 'nature';
  }
  if (value.includes('bar') || value.includes('night')) {
    return 'nightlife';
  }

  return 'attraction';
}

function filterTouristyPlaces(places) {
  const filtered = places.filter((place) => TOURIST_PRIORITY.has(place.category));
  if (filtered.length >= 8) {
    return filtered
      .sort((a, b) => (b.popularityScore ?? 0) - (a.popularityScore ?? 0))
      .slice(0, 24);
  }

  return places
    .sort((a, b) => {
      const aScore = (TOURIST_PRIORITY.has(a.category) ? 10 : 0) + (a.popularityScore ?? 0);
      const bScore = (TOURIST_PRIORITY.has(b.category) ? 10 : 0) + (b.popularityScore ?? 0);
      return bScore - aScore;
    })
    .slice(0, 24);
}

function preparePlacesForMap(places, activeCity) {
  const list = places.length ? spreadDuplicatePlaces(places) : createFallbackPlaces(activeCity);

  if (!activeCity) {
    return list;
  }

  const clusteredAtCenter =
    list.length > 0 &&
    list.filter((place) => distanceFromCity(place, activeCity) < 0.05).length / list.length > 0.7;

  return clusteredAtCenter ? createFallbackPlaces(activeCity, list) : list;
}

function spreadDuplicatePlaces(places) {
  const buckets = new Map();

  places.forEach((place) => {
    const key = `${place.lat.toFixed(3)}:${place.lng.toFixed(3)}`;
    if (!buckets.has(key)) {
      buckets.set(key, []);
    }
    buckets.get(key).push(place);
  });

  return Array.from(buckets.values()).flatMap((bucket) => {
    if (bucket.length === 1) {
      return bucket;
    }

    return bucket.map((place, index) => {
      const angle = (Math.PI * 2 * index) / bucket.length;
      const radius = 0.005 + index * 0.0018;

      return {
        ...place,
        lat: place.lat + Math.sin(angle) * radius,
        lng: place.lng + Math.cos(angle) * radius,
      };
    });
  });
}

function createFallbackPlaces(activeCity, seedPlaces = []) {
  if (!activeCity) {
    return [];
  }

  const names = [
    'Hidden Waterfall',
    'Sunset Beach',
    'Jungle Trail',
    'Temple Gate',
    'Sky Monument',
    'Adventure Park',
    'Cliff Walk',
    'Sacred Courtyard',
  ];

  return names.map((name, index) => {
    const angle = (Math.PI * 2 * index) / names.length;
    const radius = 0.018 + (index % 3) * 0.01;
    const latScale = 0.72;

    const existing = seedPlaces[index];
    if (existing) {
      return existing;
    }

    return {
      id: `fallback-${activeCity.name}-${index}`,
      name: `${activeCity.name} ${name}`,
      lat: activeCity.lat + Math.sin(angle) * radius * latScale,
      lng: activeCity.lng + Math.cos(angle) * radius,
      category: FALLBACK_CATEGORIES[index % FALLBACK_CATEGORIES.length],
      popularityScore: 0.55 + ((index % 4) * 0.11),
      address: `${activeCity.name} quest zone`,
      city: activeCity.name,
      country: activeCity.country,
      synthetic: true,
    };
  });
}

function distanceFromCity(place, city) {
  return Math.sqrt((place.lat - city.lat) ** 2 + (place.lng - city.lng) ** 2);
}
