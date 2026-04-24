export function getCentroid(pois) {
  if (!pois.length) {
    return null;
  }

  const lat = pois.reduce((sum, poi) => sum + poi.lat, 0) / pois.length;
  const lng = pois.reduce((sum, poi) => sum + poi.lng, 0) / pois.length;
  const city = pois.find((poi) => poi.city)?.city || 'City';

  return {
    lat,
    lng,
    label: `${city} Stay Hub`,
    rating: 4.4,
    address: `Best stay zone for your collected route in ${city}`,
  };
}
