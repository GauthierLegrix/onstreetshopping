import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Dimensions,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { Audio } from 'expo-av';
import { shopAPI, walletAPI, autocompleteAPI } from '../../lib/api';
import { useAuthStore } from '../../lib/authStore';
import { useSavedSearchStore, SavedSearch } from '../../lib/savedSearchStore';
import { useSearchCriteriaStore } from '../../lib/searchCriteriaStore';
import { COLORS, SHADOWS } from '../../lib/theme';
import { 
  SHOP_CATEGORIES, 
  CATEGORY_ICONS, 
  GENDERS, 
  SIZES, 
  AGES, 
  EVENTS, 
  BUDGETS, 
  WEATHER, 
  BEHAVIORAL,
  DISTANCES,
  CRITERIA_ICONS
} from '../../lib/categories';

interface Shop {
  id: string;
  name: string;
  description: string;
  categories: string[];
  genders?: string[];
  sizes?: string[];
  ages?: string[];
  brands?: string[];
  address: string;
  latitude: number;
  longitude: number;
  reward_amount: number;
}

interface CitySuggestion {
  name: string;
  postcode: string;
  coordinates: [number, number];
}

interface ExtractedCriteria {
  city: string | null;
  categories: string[];
  events: string[];
  genders: string[];
  sizes: string[];
  ages: string[];
  budgets: string[];
  weather: string[];
  behavioral: string[];
  brand: string | null;
}

const { width, height } = Dimensions.get('window');

