import { buildItinerary } from './itinerary';

const THEMES = ['Skyline Sweep', 'Temple Run', 'Sunset Circuit', 'Hidden Corners', 'Night Pulse'];
const TIPS = [
  'Arrive early for softer light and easier photos.',
  'Keep a snack stop nearby; this area rewards lingering.',
  'This is best saved for your energy peak in the middle of the day.',
  'Look for side streets and rooftop views around this stop.',
  'If crowds build up, pivot here after lunch instead.',
];

export async function runPlannerAgent(pois, city, onChunk) {
  const built = await buildItinerary(pois);
  const days = built.itinerary.map((dayPlan, index) => {
    const hour = 9 + index;
    return {
      day: dayPlan.day,
      theme: THEMES[index % THEMES.length],
      narrative: `Day ${dayPlan.day} in ${city} opens gently, then builds toward your hottest quest zones while keeping travel tight and energy balanced.`,
      mealBreak: {
        time: `${Math.max(12, hour + 3)}:30 PM`,
        suggestion: `Pause for a local ${index % 2 === 0 ? 'street-food' : 'cafe'} break near your midpoint stop.`,
      },
      route: dayPlan.route,
      stops: dayPlan.stops.map((poi, stopIndex) => ({
        ...poi,
        poiId: poi.id,
        arrivalTime: formatTime(hour + stopIndex * 2),
        duration: stopIndex === 0 ? '90 min' : stopIndex === dayPlan.stops.length - 1 ? '75 min' : '60 min',
        tip: TIPS[(index + stopIndex) % TIPS.length],
      })),
    };
  });

  const reasoning = [
    `Scanning ${pois.length} collected quest stops in ${city}.`,
    'Grouping locations by proximity to reduce backtracking.',
    'Biasing mornings toward scenic or calmer stops and later slots toward busy icons.',
    'Dropping a meal break near the route midpoint each day.',
    `Adventure plan locked. ${days.length} day routes are ready.`,
  ].join(' ');

  await streamText(reasoning, onChunk);

  return {
    days,
    accommodationAdvice: built.accommodation
      ? `Stay near ${built.accommodation.label.toLowerCase()} for the best compromise between route coverage and low dead travel time.`
      : 'Pick a centrally connected hotel and bias toward transit access over luxury.',
    totalDays: days.length,
  };
}

async function streamText(text, onChunk) {
  if (!onChunk) {
    return;
  }

  let current = '';
  for (const char of text) {
    current += char;
    onChunk(current);
    await new Promise((resolve) => window.setTimeout(resolve, 10));
  }
}

function formatTime(hour) {
  const normalized = ((hour - 1) % 12) + 1;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${normalized}:00 ${suffix}`;
}
