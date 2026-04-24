export function extractCoords(route) {
  const geometry = route?.geometry;
  if (!geometry) {
    return [];
  }

  if (geometry.type === 'Feature' && geometry.geometry?.type === 'LineString') {
    return geometry.geometry.coordinates ?? [];
  }

  if (geometry.type === 'LineString') {
    return geometry.coordinates ?? [];
  }

  if (typeof geometry === 'string') {
    return decodePolyline(geometry);
  }

  return [];
}

function decodePolyline(encoded) {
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
