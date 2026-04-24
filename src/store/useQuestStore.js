import { create } from 'zustand';
import { DEFAULT_CITY } from '../utils/constants';

const initialFlash = { visible: false, poiName: '' };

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
}));

export default useQuestStore;
