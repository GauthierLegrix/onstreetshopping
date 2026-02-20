import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface SearchCriteria {
  product: string;
  categories: string[];
  budgets: string[];
  events: string[];
  brands: string[];
  sizes: string[];
  distances: string[];
  behavioral: string[];
  weather: string[];
  ages: string[];
  genders: string[];
}

interface SearchCriteriaStore {
  criteria: SearchCriteria;
  setCriteria: (criteria: Partial<SearchCriteria>) => void;
  clearCriteria: () => void;
  hasAnyCriteria: () => boolean;
}

const defaultCriteria: SearchCriteria = {
  product: '',
  categories: [],
  budgets: [],
  events: [],
  brands: [],
  sizes: [],
  distances: [],
  behavioral: [],
  weather: [],
  ages: [],
  genders: [],
};

export const useSearchCriteriaStore = create<SearchCriteriaStore>()(
  persist(
    (set, get) => ({
      criteria: { ...defaultCriteria },
      
      setCriteria: (newCriteria) => {
        set(state => ({
          criteria: { ...state.criteria, ...newCriteria }
        }));
      },
      
      clearCriteria: () => {
        set({ criteria: { ...defaultCriteria } });
      },
      
      hasAnyCriteria: () => {
        const c = get().criteria;
        return !!(
          c.product ||
          c.categories.length > 0 ||
          c.budgets.length > 0 ||
          c.events.length > 0 ||
          c.brands.length > 0 ||
          c.sizes.length > 0 ||
          c.distances.length > 0 ||
          c.behavioral.length > 0 ||
          c.weather.length > 0 ||
          c.ages.length > 0 ||
          c.genders.length > 0
        );
      },
    }),
    {
      name: 'search-criteria',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
