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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { shopAPI, walletAPI } from '../../lib/api';
import { useAuthStore } from '../../lib/authStore';
import { COLORS, SHADOWS } from '../../lib/theme';
import { SHOP_CATEGORIES, CATEGORY_ICONS, GENDERS, SIZES, AGES } from '../../lib/categories';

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

const { width, height } = Dimensions.get('window');

export default function MapScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [shops, setShops] = useState<Shop[]>([]);
  const [filteredShops, setFilteredShops] = useState<Shop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const webViewRef = useRef<WebView>(null);
  
  // Location state
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [mapCenter, setMapCenter] = useState<{lat: number, lng: number}>({lat: 48.8566, lng: 2.3522});
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [citySuggestions, setCitySuggestions] = useState<CitySuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedAges, setSelectedAges] = useState<string[]>([]);
  const [brandSearch, setBrandSearch] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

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

  // Apply filters
  useEffect(() => {
    let filtered = [...shops];
    
    // Filter by categories
    if (selectedCategories.length > 0) {
      filtered = filtered.filter(shop => 
        shop.categories?.some(cat => selectedCategories.includes(cat))
      );
    }
    
    // Filter by genders
    if (selectedGenders.length > 0) {
      filtered = filtered.filter(shop => 
        shop.genders?.some(g => selectedGenders.includes(g))
      );
    }
    
    // Filter by sizes
    if (selectedSizes.length > 0) {
      filtered = filtered.filter(shop => 
        shop.sizes?.some(s => selectedSizes.includes(s))
      );
    }
    
    // Filter by ages
    if (selectedAges.length > 0) {
      filtered = filtered.filter(shop => 
        shop.ages?.some(a => selectedAges.includes(a))
      );
    }
    
    // Filter by brand
    if (brandSearch.trim()) {
      const searchLower = brandSearch.toLowerCase();
      filtered = filtered.filter(shop => 
        shop.brands?.some(b => b.toLowerCase().includes(searchLower))
      );
    }
    
    setFilteredShops(filtered);
  }, [shops, selectedCategories, selectedGenders, selectedSizes, selectedAges, brandSearch]);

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

  const selectCity = (city: CitySuggestion) => {
    setSearchQuery(city.name);
    setMapCenter({ lat: city.coordinates[1], lng: city.coordinates[0] });
    setShowSuggestions(false);
    setCitySuggestions([]);
    Keyboard.dismiss();
    
    // Update map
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

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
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

  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedGenders([]);
    setSelectedSizes([]);
    setSelectedAges([]);
    setBrandSearch('');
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
          
          // User location marker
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
                <div class="popup-reward"><span>+\${m.reward.toFixed(2)}€ par visite</span></div>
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

  const activeFiltersCount = selectedCategories.length + selectedGenders.length + selectedSizes.length + selectedAges.length + (brandSearch.trim() ? 1 : 0);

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
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Header with wallet */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.logoMini}>
              <Ionicons name="walk" size={20} color={COLORS.white} />
            </View>
            <Text style={styles.headerTitle}>On Street Shopping</Text>
          </View>
          <TouchableOpacity style={styles.walletBadge} onPress={() => router.push('/(tabs)/wallet')}>
            <Ionicons name="wallet" size={16} color={COLORS.primary} />
            <Text style={styles.walletText}>{walletBalance.toFixed(2)}€</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color={COLORS.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Où voulez-vous faire du shopping ?"
              placeholderTextColor={COLORS.textLight}
              value={searchQuery}
              onChangeText={handleSearchChange}
              onFocus={() => searchQuery.length >= 2 && setShowSuggestions(true)}
            />
            {isSearching && <ActivityIndicator size="small" color={COLORS.primary} />}
          </View>
          
          <TouchableOpacity 
            style={[styles.filterButton, activeFiltersCount > 0 && styles.filterButtonActive]} 
            onPress={() => setShowFilters(true)}
          >
            <Ionicons name="options" size={20} color={activeFiltersCount > 0 ? COLORS.white : COLORS.primary} />
            {activeFiltersCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* City Suggestions */}
        {showSuggestions && citySuggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            {citySuggestions.map((city, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionItem}
                onPress={() => selectCity(city)}
              >
                <Ionicons name="location" size={18} color={COLORS.primary} />
                <View style={styles.suggestionContent}>
                  <Text style={styles.suggestionName}>{city.name}</Text>
                  <Text style={styles.suggestionPostcode}>{city.postcode}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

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
          
          {/* GPS Button */}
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

        {/* Filter Modal */}
        <Modal visible={showFilters} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Filtres</Text>
                <TouchableOpacity onPress={() => setShowFilters(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.filterScroll}>
                {/* Categories */}
                <Text style={styles.filterSectionTitle}>Catégories</Text>
                {Object.entries(SHOP_CATEGORIES).map(([parentCat, subCats]) => (
                  <View key={parentCat}>
                    <TouchableOpacity 
                      style={styles.parentCategoryRow}
                      onPress={() => setExpandedCategory(expandedCategory === parentCat ? null : parentCat)}
                    >
                      <View style={styles.parentCategoryLeft}>
                        <Ionicons name={CATEGORY_ICONS[parentCat] as any || 'storefront'} size={18} color={COLORS.primary} />
                        <Text style={styles.parentCategoryText}>{parentCat}</Text>
                      </View>
                      <Ionicons 
                        name={expandedCategory === parentCat ? 'chevron-up' : 'chevron-down'} 
                        size={18} 
                        color={COLORS.textSecondary} 
                      />
                    </TouchableOpacity>
                    {expandedCategory === parentCat && (
                      <View style={styles.subCategoriesWrap}>
                        {subCats.map((subCat) => (
                          <TouchableOpacity
                            key={subCat}
                            style={[styles.filterChip, selectedCategories.includes(subCat) && styles.filterChipActive]}
                            onPress={() => toggleCategory(subCat)}
                          >
                            <Text style={[styles.filterChipText, selectedCategories.includes(subCat) && styles.filterChipTextActive]}>
                              {subCat}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                ))}

                {/* Genre */}
                <Text style={styles.filterSectionTitle}>Genre</Text>
                <View style={styles.filterChipsRow}>
                  {GENDERS.map((g) => (
                    <TouchableOpacity
                      key={g}
                      style={[styles.filterChip, selectedGenders.includes(g) && styles.filterChipActive]}
                      onPress={() => toggleGender(g)}
                    >
                      <Text style={[styles.filterChipText, selectedGenders.includes(g) && styles.filterChipTextActive]}>{g}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Taille */}
                <Text style={styles.filterSectionTitle}>Taille</Text>
                <View style={styles.filterChipsRow}>
                  {SIZES.map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.filterChip, selectedSizes.includes(s) && styles.filterChipActive]}
                      onPress={() => toggleSize(s)}
                    >
                      <Text style={[styles.filterChipText, selectedSizes.includes(s) && styles.filterChipTextActive]}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Âge */}
                <Text style={styles.filterSectionTitle}>Âge</Text>
                <View style={styles.filterChipsRow}>
                  {AGES.map((a) => (
                    <TouchableOpacity
                      key={a}
                      style={[styles.filterChip, selectedAges.includes(a) && styles.filterChipActive]}
                      onPress={() => toggleAge(a)}
                    >
                      <Text style={[styles.filterChipText, selectedAges.includes(a) && styles.filterChipTextActive]}>{a}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Marque */}
                <Text style={styles.filterSectionTitle}>Marque</Text>
                <TextInput
                  style={styles.brandInput}
                  placeholder="Rechercher une marque..."
                  placeholderTextColor={COLORS.textLight}
                  value={brandSearch}
                  onChangeText={setBrandSearch}
                />
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
                  <Text style={styles.clearButtonText}>Réinitialiser</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.applyButton} onPress={() => setShowFilters(false)}>
                  <Text style={styles.applyButtonText}>Appliquer ({filteredShops.length})</Text>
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
  logoMini: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  walletBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.backgroundSecondary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  walletText: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },
  searchContainer: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 10, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  searchInputContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, paddingHorizontal: 12, gap: 8 },
  searchInput: { flex: 1, height: 44, fontSize: 15, color: COLORS.text },
  filterButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center' },
  filterButtonActive: { backgroundColor: COLORS.primary },
  filterBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: COLORS.error, width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  filterBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: '600' },
  suggestionsContainer: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, maxHeight: 200 },
  suggestionItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight, gap: 10 },
  suggestionContent: { flex: 1 },
  suggestionName: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
  suggestionPostcode: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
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
  filterScroll: { maxHeight: 450, paddingHorizontal: 16 },
  filterSectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginTop: 20, marginBottom: 12 },
  parentCategoryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  parentCategoryLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  parentCategoryText: { fontSize: 15, fontWeight: '500', color: COLORS.text },
  subCategoriesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 12, paddingLeft: 28 },
  filterChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.backgroundSecondary, borderWidth: 1, borderColor: COLORS.border },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipText: { fontSize: 13, color: COLORS.text },
  filterChipTextActive: { color: COLORS.white, fontWeight: '500' },
  brandInput: { backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, padding: 14, fontSize: 15, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border },
  modalFooter: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  clearButton: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.backgroundSecondary, alignItems: 'center' },
  clearButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  applyButton: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  applyButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.white },
});
