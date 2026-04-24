const MAX_PER_DAY = 4;
const KM_PER_DEGREE = 111;

function distKm(a, b) {
  const dLat = (a.lat - b.lat) * KM_PER_DEGREE;
  const dLng = (a.lng - b.lng) * KM_PER_DEGREE * Math.cos((a.lat * Math.PI) / 180);
  return Math.sqrt(dLat * dLat + dLng * dLng);
}

export function clusterByProximity(pois) {
  if (!pois.length) {
    return [];
  }

  const remaining = [...pois];
  const groups = [];

  while (remaining.length) {
    const currentDay = [remaining.shift()];

    while (currentDay.length < MAX_PER_DAY && remaining.length) {
      const lastStop = currentDay[currentDay.length - 1];
      let bestIndex = 0;
      let bestDistance = Infinity;

      remaining.forEach((candidate, index) => {
        const distance = distKm(lastStop, candidate);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      });

      currentDay.push(remaining.splice(bestIndex, 1)[0]);
    }

    groups.push(currentDay);
  }

  return groups;
}
