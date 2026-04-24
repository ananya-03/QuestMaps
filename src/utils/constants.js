export const DEFAULT_CITY = {
  name: 'Bali',
  lat: -8.4095,
  lng: 115.1889,
  country: 'IDN',
  radius: 8,
};

export const PRESET_CITIES = [
  DEFAULT_CITY,
  { name: 'Singapore', lat: 1.3521, lng: 103.8198, country: 'SGP', radius: 6 },
  { name: 'Bangkok', lat: 13.7563, lng: 100.5018, country: 'THA', radius: 8 },
  { name: 'Tokyo', lat: 35.6762, lng: 139.6503, country: 'JPN', radius: 7 },
  { name: 'Jakarta', lat: -6.2088, lng: 106.8456, country: 'IDN', radius: 7 },
];

export const DAY_COLORS = ['#f67321', '#53d7ff', '#f1457d', '#7ddc61', '#ffd166'];

export const CATEGORY_EMOJI = {
  attraction: '⭐',
  nature: '🌿',
  beach: '🥥',
  waterfall: '💧',
  hike: '🥾',
  amusement: '🎡',
  monument: '🗿',
  temple: '🛕',
  food: '🍜',
  shopping: '🛍️',
  nightlife: '🌃',
  culture: '🏮',
  custom: '⭐',
  hotel: '🏨',
};

export const CITY_SEEDS = {
  SGP: [
    { id: 'seed-uss', name: 'Universal Studios Singapore', lat: 1.254, lng: 103.8238, category: 'amusement', popularityScore: 0.97, address: 'Resorts World Sentosa' },
    { id: 'seed-gbb', name: 'Gardens by the Bay', lat: 1.2816, lng: 103.8636, category: 'nature', popularityScore: 0.95, address: '18 Marina Gardens Dr' },
    { id: 'seed-zoo', name: 'Singapore Zoo', lat: 1.4043, lng: 103.793, category: 'nature', popularityScore: 0.88, address: '80 Mandai Lake Rd' },
    { id: 'seed-mbs', name: 'Marina Bay Sands', lat: 1.2838, lng: 103.8607, category: 'monument', popularityScore: 0.96, address: '10 Bayfront Ave' },
    { id: 'seed-merlion', name: 'Merlion Park', lat: 1.2868, lng: 103.8545, category: 'monument', popularityScore: 0.91, address: 'Merlion Park, Singapore' },
    { id: 'seed-cn', name: 'Chinatown', lat: 1.2838, lng: 103.844, category: 'culture', popularityScore: 0.82, address: 'Chinatown, Singapore' },
    { id: 'seed-maxwell', name: 'Maxwell Food Centre', lat: 1.2803, lng: 103.8445, category: 'food', popularityScore: 0.8, address: '1 Kadayanallur St, Singapore' },
    { id: 'seed-laupa', name: 'Lau Pa Sat', lat: 1.2806, lng: 103.8501, category: 'food', popularityScore: 0.83, address: '18 Raffles Quay, Singapore' },
  ],
  IDN: [
    { id: 'seed-uluwatu', name: 'Uluwatu Temple', lat: -8.8291, lng: 115.0849, category: 'temple', popularityScore: 0.93, address: 'Bali, Indonesia' },
    { id: 'seed-tanah', name: 'Tanah Lot Temple', lat: -8.6209, lng: 115.0868, category: 'temple', popularityScore: 0.92, address: 'Tabanan, Bali' },
    { id: 'seed-tegallalang', name: 'Tegallalang Rice Terrace', lat: -8.4316, lng: 115.2786, category: 'hike', popularityScore: 0.89, address: 'Ubud, Bali' },
    { id: 'seed-kuta', name: 'Kuta Beach', lat: -8.719, lng: 115.1686, category: 'beach', popularityScore: 0.85, address: 'Kuta, Bali' },
    { id: 'seed-ubud', name: 'Ubud Monkey Forest', lat: -8.5188, lng: 115.2585, category: 'nature', popularityScore: 0.87, address: 'Ubud, Bali' },
    { id: 'seed-sekumpul', name: 'Sekumpul Waterfall', lat: -8.1907, lng: 115.1799, category: 'waterfall', popularityScore: 0.91, address: 'Sekumpul, Bali' },
    { id: 'seed-nusa', name: 'Nusa Dua Beach', lat: -8.8042, lng: 115.231, category: 'beach', popularityScore: 0.84, address: 'Nusa Dua, Bali' },
    { id: 'seed-warung', name: 'Warung Babi Guling Ibu Oka', lat: -8.5067, lng: 115.2625, category: 'food', popularityScore: 0.79, address: 'Ubud, Bali' },
    { id: 'seed-jimbaran', name: 'Jimbaran Seafood Strip', lat: -8.7907, lng: 115.1601, category: 'food', popularityScore: 0.81, address: 'Jimbaran Bay, Bali' },
  ],
  THA: [
    { id: 'seed-grandpalace', name: 'Grand Palace', lat: 13.75, lng: 100.4913, category: 'monument', popularityScore: 0.96, address: 'Bangkok Old City' },
    { id: 'seed-watpho', name: 'Wat Pho', lat: 13.7465, lng: 100.493, category: 'temple', popularityScore: 0.92, address: 'Phra Nakhon, Bangkok' },
    { id: 'seed-watarun', name: 'Wat Arun', lat: 13.7437, lng: 100.4888, category: 'temple', popularityScore: 0.94, address: 'Bangkok Yai, Bangkok' },
    { id: 'seed-lumphini', name: 'Lumphini Park', lat: 13.731, lng: 100.5418, category: 'nature', popularityScore: 0.75, address: 'Lumphini, Bangkok' },
    { id: 'seed-yao', name: 'Yaowarat Street Food', lat: 13.7416, lng: 100.5095, category: 'food', popularityScore: 0.83, address: 'Chinatown, Bangkok' },
  ],
  JPN: [
    { id: 'seed-shibuya', name: 'Shibuya Crossing', lat: 35.6595, lng: 139.7005, category: 'monument', popularityScore: 0.95, address: 'Shibuya, Tokyo' },
    { id: 'seed-sensoji', name: 'Senso-ji Temple', lat: 35.7148, lng: 139.7967, category: 'temple', popularityScore: 0.92, address: 'Asakusa, Tokyo' },
    { id: 'seed-teamlab', name: 'teamLab Planets', lat: 35.6491, lng: 139.7898, category: 'amusement', popularityScore: 0.9, address: 'Toyosu, Tokyo' },
    { id: 'seed-tsukiji', name: 'Tsukiji Outer Market', lat: 35.6655, lng: 139.7708, category: 'food', popularityScore: 0.82, address: 'Tsukiji, Tokyo' },
  ],
};

export function mergeWithSeeds(apiPOIs, country) {
  const seeds = CITY_SEEDS[country] ?? [];
  const merged = [...apiPOIs];

  for (const seed of seeds) {
    const duplicate = apiPOIs.some(
      (poi) => Math.abs(poi.lat - seed.lat) < 0.001 && Math.abs(poi.lng - seed.lng) < 0.001
    );
    if (!duplicate) {
      merged.push(seed);
    }
  }

  return merged;
}
