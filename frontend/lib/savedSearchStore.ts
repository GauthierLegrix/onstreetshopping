import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface SavedSearch {
  id: string;
  city: string;
  cityCoordinates: [number, number];
  categories: string[];
  events: string[];
  ages: string[];
  budgets: string[];
  genders: string[];
  weather: string[];
  behavioral: string[];
  sizes: string[];
  brand: string;
  createdAt: string;
}

interface SavedSearchStore {
  savedSearches: SavedSearch[];
  addSearch: (search: Omit<SavedSearch, 'id' | 'createdAt'>) => void;
  removeSearch: (id: string) => void;
  clearSearches: () => void;
}

export const useSavedSearchStore = create<SavedSearchStore>()(
  persist(
    (set, get) => ({
      savedSearches: [],
      
      addSearch: (search) => {
        const newSearch: SavedSearch = {
          ...search,
          id: Date.now().toString(),
          createdAt: new Date().toISOString(),
        };
        
        // Check if a similar search already exists
        const existing = get().savedSearches.find(s => 
          s.city === search.city &&
          JSON.stringify(s.categories) === JSON.stringify(search.categories) &&
          JSON.stringify(s.events) === JSON.stringify(search.events) &&
          JSON.stringify(s.ages) === JSON.stringify(search.ages) &&
          JSON.stringify(s.genders) === JSON.stringify(search.genders) &&
          s.brand === search.brand
        );
        
        if (!existing) {
          set(state => ({
            savedSearches: [newSearch, ...state.savedSearches].slice(0, 10)
          }));
        }
      },
      
      removeSearch: (id) => {
        set(state => ({
          savedSearches: state.savedSearches.filter(s => s.id !== id)
        }));
      },
      
      clearSearches: () => {
        set({ savedSearches: [] });
      },
    }),
    {
      name: 'saved-searches',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
