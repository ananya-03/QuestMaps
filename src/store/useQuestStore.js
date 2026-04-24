import { create } from 'zustand';
import { DEFAULT_CITY } from '../utils/constants';

const initialFlash = { visible: false, poiName: '' };
const initialRun = {
  active: false,
  status: 'idle',
  startPoiId: null,
  currentPoiId: null,
  visitedIds: [],
  targetOptions: [],
  selectedTargetId: null,
  currentLeg: null,
  life: 100,
  pinsSinceFood: 0,
  message: '',
  lastArrivalCategory: null,
};

const useQuestStore = create((set, get) => ({
  activeCity: DEFAULT_CITY,
  setActiveCity: (city) =>
    set({
      activeCity: city,
      pois: [],
      collected: [],
      itinerary: [],
      accommodation: null,
      selectedPOI: null,
      flash: initialFlash,
      mascotTraveling: false,
      run: initialRun,
    }),

  pois: [],
  setPois: (pois) => set({ pois }),

  collected: [],
  collectPOI: (id) => {
    const { collected } = get();
    if (collected.includes(id)) {
      return false;
    }
    set({ collected: [...collected, id] });
    return true;
  },
  removePOI: (id) =>
    set((state) => ({
      collected: state.collected.filter((currentId) => currentId !== id),
    })),
  resetCollected: () => set({ collected: [], itinerary: [], accommodation: null }),

  itinerary: [],
  setItinerary: (itinerary) => set({ itinerary }),

  accommodation: null,
  setAccommodation: (accommodation) => set({ accommodation }),

  selectedPOI: null,
  setSelectedPOI: (selectedPOI) => set({ selectedPOI }),

  mascotTraveling: false,
  setMascotTraveling: (mascotTraveling) => set({ mascotTraveling }),

  panelOpen: true,
  togglePanel: () => set((state) => ({ panelOpen: !state.panelOpen })),

  loadingPOIs: false,
  setLoadingPOIs: (loadingPOIs) => set({ loadingPOIs }),

  error: '',
  setError: (error) => set({ error }),

  flash: initialFlash,
  triggerFlash: (poiName) => set({ flash: { visible: true, poiName } }),
  clearFlash: () => set({ flash: initialFlash }),

  run: initialRun,
  enterRunMode: () =>
    set({
      run: {
        ...initialRun,
        active: true,
        status: 'pick_start',
        message: 'Click any hotspot to choose your starting point.',
      },
      selectedPOI: null,
      mascotTraveling: false,
    }),
  exitRunMode: () => set({ run: initialRun }),
  startRunAt: (poiId) =>
    set({
      run: {
        ...initialRun,
        active: true,
        status: 'loading_targets',
        startPoiId: poiId,
        currentPoiId: poiId,
        visitedIds: [poiId],
        message: 'Generating Grab routes to the remaining hotspots...',
      },
      mascotTraveling: false,
    }),
  setRunOptions: (targetOptions) =>
    set((state) => {
      const selectedTargetId =
        targetOptions.find((option) => option.poi.id === state.run.selectedTargetId)?.poi.id ??
        targetOptions[0]?.poi.id ??
        null;

      let message = 'All visible hotspots cleared. Quest run complete.';
      let status = 'won';

      if (targetOptions.length) {
        status = 'ready';
        message =
          state.run.pinsSinceFood >= 2 && targetOptions.some((option) => option.poi.category === 'food')
            ? 'Mascot is hungry. Head to a food stop next.'
            : 'Use A/D or arrow keys to pick a target. Press Enter to travel.';
      }

      return {
        run: {
          ...state.run,
          status,
          targetOptions,
          selectedTargetId,
          currentLeg: null,
          message,
        },
      };
    }),
  setRunSelectedTargetId: (selectedTargetId) =>
    set((state) => ({
      run: {
        ...state.run,
        selectedTargetId,
      },
    })),
  beginRunTravel: (targetId) =>
    set((state) => {
      const currentLeg = state.run.targetOptions.find((option) => option.poi.id === targetId) ?? null;
      if (!currentLeg) {
        return state;
      }

      return {
        run: {
          ...state.run,
          status: 'traveling',
          selectedTargetId: targetId,
          currentLeg,
          message: `Traveling to ${currentLeg.poi.name}...`,
        },
      };
    }),
  resolveRunArrival: () =>
    set((state) => {
      const leg = state.run.currentLeg;
      if (!leg) {
        return state;
      }

      const arrivedAtFood = leg.poi.category === 'food';
      const afterTravelLife = Math.max(0, state.run.life - (leg.lifeCost ?? 0));
      const recoveredLife = arrivedAtFood ? Math.min(100, afterTravelLife + 38) : afterTravelLife;
      const pinsSinceFood = arrivedAtFood ? 0 : state.run.pinsSinceFood + 1;
      const gameOver = recoveredLife <= 0 || pinsSinceFood >= 3;

      return {
        run: {
          ...state.run,
          currentPoiId: leg.poi.id,
          visitedIds: state.run.visitedIds.includes(leg.poi.id)
            ? state.run.visitedIds
            : [...state.run.visitedIds, leg.poi.id],
          currentLeg: null,
          selectedTargetId: null,
          targetOptions: [],
          life: recoveredLife,
          pinsSinceFood,
          status: gameOver ? 'game_over' : 'loading_targets',
          lastArrivalCategory: leg.poi.category,
          message: gameOver
            ? pinsSinceFood >= 3
              ? 'Mascot ran out of food stops and fainted. Restart the quest run.'
              : 'Mascot ran out of life. Restart the quest run.'
            : arrivedAtFood
              ? `${leg.poi.name} restored life. Keep exploring.`
              : recoveredLife < 32
                ? 'Life is low. Route to a food stop soon.'
                : `Arrived at ${leg.poi.name}. Pick the next hotspot.`,
        },
      };
    }),
}));

export default useQuestStore;