export default function MapScreen() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const { savedSearches, addSearch, removeSearch } = useSavedSearchStore();
  const [shops, setShops] = useState<Shop[]>([]);
  const [filteredShops, setFilteredShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const webViewRef = useRef<WebView>(null);
  
  // Location state
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [mapCenter, setMapCenter] = useState<{lat: number, lng: number}>({lat: 48.5734, lng: 7.7521}); // Strasbourg
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [citySuggestions, setCitySuggestions] = useState<CitySuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCity, setSelectedCity] = useState<CitySuggestion | null>(null);
  
  // Voice state
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showVoiceConfirm, setShowVoiceConfirm] = useState(false);
  const [voiceTranscription, setVoiceTranscription] = useState('');
  const [extractedCriteria, setExtractedCriteria] = useState<ExtractedCriteria | null>(null);
  
  // Filter state - ordered as requested
  const [productSearch, setProductSearch] = useState('');  // Produit (champ libre)
  const [productSuggestions, setProductSuggestions] = useState<string[]>([]);
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);  // Catégorie
  const [selectedBudgets, setSelectedBudgets] = useState<string[]>([]);  // Budget
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);  // Événement
  const [brandSearch, setBrandSearch] = useState('');  // Marque (champ libre)
  const [brandSuggestions, setBrandSuggestions] = useState<string[]>([]);
  const [showBrandSuggestions, setShowBrandSuggestions] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);  // Taille
  const [selectedDistances, setSelectedDistances] = useState<string[]>([]);  // Distance
  const [selectedBehavioral, setSelectedBehavioral] = useState<string[]>([]);  // Comportement
  const [selectedWeather, setSelectedWeather] = useState<string[]>([]);  // Météo
  const [selectedAges, setSelectedAges] = useState<string[]>([]);  // Âge
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);  // Genre
  const [showFilters, setShowFilters] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [expandedFilter, setExpandedFilter] = useState<string | null>(null);
  
  // Unified criteria search
  const [criteriaSearch, setCriteriaSearch] = useState('');
  const [criteriaResults, setCriteriaResults] = useState<Record<string, string[]>>({});
  const [selectedCriteria, setSelectedCriteria] = useState<{type: string, value: string}[]>([]);
  
  // Saved searches
  const [showSavedSearches, setShowSavedSearches] = useState(false);

  // Global search criteria store
  const { setCriteria } = useSearchCriteriaStore();

  // Sync local filter state with global store for scan
  useEffect(() => {
    setCriteria({
      product: productSearch,
      categories: selectedCategories,
      budgets: selectedBudgets,
      events: selectedEvents,
      brands: brandSearch ? [brandSearch] : [],
      sizes: selectedSizes,
      distances: selectedDistances,
      behavioral: selectedBehavioral,
      weather: selectedWeather,
      ages: selectedAges,
      genders: selectedGenders,
    });
  }, [productSearch, selectedCategories, selectedBudgets, selectedEvents, brandSearch, selectedSizes, selectedDistances, selectedBehavioral, selectedWeather, selectedAges, selectedGenders]);

  // Fetch user location
  const getUserLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        const coords = {
          lat: location.coords.latitude,
          lng: location.coords.longitude
        };
        setUserLocation(coords);
        setMapCenter(coords);
      }
    } catch (error) {
      console.log('Error getting location:', error);
    }
  };

  const fetchData = async () => {
    try {
      const [shopsData, walletData] = await Promise.all([
        shopAPI.getAll(),
        walletAPI.getBalance().catch(() => ({ balance: 0 }))
      ]);
      setShops(shopsData);
      setFilteredShops(shopsData);
      setWalletBalance(walletData.balance || 0);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getUserLocation();
    fetchData();
  }, []);

  // Refresh wallet balance when returning to map (using interval as fallback)
  useEffect(() => {
    const refreshBalance = async () => {
      try {
        const walletData = await walletAPI.getBalance();
        setWalletBalance(walletData.balance || 0);
      } catch (error) {
        console.log('Error refreshing balance');
      }
    };
    
    // Refresh on mount and every 30 seconds
    refreshBalance();
    const interval = setInterval(refreshBalance, 30000);
    return () => clearInterval(interval);
  }, []);

  // Apply filters and auto-save search
  useEffect(() => {
    let filtered = [...shops];
    
    // Filter by product (text search in products array)
    if (productSearch.trim()) {
      const searchLower = productSearch.toLowerCase();
      filtered = filtered.filter(shop => 
        (shop as any).products?.some((p: string) => p.toLowerCase().includes(searchLower))
      );
    }
    
    // Filter by categories
    if (selectedCategories.length > 0) {
      filtered = filtered.filter(shop => 
        shop.categories?.some(cat => selectedCategories.includes(cat))
      );
    }
    
    // Filter by budgets
    if (selectedBudgets.length > 0) {
      filtered = filtered.filter(shop => 
        (shop as any).budgets?.some((b: string) => selectedBudgets.includes(b))
      );
    }
    
    // Filter by events
    if (selectedEvents.length > 0) {
      filtered = filtered.filter(shop => 
        (shop as any).events?.some((e: string) => selectedEvents.includes(e))
      );
    }
    
    // Filter by brand
    if (brandSearch.trim()) {
      const searchLower = brandSearch.toLowerCase();
      filtered = filtered.filter(shop => 
        shop.brands?.some(b => b.toLowerCase().includes(searchLower))
      );
    }
    
    // Filter by sizes
    if (selectedSizes.length > 0) {
      filtered = filtered.filter(shop => 
        shop.sizes?.some(s => selectedSizes.includes(s))
      );
    }
    
    // Filter by distances
    if (selectedDistances.length > 0) {
      filtered = filtered.filter(shop => 
        (shop as any).distances?.some((d: string) => selectedDistances.includes(d))
      );
    }
    
    // Filter by behavioral
    if (selectedBehavioral.length > 0) {
      filtered = filtered.filter(shop => 
        (shop as any).behavioral?.some((b: string) => selectedBehavioral.includes(b))
      );
    }
    
    // Filter by weather
    if (selectedWeather.length > 0) {
      filtered = filtered.filter(shop => 
        (shop as any).weather?.some((w: string) => selectedWeather.includes(w))
      );
    }
    
    // Filter by ages
    if (selectedAges.length > 0) {
      filtered = filtered.filter(shop => 
        shop.ages?.some(a => selectedAges.includes(a))
      );
    }
    
    // Filter by genders
    if (selectedGenders.length > 0) {
      filtered = filtered.filter(shop => 
        shop.genders?.some(g => selectedGenders.includes(g))
      );
    }
    
    setFilteredShops(filtered);
  }, [shops, productSearch, selectedCategories, selectedBudgets, selectedEvents, brandSearch, selectedSizes, selectedDistances, selectedBehavioral, selectedWeather, selectedAges, selectedGenders]);

  // Save search when applying filters
  const handleApplyFilters = () => {
    const hasFilters = productSearch.trim() || selectedCategories.length > 0 || selectedBudgets.length > 0 ||
                       selectedEvents.length > 0 || brandSearch.trim() || selectedSizes.length > 0 ||
                       selectedDistances.length > 0 || selectedBehavioral.length > 0 || selectedWeather.length > 0 ||
                       selectedAges.length > 0 || selectedGenders.length > 0;
    if (selectedCity && hasFilters) {
      addSearch({
        city: selectedCity.name,
        cityCoordinates: selectedCity.coordinates,
        categories: selectedCategories,
        genders: selectedGenders,
        sizes: selectedSizes,
        ages: selectedAges,
        brand: brandSearch,
      });
    }
    setShowFilters(false);
  };

  // City search with French API
  const searchCity = useCallback(async (query: string) => {
    if (query.length < 2) {
      setCitySuggestions([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(query)}&fields=nom,code,codesPostaux,centre&limit=5`
      );
      const data = await response.json();
      
      const suggestions: CitySuggestion[] = data.map((city: any) => ({
        name: city.nom,
        postcode: city.codesPostaux?.[0] || '',
        coordinates: city.centre?.coordinates || [2.3522, 48.8566],
      }));
      
      setCitySuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
    } catch (error) {
      console.error('City search error:', error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    searchCity(text);
  };

  // Product autocomplete
  const searchProducts = useCallback(async (query: string) => {
    if (query.length < 1) {
      setProductSuggestions([]);
      setShowProductSuggestions(false);
      return;
    }
    try {
      const suggestions = await autocompleteAPI.getProducts(query);
      setProductSuggestions(suggestions);
      setShowProductSuggestions(suggestions.length > 0);
    } catch (error) {
      console.log('Product search error');
    }
  }, []);

  const handleProductChange = (text: string) => {
    setProductSearch(text);
    searchProducts(text);
  };

  const selectProduct = (product: string) => {
    setProductSearch(product);
    setShowProductSuggestions(false);
  };

  // Brand autocomplete
  const searchBrands = useCallback(async (query: string) => {
    if (query.length < 1) {
      setBrandSuggestions([]);
      setShowBrandSuggestions(false);
      return;
    }
    try {
      const suggestions = await autocompleteAPI.getBrands(query);
      setBrandSuggestions(suggestions);
      setShowBrandSuggestions(suggestions.length > 0);
    } catch (error) {
      console.log('Brand search error');
    }
  }, []);

  const handleBrandChange = (text: string) => {
    setBrandSearch(text);
    searchBrands(text);
  };

  const selectBrand = (brand: string) => {
    setBrandSearch(brand);
    setShowBrandSuggestions(false);
  };

  // Unified criteria search
  const searchCriteria = useCallback(async (query: string) => {
    if (query.length < 1) {
      setCriteriaResults({});
      return;
    }
    try {
      const results = await autocompleteAPI.getAll(query);
      setCriteriaResults(results);
    } catch (error) {
      console.log('Criteria search error');
    }
  }, []);

  const handleCriteriaSearchChange = (text: string) => {
    setCriteriaSearch(text);
    searchCriteria(text);
  };

  const selectCriterion = (type: string, value: string) => {
    // Add to selected criteria
    const newCriterion = { type, value };
    if (!selectedCriteria.some(c => c.type === type && c.value === value)) {
      setSelectedCriteria([...selectedCriteria, newCriterion]);
    }
    
    // Also add to the appropriate filter state
    switch (type) {
      case 'Produit':
        setProductSearch(value);
        break;
      case 'Marque':
        setBrandSearch(value);
        break;
      case 'Catégorie':
        if (!selectedCategories.includes(value)) {
          setSelectedCategories([...selectedCategories, value]);
        }
        break;
      case 'Événement':
        if (!selectedEvents.includes(value)) {
          setSelectedEvents([...selectedEvents, value]);
        }
        break;
      case 'Budget':
        if (!selectedBudgets.includes(value)) {
          setSelectedBudgets([...selectedBudgets, value]);
        }
        break;
      case 'Taille':
        if (!selectedSizes.includes(value)) {
          setSelectedSizes([...selectedSizes, value]);
        }
        break;
      case 'Distance':
        if (!selectedDistances.includes(value)) {
          setSelectedDistances([...selectedDistances, value]);
        }
        break;
      case 'Comportement':
        if (!selectedBehavioral.includes(value)) {
          setSelectedBehavioral([...selectedBehavioral, value]);
        }
        break;
      case 'Météo':
        if (!selectedWeather.includes(value)) {
          setSelectedWeather([...selectedWeather, value]);
        }
        break;
      case 'Âge':
        if (!selectedAges.includes(value)) {
          setSelectedAges([...selectedAges, value]);
        }
        break;
      case 'Genre':
        if (!selectedGenders.includes(value)) {
          setSelectedGenders([...selectedGenders, value]);
        }
        break;
    }
    
    // Clear search
    setCriteriaSearch('');
    setCriteriaResults({});
  };

  const removeCriterion = (type: string, value: string) => {
    setSelectedCriteria(selectedCriteria.filter(c => !(c.type === type && c.value === value)));
    
    // Also remove from the appropriate filter state
    switch (type) {
      case 'Produit':
        setProductSearch('');
        break;
      case 'Marque':
        setBrandSearch('');
        break;
      case 'Catégorie':
        setSelectedCategories(selectedCategories.filter(c => c !== value));
        break;
      case 'Événement':
        setSelectedEvents(selectedEvents.filter(e => e !== value));
        break;
      case 'Budget':
        setSelectedBudgets(selectedBudgets.filter(b => b !== value));
        break;
      case 'Taille':
        setSelectedSizes(selectedSizes.filter(s => s !== value));
        break;
      case 'Distance':
        setSelectedDistances(selectedDistances.filter(d => d !== value));
        break;
      case 'Comportement':
        setSelectedBehavioral(selectedBehavioral.filter(b => b !== value));
        break;
      case 'Météo':
        setSelectedWeather(selectedWeather.filter(w => w !== value));
        break;
      case 'Âge':
        setSelectedAges(selectedAges.filter(a => a !== value));
        break;
      case 'Genre':
        setSelectedGenders(selectedGenders.filter(g => g !== value));
        break;
    }
  };

  const selectCity = (city: CitySuggestion) => {
    setSearchQuery(city.name);
    setSelectedCity(city);
    setMapCenter({ lat: city.coordinates[1], lng: city.coordinates[0] });
    setShowSuggestions(false);
    setCitySuggestions([]);
    Keyboard.dismiss();
    
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        map.setView([${city.coordinates[1]}, ${city.coordinates[0]}], 13);
        true;
      `);
    }
  };

  const centerOnUser = () => {
    if (userLocation && webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        map.setView([${userLocation.lat}, ${userLocation.lng}], 14);
        true;
      `);
    }
  };

  // Voice recording functions
  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Permission refusée', 'L\'accès au microphone est nécessaire pour la recherche vocale.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(recording);
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
      Alert.alert('Erreur', 'Impossible de démarrer l\'enregistrement');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    setIsRecording(false);
    setIsAnalyzing(true);

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      if (uri) {
        // Send to backend for analysis
        const formData = new FormData();
        formData.append('file', {
          uri,
          type: 'audio/wav',
          name: 'voice_search.wav',
        } as any);

        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/voice/analyze`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData,
        });

        if (response.ok) {
          const data = await response.json();
          setVoiceTranscription(data.transcription);
          setExtractedCriteria(data.criteria);
          setShowVoiceConfirm(true);
        } else {
          Alert.alert('Erreur', 'Impossible d\'analyser votre demande vocale');
        }
      }
    } catch (error) {
      console.error('Failed to process recording:', error);
      Alert.alert('Erreur', 'Erreur lors du traitement de l\'enregistrement');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const applyVoiceCriteria = async () => {
    if (!extractedCriteria) return;

    // Apply city if found
    if (extractedCriteria.city) {
      const cityResponse = await fetch(
        `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(extractedCriteria.city)}&fields=nom,code,codesPostaux,centre&limit=1`
      );
      const cityData = await cityResponse.json();
      if (cityData.length > 0) {
        const city: CitySuggestion = {
          name: cityData[0].nom,
          postcode: cityData[0].codesPostaux?.[0] || '',
          coordinates: cityData[0].centre?.coordinates || [2.3522, 48.8566],
        };
        selectCity(city);
      }
    }

    // Apply other criteria
    if (extractedCriteria.categories.length > 0) {
      setSelectedCategories(extractedCriteria.categories);
    }
    if (extractedCriteria.events.length > 0) {
      setSelectedEvents(extractedCriteria.events);
    }
    if (extractedCriteria.genders.length > 0) {
      setSelectedGenders(extractedCriteria.genders);
    }
    if (extractedCriteria.sizes.length > 0) {
      setSelectedSizes(extractedCriteria.sizes);
    }
    if (extractedCriteria.ages.length > 0) {
      setSelectedAges(extractedCriteria.ages);
    }
    if (extractedCriteria.budgets.length > 0) {
      setSelectedBudgets(extractedCriteria.budgets);
    }
    if (extractedCriteria.weather.length > 0) {
      setSelectedWeather(extractedCriteria.weather);
    }
    if (extractedCriteria.behavioral.length > 0) {
      setSelectedBehavioral(extractedCriteria.behavioral);
    }
    if (extractedCriteria.brand) {
      setBrandSearch(extractedCriteria.brand);
    }

    setShowVoiceConfirm(false);
    setExtractedCriteria(null);
    setVoiceTranscription('');
  };

  const loadSavedSearch = (search: SavedSearch) => {
    setSearchQuery(search.city);
    setSelectedCity({ name: search.city, postcode: '', coordinates: search.cityCoordinates });
    setMapCenter({ lat: search.cityCoordinates[1], lng: search.cityCoordinates[0] });
    setSelectedCategories(search.categories);
    setSelectedGenders(search.genders);
    setSelectedSizes(search.sizes);
    setSelectedAges(search.ages);
    setBrandSearch(search.brand);
    setShowSavedSearches(false);
    
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        map.setView([${search.cityCoordinates[1]}, ${search.cityCoordinates[0]}], 13);
        true;
      `);
    }
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const toggleEvent = (e: string) => {
    setSelectedEvents(prev => 
      prev.includes(e) ? prev.filter(x => x !== e) : [...prev, e]
    );
  };

  const toggleGender = (g: string) => {
    setSelectedGenders(prev => 
      prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]
    );
  };

  const toggleSize = (s: string) => {
    setSelectedSizes(prev => 
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
    );
  };

  const toggleAge = (a: string) => {
    setSelectedAges(prev => 
      prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]
    );
  };

  const toggleBudget = (b: string) => {
    setSelectedBudgets(prev => 
      prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b]
    );
  };

  const toggleWeather = (w: string) => {
    setSelectedWeather(prev => 
      prev.includes(w) ? prev.filter(x => x !== w) : [...prev, w]
    );
  };

  const toggleBehavioral = (b: string) => {
    setSelectedBehavioral(prev => 
      prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b]
    );
  };

  const toggleDistance = (d: string) => {
    setSelectedDistances(prev => 
      prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]
    );
  };

  const clearFilters = () => {
    setProductSearch('');
    setSelectedCategories([]);
    setSelectedBudgets([]);
    setSelectedEvents([]);
    setBrandSearch('');
    setSelectedSizes([]);
    setSelectedDistances([]);
    setSelectedBehavioral([]);
    setSelectedWeather([]);
    setSelectedAges([]);
    setSelectedGenders([]);
  };

  // Generate map HTML
  const generateMapHTML = () => {
    const markers = filteredShops.map(shop => ({
      lat: shop.latitude,
      lng: shop.longitude,
      name: shop.name,
      id: shop.id,
      reward: shop.reward_amount,
      category: shop.categories?.[0] || 'Commerce',
    }));

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          html, body { width: 100%; height: 100%; overflow: hidden; }
          #map { width: 100%; height: 100%; background: #F5F7FA; }
          .custom-marker {
            background: #1E88E5;
            border-radius: 50%;
            width: 36px;
            height: 36px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 3px solid #FFFFFF;
            box-shadow: 0 2px 10px rgba(30,136,229,0.4);
          }
          .user-marker {
            background: #10B981;
            border-radius: 50%;
            width: 20px;
            height: 20px;
            border: 4px solid #FFFFFF;
            box-shadow: 0 2px 10px rgba(16,185,129,0.5);
          }
          .custom-marker svg { width: 20px; height: 20px; fill: white; }
          .leaflet-popup-content-wrapper { background: #FFFFFF; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
          .leaflet-popup-content { margin: 0; min-width: 200px; }
          .leaflet-popup-tip { background: #FFFFFF; }
          .popup-content { padding: 12px; color: #1A1A2E; }
          .popup-name { font-size: 16px; font-weight: 600; margin-bottom: 4px; color: #1A1A2E; }
          .popup-category { font-size: 12px; color: #6B7280; margin-bottom: 8px; }
          .popup-reward { display: flex; align-items: center; gap: 4px; color: #1E88E5; font-weight: 600; }
          .popup-button { background: #1E88E5; color: #FFFFFF; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; width: 100%; margin-top: 12px; cursor: pointer; font-size: 14px; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const markers = ${JSON.stringify(markers)};
          const userLoc = ${userLocation ? JSON.stringify(userLocation) : 'null'};
          const center = ${JSON.stringify(mapCenter)};
          
          const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([center.lat, center.lng], 13);
          
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
          
          if (userLoc) {
            const userIcon = L.divIcon({
              className: 'user-marker-wrapper',
              html: '<div class="user-marker"></div>',
              iconSize: [20, 20],
              iconAnchor: [10, 10]
            });
            L.marker([userLoc.lat, userLoc.lng], { icon: userIcon }).addTo(map)
              .bindPopup('<div style="padding:8px;text-align:center;font-weight:500;">Vous êtes ici</div>');
          }
          
          const createIcon = () => {
            return L.divIcon({
              className: 'custom-div-icon',
              html: '<div class="custom-marker"><svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg></div>',
              iconSize: [36, 36],
              iconAnchor: [18, 36],
              popupAnchor: [0, -36]
            });
          };
          
          markers.forEach(m => {
            const marker = L.marker([m.lat, m.lng], { icon: createIcon() }).addTo(map);
            const popupContent = \`
              <div class="popup-content">
                <div class="popup-name">\${m.name}</div>
                <div class="popup-category">\${m.category}</div>
                <div class="popup-reward"><span>Récompense variable</span></div>
                <button class="popup-button" onclick="window.ReactNativeWebView.postMessage('\${m.id}')">Voir la boutique</button>
              </div>
            \`;
            marker.bindPopup(popupContent);
          });
        </script>
      </body>
      </html>
    `;
  };

  const handleMessage = (event: any) => {
    const shopId = event.nativeEvent.data;
    router.push(`/shop/${shopId}`);
  };

  const activeFiltersCount = (productSearch.trim() ? 1 : 0) + selectedCategories.length + selectedBudgets.length + selectedEvents.length + (brandSearch.trim() ? 1 : 0) + selectedSizes.length + selectedDistances.length + selectedBehavioral.length + selectedWeather.length + selectedAges.length + selectedGenders.length;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement de la carte...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {/* Header with wallet */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image 
              source={require('../../assets/images/logo.png')} 
              style={styles.logoMini}
              resizeMode="contain"
            />
            <Text style={styles.headerTitle}>On Street Shopping</Text>
          </View>
          <TouchableOpacity style={styles.walletBadge} onPress={() => router.push('/(tabs)/wallet')}>
            <Ionicons name="wallet" size={16} color={COLORS.primary} />
            <Text style={styles.walletText}>{walletBalance.toFixed(2)}€</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar with Voice Button */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color={COLORS.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Choisissez une ville"
              placeholderTextColor={COLORS.textLight}
              value={searchQuery}
              onChangeText={handleSearchChange}
              onFocus={() => searchQuery.length >= 2 && setShowSuggestions(true)}
            />
            {isSearching && <ActivityIndicator size="small" color={COLORS.primary} />}
          </View>
          
          {/* Voice Button */}
          <TouchableOpacity 
            style={[styles.voiceButton, isRecording && styles.voiceButtonRecording]} 
            onPress={isRecording ? stopRecording : startRecording}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Ionicons name={isRecording ? "stop" : "mic"} size={22} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>

        {/* City Suggestions */}
        {showSuggestions && citySuggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            {citySuggestions.map((city, index) => (
              <TouchableOpacity key={index} style={styles.suggestionItem} onPress={() => selectCity(city)}>
                <Ionicons name="location" size={18} color={COLORS.primary} />
                <View style={styles.suggestionContent}>
                  <Text style={styles.suggestionName}>{city.name}</Text>
                  <Text style={styles.suggestionPostcode}>{city.postcode}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Filters Row */}
        <View style={styles.filtersRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScroll}>
            <TouchableOpacity style={styles.filterChipMain} onPress={() => setShowFilters(true)}>
              <Ionicons name="options" size={16} color={COLORS.primary} />
              <Text style={styles.filterChipMainText}>Critères</Text>
              {activeFiltersCount > 0 && (
                <View style={styles.filterCountBadge}>
                  <Text style={styles.filterCountText}>{activeFiltersCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            
            {savedSearches.length > 0 && (
              <TouchableOpacity style={styles.filterChipMain} onPress={() => setShowSavedSearches(true)}>
                <Ionicons name="bookmark" size={16} color={COLORS.primary} />
                <Text style={styles.filterChipMainText}>Sauvegardées</Text>
              </TouchableOpacity>
            )}
            
            {selectedCategories.map((cat, i) => (
              <TouchableOpacity key={`cat-${i}`} style={styles.filterChipActive} onPress={() => toggleCategory(cat)}>
                <Text style={styles.filterChipActiveText}>{cat}</Text>
                <Ionicons name="close-circle" size={16} color={COLORS.white} />
              </TouchableOpacity>
            ))}
            
            {selectedGenders.map((g, i) => (
              <TouchableOpacity key={`gen-${i}`} style={styles.filterChipActive} onPress={() => toggleGender(g)}>
                <Text style={styles.filterChipActiveText}>{g}</Text>
                <Ionicons name="close-circle" size={16} color={COLORS.white} />
              </TouchableOpacity>
            ))}
            
            {selectedSizes.map((s, i) => (
              <TouchableOpacity key={`size-${i}`} style={styles.filterChipActive} onPress={() => toggleSize(s)}>
                <Text style={styles.filterChipActiveText}>{s}</Text>
                <Ionicons name="close-circle" size={16} color={COLORS.white} />
              </TouchableOpacity>
            ))}
            
            {selectedAges.map((a, i) => (
              <TouchableOpacity key={`age-${i}`} style={styles.filterChipActive} onPress={() => toggleAge(a)}>
                <Text style={styles.filterChipActiveText}>{a}</Text>
                <Ionicons name="close-circle" size={16} color={COLORS.white} />
              </TouchableOpacity>
            ))}
            
            {brandSearch.trim() && (
              <TouchableOpacity style={styles.filterChipActive} onPress={() => setBrandSearch('')}>
                <Text style={styles.filterChipActiveText}>{brandSearch}</Text>
                <Ionicons name="close-circle" size={16} color={COLORS.white} />
              </TouchableOpacity>
            )}
            
            {activeFiltersCount > 0 && (
              <TouchableOpacity style={styles.clearChip} onPress={clearFilters}>
                <Text style={styles.clearChipText}>Effacer</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>

        {/* Map */}
        <View style={styles.mapContainer}>
          {filteredShops.length > 0 || userLocation ? (
            <WebView
              ref={webViewRef}
              source={{ html: generateMapHTML() }}
              style={styles.map}
              onMessage={handleMessage}
              scrollEnabled={false}
              javaScriptEnabled={true}
              domStorageEnabled={true}
            />
          ) : (
            <View style={styles.emptyMap}>
              <Ionicons name="map-outline" size={64} color={COLORS.textLight} />
              <Text style={styles.emptyMapText}>Aucun commerce disponible</Text>
            </View>
          )}
          
          {userLocation && (
            <TouchableOpacity style={styles.gpsButton} onPress={centerOnUser}>
              <Ionicons name="locate" size={24} color={COLORS.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Results count */}
        <View style={styles.resultsBar}>
          <Text style={styles.resultsText}>{filteredShops.length} commerce(s) trouvé(s)</Text>
        </View>

        {/* Voice Confirmation Modal */}
        <Modal visible={showVoiceConfirm} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.voiceConfirmModal}>
              <View style={styles.voiceConfirmHeader}>
                <Ionicons name="mic" size={32} color={COLORS.primary} />
                <Text style={styles.voiceConfirmTitle}>J'ai compris :</Text>
              </View>
              <Text style={styles.transcriptionText}>"{voiceTranscription}"</Text>
              
              {extractedCriteria && (
                <ScrollView style={{ maxHeight: 250 }}>
                  <View style={styles.extractedCriteria}>
                    {extractedCriteria.city && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="location" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Ville : {extractedCriteria.city}</Text>
                      </View>
                    )}
                    {extractedCriteria.categories.length > 0 && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="storefront" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Catégories : {extractedCriteria.categories.join(', ')}</Text>
                      </View>
                    )}
                    {extractedCriteria.events.length > 0 && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="calendar" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Événements : {extractedCriteria.events.join(', ')}</Text>
                      </View>
                    )}
                    {extractedCriteria.genders.length > 0 && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="person" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Genre : {extractedCriteria.genders.join(', ')}</Text>
                      </View>
                    )}
                    {extractedCriteria.sizes.length > 0 && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="resize" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Taille : {extractedCriteria.sizes.join(', ')}</Text>
                      </View>
                    )}
                    {extractedCriteria.ages.length > 0 && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="people" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Âge : {extractedCriteria.ages.join(', ')}</Text>
                      </View>
                    )}
                    {extractedCriteria.budgets.length > 0 && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="cash" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Budget : {extractedCriteria.budgets.join(', ')}</Text>
                      </View>
                    )}
                    {extractedCriteria.weather.length > 0 && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="cloud" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Météo : {extractedCriteria.weather.join(', ')}</Text>
                      </View>
                    )}
                    {extractedCriteria.behavioral.length > 0 && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="walk" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Comportement : {extractedCriteria.behavioral.join(', ')}</Text>
                      </View>
                    )}
                    {extractedCriteria.brand && (
                      <View style={styles.criteriaRow}>
                        <Ionicons name="pricetag" size={18} color={COLORS.primary} />
                        <Text style={styles.criteriaText}>Marque : {extractedCriteria.brand}</Text>
                      </View>
                    )}
                  </View>
                </ScrollView>
              )}
              
              <View style={styles.voiceConfirmButtons}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => setShowVoiceConfirm(false)}>
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.applyButton} onPress={applyVoiceCriteria}>
                  <Text style={styles.applyButtonText}>Appliquer</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Saved Searches Modal */}
        <Modal visible={showSavedSearches} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Recherches sauvegardées</Text>
                <TouchableOpacity onPress={() => setShowSavedSearches(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.savedSearchesList}>
                {savedSearches.map((search) => (
                  <TouchableOpacity key={search.id} style={styles.savedSearchItem} onPress={() => loadSavedSearch(search)}>
                    <View style={styles.savedSearchContent}>
                      <Text style={styles.savedSearchCity}>{search.city}</Text>
                      <Text style={styles.savedSearchCriteria} numberOfLines={1}>
                        {[...search.categories, ...search.genders, ...search.sizes, search.brand].filter(Boolean).join(', ') || 'Tous les critères'}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => removeSearch(search.id)} style={styles.deleteSearchButton}>
                      <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Filters Modal */}
        <Modal visible={showFilters} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Critères</Text>
                <TouchableOpacity onPress={() => setShowFilters(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.filterScroll}>
                {/* 1. Produit (champ libre avec autocomplétion) */}
                <Text style={[styles.filterSectionTitle, { marginTop: 8 }]}>Produit</Text>
                <View style={styles.autocompleteContainer}>
                  <TextInput
                    style={styles.brandInput}
                    placeholder="Quel produit recherchez-vous ?"
                    placeholderTextColor={COLORS.textLight}
                    value={productSearch}
                    onChangeText={handleProductChange}
                  />
                  {showProductSuggestions && productSuggestions.length > 0 && (
                    <View style={styles.autocompleteSuggestions}>
                      {productSuggestions.map((product, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.autocompleteItem}
                          onPress={() => selectProduct(product)}
                        >
                          <Text style={styles.autocompleteText}>{product}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                {/* 2. Catégorie / Sous-catégorie */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'categories' ? null : 'categories')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="storefront" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Catégorie / Sous-catégorie</Text>
                    {selectedCategories.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedCategories.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'categories' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'categories' && (
                  <View style={styles.filterSection}>
                    {Object.entries(SHOP_CATEGORIES).map(([parentCat, subCats]) => (
                      <View key={parentCat}>
                        <TouchableOpacity 
                          style={styles.parentCategoryRow}
                          onPress={() => setExpandedCategory(expandedCategory === parentCat ? null : parentCat)}
                        >
                          <View style={styles.parentCategoryLeft}>
                            <Ionicons name={CATEGORY_ICONS[parentCat] as any || 'storefront'} size={16} color={COLORS.primary} />
                            <Text style={styles.parentCategoryText}>{parentCat}</Text>
                          </View>
                          <Ionicons name={expandedCategory === parentCat ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.textSecondary} />
                        </TouchableOpacity>
                        {expandedCategory === parentCat && (
                          <View style={styles.subCategoriesWrap}>
                            {subCats.map((subCat) => (
                              <TouchableOpacity
                                key={subCat}
                                style={[styles.filterChip, selectedCategories.includes(subCat) && styles.filterChipSelected]}
                                onPress={() => toggleCategory(subCat)}
                              >
                                <Text style={[styles.filterChipText, selectedCategories.includes(subCat) && styles.filterChipTextSelected]}>{subCat}</Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {/* 3. Budget */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'budget' ? null : 'budget')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="cash" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Budget</Text>
                    {selectedBudgets.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedBudgets.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'budget' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'budget' && (
                  <View style={styles.filterChipsRow}>
                    {BUDGETS.map((b) => (
                      <TouchableOpacity key={b} style={[styles.filterChip, selectedBudgets.includes(b) && styles.filterChipSelected]} onPress={() => toggleBudget(b)}>
                        <Text style={[styles.filterChipText, selectedBudgets.includes(b) && styles.filterChipTextSelected]}>{b}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* 4. Événement / Occasion */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'events' ? null : 'events')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="calendar" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Événement / Occasion</Text>
                    {selectedEvents.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedEvents.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'events' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'events' && (
                  <View style={styles.filterChipsRow}>
                    {EVENTS.map((e) => (
                      <TouchableOpacity key={e} style={[styles.filterChip, selectedEvents.includes(e) && styles.filterChipSelected]} onPress={() => toggleEvent(e)}>
                        <Text style={[styles.filterChipText, selectedEvents.includes(e) && styles.filterChipTextSelected]}>{e}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* 5. Marque (champ libre avec autocomplétion) */}
                <Text style={[styles.filterSectionTitle, { marginTop: 16 }]}>Marque</Text>
                <View style={styles.autocompleteContainer}>
                  <TextInput
                    style={styles.brandInput}
                    placeholder="Rechercher une marque..."
                    placeholderTextColor={COLORS.textLight}
                    value={brandSearch}
                    onChangeText={handleBrandChange}
                  />
                  {showBrandSuggestions && brandSuggestions.length > 0 && (
                    <View style={styles.autocompleteSuggestions}>
                      {brandSuggestions.map((brand, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.autocompleteItem}
                          onPress={() => selectBrand(brand)}
                        >
                          <Text style={styles.autocompleteText}>{brand}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                {/* 6. Taille */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'size' ? null : 'size')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="resize" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Taille</Text>
                    {selectedSizes.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedSizes.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'size' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'size' && (
                  <View style={styles.filterChipsRow}>
                    {SIZES.map((s) => (
                      <TouchableOpacity key={s} style={[styles.filterChip, selectedSizes.includes(s) && styles.filterChipSelected]} onPress={() => toggleSize(s)}>
                        <Text style={[styles.filterChipText, selectedSizes.includes(s) && styles.filterChipTextSelected]}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* 7. Distance */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'distance' ? null : 'distance')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="navigate" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Distance</Text>
                    {selectedDistances.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedDistances.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'distance' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'distance' && (
                  <View style={styles.filterChipsRow}>
                    {DISTANCES.map((d) => (
                      <TouchableOpacity key={d} style={[styles.filterChip, selectedDistances.includes(d) && styles.filterChipSelected]} onPress={() => toggleDistance(d)}>
                        <Text style={[styles.filterChipText, selectedDistances.includes(d) && styles.filterChipTextSelected]}>{d}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* 8. Comportement */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'behavioral' ? null : 'behavioral')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="walk" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Comportement</Text>
                    {selectedBehavioral.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedBehavioral.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'behavioral' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'behavioral' && (
                  <View style={styles.filterChipsRow}>
                    {BEHAVIORAL.map((b) => (
                      <TouchableOpacity key={b} style={[styles.filterChip, selectedBehavioral.includes(b) && styles.filterChipSelected]} onPress={() => toggleBehavioral(b)}>
                        <Text style={[styles.filterChipText, selectedBehavioral.includes(b) && styles.filterChipTextSelected]}>{b}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* 9. Météo */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'weather' ? null : 'weather')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="cloud" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Météo</Text>
                    {selectedWeather.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedWeather.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'weather' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'weather' && (
                  <View style={styles.filterChipsRow}>
                    {WEATHER.map((w) => (
                      <TouchableOpacity key={w} style={[styles.filterChip, selectedWeather.includes(w) && styles.filterChipSelected]} onPress={() => toggleWeather(w)}>
                        <Text style={[styles.filterChipText, selectedWeather.includes(w) && styles.filterChipTextSelected]}>{w}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* 10. Âge */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'age' ? null : 'age')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="people" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Âge</Text>
                    {selectedAges.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedAges.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'age' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'age' && (
                  <View style={styles.filterChipsRow}>
                    {AGES.map((a) => (
                      <TouchableOpacity key={a} style={[styles.filterChip, selectedAges.includes(a) && styles.filterChipSelected]} onPress={() => toggleAge(a)}>
                        <Text style={[styles.filterChipText, selectedAges.includes(a) && styles.filterChipTextSelected]}>{a}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* 11. Genre */}
                <TouchableOpacity 
                  style={styles.filterSectionHeader}
                  onPress={() => setExpandedFilter(expandedFilter === 'gender' ? null : 'gender')}
                >
                  <View style={styles.filterSectionLeft}>
                    <Ionicons name="person" size={18} color={COLORS.primary} />
                    <Text style={styles.filterSectionTitle}>Genre</Text>
                    {selectedGenders.length > 0 && <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{selectedGenders.length}</Text></View>}
                  </View>
                  <Ionicons name={expandedFilter === 'gender' ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
                {expandedFilter === 'gender' && (
                  <View style={styles.filterChipsRow}>
                    {GENDERS.map((g) => (
                      <TouchableOpacity key={g} style={[styles.filterChip, selectedGenders.includes(g) && styles.filterChipSelected]} onPress={() => toggleGender(g)}>
                        <Text style={[styles.filterChipText, selectedGenders.includes(g) && styles.filterChipTextSelected]}>{g}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity style={styles.clearFilterButton} onPress={clearFilters}>
                  <Text style={styles.clearFilterButtonText}>Réinitialiser</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.applyFilterButton} onPress={handleApplyFilters}>
                  <Text style={styles.applyFilterButtonText}>Appliquer ({filteredShops.length})</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: COLORS.textSecondary, marginTop: 16, fontSize: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoMini: { width: 32, height: 32, borderRadius: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  walletBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.backgroundSecondary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  walletText: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },
  searchContainer: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 10, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  searchInputContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, paddingHorizontal: 12, gap: 8 },
  searchInput: { flex: 1, height: 44, fontSize: 15, color: COLORS.text },
  voiceButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  voiceButtonRecording: { backgroundColor: '#EF4444' },
  suggestionsContainer: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, maxHeight: 200 },
  suggestionItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight, gap: 10 },
  suggestionContent: { flex: 1 },
  suggestionName: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
  suggestionPostcode: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  filtersRow: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  filtersScroll: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterChipMain: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.backgroundSecondary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginRight: 8, gap: 6 },
  filterChipMainText: { fontSize: 13, color: COLORS.primary, fontWeight: '500' },
  filterCountBadge: { backgroundColor: COLORS.primary, width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  filterCountText: { fontSize: 10, color: COLORS.white, fontWeight: '600' },
  filterChipActive: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginRight: 8, gap: 6 },
  filterChipActiveText: { fontSize: 13, color: COLORS.white, fontWeight: '500' },
  clearChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: COLORS.error },
  clearChipText: { fontSize: 13, color: COLORS.error, fontWeight: '500' },
  mapContainer: { flex: 1, position: 'relative' },
  map: { flex: 1 },
  emptyMap: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.backgroundSecondary },
  emptyMapText: { fontSize: 16, color: COLORS.textSecondary, marginTop: 16 },
  gpsButton: { position: 'absolute', bottom: 16, right: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', ...SHADOWS.medium },
  resultsBar: { backgroundColor: COLORS.white, paddingVertical: 10, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: COLORS.border },
  resultsText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 20, fontWeight: '600', color: COLORS.text },
  voiceConfirmModal: { backgroundColor: COLORS.white, marginHorizontal: 20, borderRadius: 20, padding: 24, alignSelf: 'center', marginTop: 'auto', marginBottom: 'auto', width: width - 40 },
  voiceConfirmHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  voiceConfirmTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  transcriptionText: { fontSize: 16, color: COLORS.textSecondary, fontStyle: 'italic', marginBottom: 20, lineHeight: 24 },
  extractedCriteria: { backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, padding: 16, marginBottom: 20 },
  criteriaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  criteriaText: { fontSize: 14, color: COLORS.text },
  voiceConfirmButtons: { flexDirection: 'row', gap: 12 },
  cancelButton: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.backgroundSecondary, alignItems: 'center' },
  cancelButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  applyButton: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  applyButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.white },
  savedSearchesList: { maxHeight: 400 },
  savedSearchItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  savedSearchContent: { flex: 1 },
  savedSearchCity: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  savedSearchCriteria: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  deleteSearchButton: { padding: 8 },
  filterScroll: { maxHeight: 450, paddingHorizontal: 16 },
  filterSection: { paddingBottom: 8 },
  filterSectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  filterSectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  filterSectionTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  filterBadge: { backgroundColor: COLORS.primary, minWidth: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6 },
  filterBadgeText: { fontSize: 11, color: COLORS.white, fontWeight: '600' },
  parentCategoryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, paddingLeft: 28, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  parentCategoryLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  parentCategoryText: { fontSize: 14, fontWeight: '500', color: COLORS.text },
  subCategoriesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 10, paddingLeft: 36 },
  filterChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 12, paddingHorizontal: 10 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.backgroundSecondary, borderWidth: 1, borderColor: COLORS.border },
  filterChipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipText: { fontSize: 13, color: COLORS.text },
  filterChipTextSelected: { color: COLORS.white, fontWeight: '500' },
  brandInput: { backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, padding: 14, fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border },
  autocompleteContainer: { position: 'relative', marginBottom: 16, zIndex: 100 },
  autocompleteSuggestions: { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, maxHeight: 200, ...SHADOWS.medium, zIndex: 1000 },
  autocompleteItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  autocompleteText: { fontSize: 15, color: COLORS.text },
  modalFooter: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  clearFilterButton: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.backgroundSecondary, alignItems: 'center' },
  clearFilterButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  applyFilterButton: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  applyFilterButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.white },
});
