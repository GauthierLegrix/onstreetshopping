import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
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
  SIZE_GROUPS,
  CRITERIA_ICONS
} from '../../lib/categories';
import * as ImagePicker from 'expo-image-picker';

const DAYS = [
  { key: 'monday', label: 'Lundi' },
  { key: 'tuesday', label: 'Mardi' },
  { key: 'wednesday', label: 'Mercredi' },
  { key: 'thursday', label: 'Jeudi' },
  { key: 'friday', label: 'Vendredi' },
  { key: 'saturday', label: 'Samedi' },
  { key: 'sunday', label: 'Dimanche' },
];

const TIME_OPTIONS = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30',
  '22:00', '22:30', '23:00', '23:30',
];

interface AddressSuggestion {
  label: string;
  city: string;
  postcode: string;
  coordinates: [number, number];
}

export default function ShopConfigScreen() {
  const router = useRouter();
  const [shop, setShop] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(48.8566);
  const [longitude, setLongitude] = useState(2.3522);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [products, setProducts] = useState('');  // Produit (champ libre)
  const [selectedBudgets, setSelectedBudgets] = useState<string[]>([]);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [brands, setBrands] = useState('');  // Marque (champ libre)
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedDistances, setSelectedDistances] = useState<string[]>([]);
  const [selectedBehavioral, setSelectedBehavioral] = useState<string[]>([]);
  const [selectedWeather, setSelectedWeather] = useState<string[]>([]);
  const [selectedAges, setSelectedAges] = useState<string[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
  const [promos, setPromos] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dailyVisitorLimit, setDailyVisitorLimit] = useState('');
  const [storefrontPhoto, setStorefrontPhoto] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [openingHours, setOpeningHours] = useState<Record<string, { open: string; close: string } | null>>({
    monday: { open: '09:00', close: '18:00' },
    tuesday: { open: '09:00', close: '18:00' },
    wednesday: { open: '09:00', close: '18:00' },
    thursday: { open: '09:00', close: '18:00' },
    friday: { open: '09:00', close: '18:00' },
    saturday: { open: '09:00', close: '18:00' },
    sunday: null,
  });
  const [isDeleting, setIsDeleting] = useState(false);

  // Address autocomplete
  const [addressSuggestions, setAddressSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Time picker
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedTimeType, setSelectedTimeType] = useState<'open' | 'close'>('open');

  // Category picker
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Multi-select picker
  const [showMultiPicker, setShowMultiPicker] = useState<'event' | 'gender' | 'size' | 'age' | 'budget' | 'weather' | 'behavioral' | 'distance' | null>(null);

  useEffect(() => {
    const fetchShop = async () => {
      try {
        const data = await businessAPI.getMyShop();
        setShop(data);
        setName(data.name || '');
        setDescription(data.description || '');
        setAddress(data.address || '');
        setLatitude(data.latitude || 48.8566);
        setLongitude(data.longitude || 2.3522);
        setSelectedCategories(data.categories || []);
        setProducts((data.products || []).join(', '));
        setSelectedBudgets(data.budgets || []);
        setSelectedEvents(data.events || []);
        setBrands((data.brands || []).join(', '));
        setSelectedSizes(data.sizes || []);
        setSelectedDistances(data.distances || []);
        setSelectedBehavioral(data.behavioral || []);
        setSelectedWeather(data.weather || []);
        setSelectedAges(data.ages || []);
        setSelectedGenders(data.genders || []);
        setPromos((data.promos || []).join('\n'));
        setPhone(data.phone || '');
        setEmail(data.email || '');
        setDailyVisitorLimit(data.daily_visitor_limit ? String(data.daily_visitor_limit) : '');
        setStorefrontPhoto(data.storefront_photo || null);
        if (data.opening_hours) {
          setOpeningHours(data.opening_hours);
        }
        
        // Debug log for coordinates
        console.log('Shop loaded - Coordinates:', {
          latitude: data.latitude,
          longitude: data.longitude,
          hasCoords: !!(data.latitude && data.longitude)
        });
      } catch (error) {
        console.error('Error fetching shop:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchShop();
  }, []);

  // Listen for map marker position updates from iframe
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'location') {
        setLatitude(event.data.lat);
        setLongitude(event.data.lng);
        console.log('Position updated from map:', event.data.lat, event.data.lng);
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Address search with French government API
  const searchAddress = useCallback(async (query: string) => {
    if (query.length < 3) {
      setAddressSuggestions([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(query)}&limit=5`
      );
      const data = await response.json();
      
      const suggestions: AddressSuggestion[] = data.features.map((feature: any) => ({
        label: feature.properties.label,
        city: feature.properties.city,
        postcode: feature.properties.postcode,
        coordinates: feature.geometry.coordinates,
      }));
      
      setAddressSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
    } catch (error) {
      console.error('Address search error:', error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleAddressChange = (text: string) => {
    setAddress(text);
    searchAddress(text);
  };

  const selectAddress = (suggestion: AddressSuggestion) => {
    setAddress(suggestion.label);
    setLongitude(suggestion.coordinates[0]);
    setLatitude(suggestion.coordinates[1]);
    setShowSuggestions(false);
    setAddressSuggestions([]);
  };

  const toggleDayOpen = (day: string) => {
    setOpeningHours(prev => ({
      ...prev,
      [day]: prev[day] ? null : { open: '09:00', close: '18:00' }
    }));
  };

  const openTimePicker = (day: string, type: 'open' | 'close') => {
    setSelectedDay(day);
    setSelectedTimeType(type);
    setShowTimePicker(true);
  };

  const selectTime = (time: string) => {
    if (selectedDay) {
      setOpeningHours(prev => ({
        ...prev,
        [selectedDay]: {
          ...prev[selectedDay]!,
          [selectedTimeType]: time
        }
      }));
    }
    setShowTimePicker(false);
  };

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const toggleEvent = (event: string) => {
    setSelectedEvents(prev => 
      prev.includes(event) 
        ? prev.filter(e => e !== event)
        : [...prev, event]
    );
  };

  const toggleGender = (gender: string) => {
    setSelectedGenders(prev => 
      prev.includes(gender) 
        ? prev.filter(g => g !== gender)
        : [...prev, gender]
    );
  };

  const toggleSize = (size: string) => {
    setSelectedSizes(prev => 
      prev.includes(size) 
        ? prev.filter(s => s !== size)
        : [...prev, size]
    );
  };

  const toggleAge = (age: string) => {
    setSelectedAges(prev => 
      prev.includes(age) 
        ? prev.filter(a => a !== age)
        : [...prev, age]
    );
  };

  const toggleBudget = (budget: string) => {
    setSelectedBudgets(prev => 
      prev.includes(budget) 
        ? prev.filter(b => b !== budget)
        : [...prev, budget]
    );
  };

  const toggleWeather = (weather: string) => {
    setSelectedWeather(prev => 
      prev.includes(weather) 
        ? prev.filter(w => w !== weather)
        : [...prev, weather]
    );
  };

  const toggleDistance = (distance: string) => {
    setSelectedDistances(prev => 
      prev.includes(distance) 
        ? prev.filter(d => d !== distance)
        : [...prev, distance]
    );
  };

  const toggleBehavioral = (behavioral: string) => {
    setSelectedBehavioral(prev => 
      prev.includes(behavioral) 
        ? prev.filter(b => b !== behavioral)
        : [...prev, behavioral]
    );
  };

  const pickImage = async () => {
    // Request permissions
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', 'Nous avons besoin de votre permission pour accéder à la galerie.');
      return;
    }

    // Pick image
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      uploadPhoto(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    // Request camera permissions
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', 'Nous avons besoin de votre permission pour accéder à la caméra.');
      return;
    }

    // Take photo
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      uploadPhoto(result.assets[0]);
    }
  };

  const uploadPhoto = async (asset: ImagePicker.ImagePickerAsset) => {
    setIsUploadingPhoto(true);
    try {
      const uri = asset.uri;
      const filename = uri.split('/').pop() || 'photo.jpg';
      const type = asset.mimeType || 'image/jpeg';

      const formData = new FormData();
      formData.append('file', {
        uri,
        name: filename,
        type,
      } as any);

      const response = await businessAPI.uploadPhoto({
        uri,
        name: filename,
        type,
      });

      if (response.photo_url) {
        setStorefrontPhoto(response.photo_url);
        Alert.alert('Succès', 'Photo téléchargée avec succès !');
      }
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Erreur lors du téléchargement';
      Alert.alert('Erreur', message);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const showPhotoOptions = () => {
    Alert.alert(
      'Ajouter une photo',
      'Comment souhaitez-vous ajouter une photo ?',
      [
        { text: 'Prendre une photo', onPress: takePhoto },
        { text: 'Choisir dans la galerie', onPress: pickImage },
        { text: 'Annuler', style: 'cancel' },
      ]
    );
  };

  const handleSave = async () => {
    if (!name || !address) {
      Alert.alert('Erreur', 'Le nom et l\'adresse sont obligatoires');
      return;
    }

    setIsSaving(true);
    try {
      await businessAPI.updateMyShop({
        name,
        description,
        address,
        latitude,
        longitude,
        products: products.split(',').map(p => p.trim()).filter(p => p),
        categories: selectedCategories,
        budgets: selectedBudgets,
        events: selectedEvents,
        brands: brands.split(',').map(b => b.trim()).filter(b => b),
        sizes: selectedSizes,
        distances: selectedDistances,
        behavioral: selectedBehavioral,
        weather: selectedWeather,
        ages: selectedAges,
        genders: selectedGenders,
        promos: promos.split('\n').map(p => p.trim()).filter(p => p),
        phone,
        email,
        opening_hours: openingHours,
        daily_visitor_limit: dailyVisitorLimit ? parseInt(dailyVisitorLimit) : 0,
      });
      Alert.alert('Succès', 'Les informations ont été enregistrées', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder les modifications');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    const confirmDelete = async () => {
      setIsDeleting(true);
      try {
        const token = await require('../../lib/authStore').useAuthStore.getState().token;
        const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/business/my-shop`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          // Logout the user
          await require('../../lib/authStore').useAuthStore.getState().logout();
          if (Platform.OS === 'web') {
            window.location.href = '/';
          } else {
            router.replace('/');
          }
        } else {
          const error = await response.json();
          Alert.alert('Erreur', error.detail || 'Impossible de supprimer le commerce');
        }
      } catch (error) {
        Alert.alert('Erreur', 'Impossible de supprimer le commerce');
      } finally {
        setIsDeleting(false);
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        'ATTENTION: Cette action est irréversible !\n\n' +
        'Voulez-vous vraiment supprimer votre commerce et votre compte ?\n' +
        'Toutes vos données seront définitivement effacées.'
      );
      if (confirmed) {
        confirmDelete();
      }
    } else {
      Alert.alert(
        'Supprimer le commerce',
        'ATTENTION: Cette action est irréversible !\n\nVoulez-vous vraiment supprimer votre commerce et votre compte ? Toutes vos données seront définitivement effacées.',
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Supprimer', style: 'destructive', onPress: confirmDelete },
        ]
      );
    }
  };

  const renderMultiSelectButton = (
    label: string, 
    selected: string[], 
    onPress: () => void
  ) => (
    <TouchableOpacity style={styles.multiSelectButton} onPress={onPress}>
      <View style={styles.multiSelectContent}>
        <Text style={styles.multiSelectLabel}>{label}</Text>
        <Text style={styles.multiSelectValue} numberOfLines={1}>
          {selected.length > 0 ? selected.join(', ') : 'Aucune sélection'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Configurer ma boutique</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Photo Section */}
          <Text style={styles.sectionTitle}>Photo de la boutique</Text>
          
          <View style={styles.photoSection}>
            {storefrontPhoto ? (
              <View style={styles.photoContainer}>
                <Image 
                  source={{ uri: `${process.env.EXPO_PUBLIC_BACKEND_URL || ''}${storefrontPhoto}` }} 
                  style={styles.storefrontPhoto}
                  resizeMode="cover"
                />
                <TouchableOpacity 
                  style={styles.changePhotoButton} 
                  onPress={showPhotoOptions}
                  disabled={isUploadingPhoto}
                >
                  {isUploadingPhoto ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <>
                      <Ionicons name="camera" size={16} color={COLORS.white} />
                      <Text style={styles.changePhotoText}>Modifier</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity 
                style={styles.addPhotoButton} 
                onPress={showPhotoOptions}
                disabled={isUploadingPhoto}
              >
                {isUploadingPhoto ? (
                  <ActivityIndicator size="large" color={COLORS.primary} />
                ) : (
                  <>
                    <Ionicons name="camera" size={40} color={COLORS.primary} />
                    <Text style={styles.addPhotoText}>Ajouter une photo</Text>
                    <Text style={styles.addPhotoHint}>Photo de votre vitrine ou devanture</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.sectionTitle}>Informations générales</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nom du commerce *</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Ex: Boulangerie du Coin" placeholderTextColor={COLORS.textLight} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Adresse * (avec auto-complétion)</Text>
            <View style={styles.addressContainer}>
              <TextInput 
                style={styles.input} 
                value={address} 
                onChangeText={handleAddressChange} 
                placeholder="Commencez à taper votre adresse..." 
                placeholderTextColor={COLORS.textLight}
                onFocus={() => address.length >= 3 && setShowSuggestions(true)}
              />
              {isSearching && (
                <ActivityIndicator size="small" color={COLORS.primary} style={styles.searchIndicator} />
              )}
            </View>
            {showSuggestions && addressSuggestions.length > 0 && (
              <View style={styles.suggestionsContainer}>
                {addressSuggestions.map((suggestion, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.suggestionItem}
                    onPress={() => selectAddress(suggestion)}
                  >
                    <Ionicons name="location" size={18} color={COLORS.primary} />
                    <View style={styles.suggestionContent}>
                      <Text style={styles.suggestionLabel}>{suggestion.label}</Text>
                      <Text style={styles.suggestionCity}>{suggestion.postcode} {suggestion.city}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Carte interactive pour positionner le commerce */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Position sur la carte</Text>
            <Text style={styles.hint}>Cliquez sur la carte pour positionner votre commerce ou ajustez les coordonnées ci-dessous</Text>
            
            <View style={styles.mapPickerContainer}>
              {Platform.OS === 'web' ? (
                <iframe
                  id="location-picker-map"
                  src={`data:text/html,${encodeURIComponent(`
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    body { margin: 0; padding: 0; }
    #map { width: 100%; height: 250px; }
    .info-box { 
      position: absolute; 
      bottom: 10px; 
      left: 10px; 
      background: white; 
      padding: 8px 12px; 
      border-radius: 8px; 
      font-family: system-ui; 
      font-size: 12px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.2);
      z-index: 1000;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="info-box">📍 Cliquez pour déplacer le marqueur</div>
  <script>
    var lat = ${latitude || 48.5734};
    var lng = ${longitude || 7.7521};
    var map = L.map('map').setView([lat, lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(map);
    var marker = L.marker([lat, lng], {draggable: true}).addTo(map);
    marker.on('dragend', function(e) {
      var pos = marker.getLatLng();
      window.parent.postMessage({type: 'location', lat: pos.lat, lng: pos.lng}, '*');
    });
    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      window.parent.postMessage({type: 'location', lat: e.latlng.lat, lng: e.latlng.lng}, '*');
    });
  </script>
</body>
</html>
                  `)}`}
                  style={{
                    width: '100%',
                    height: 250,
                    border: 'none',
                    borderRadius: 12,
                  }}
                  title="Sélecteur de position"
                  onLoad={() => {
                    // Listen for messages from the iframe
                    const handleMessage = (event: MessageEvent) => {
                      if (event.data && event.data.type === 'location') {
                        setLatitude(event.data.lat);
                        setLongitude(event.data.lng);
                      }
                    };
                    window.addEventListener('message', handleMessage);
                  }}
                />
              ) : (
                <View style={styles.miniMapPlaceholder}>
                  <Ionicons name="map" size={40} color={COLORS.primary} />
                  <Text style={styles.miniMapText}>Carte disponible sur web</Text>
                </View>
              )}
            </View>
          </View>

          {/* Coordonnées GPS éditables */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Coordonnées GPS</Text>
            <View style={styles.coordsEditRow}>
              <View style={styles.coordsEditField}>
                <Text style={styles.coordsLabel}>Latitude</Text>
                <TextInput
                  style={styles.coordsInput}
                  value={latitude ? latitude.toString() : ''}
                  onChangeText={(text) => {
                    const val = parseFloat(text);
                    if (!isNaN(val)) setLatitude(val);
                  }}
                  keyboardType="decimal-pad"
                  placeholder="48.5734"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>
              <View style={styles.coordsEditField}>
                <Text style={styles.coordsLabel}>Longitude</Text>
                <TextInput
                  style={styles.coordsInput}
                  value={longitude ? longitude.toString() : ''}
                  onChangeText={(text) => {
                    const val = parseFloat(text);
                    if (!isNaN(val)) setLongitude(val);
                  }}
                  keyboardType="decimal-pad"
                  placeholder="7.7521"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>
            </View>
            {(latitude && longitude && latitude !== 48.8566 && longitude !== 2.3522) ? (
              <View style={styles.coordsStatusSuccess}>
                <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                <Text style={styles.coordsStatusText}>Votre commerce apparaîtra sur la carte</Text>
              </View>
            ) : (
              <View style={styles.coordsStatusWarning}>
                <Ionicons name="warning" size={16} color={COLORS.warning} />
                <Text style={styles.coordsStatusTextWarning}>Définissez une position pour apparaître sur la carte</Text>
              </View>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput style={[styles.input, styles.textArea]} value={description} onChangeText={setDescription} placeholder="Décrivez votre commerce..." placeholderTextColor={COLORS.textLight} multiline numberOfLines={4} />
          </View>

          <Text style={styles.sectionTitle}>Critères de ciblage</Text>

          {/* 1. Produit (champ libre) */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Produits (séparés par des virgules)</Text>
            <TextInput 
              style={styles.input} 
              value={products} 
              onChangeText={setProducts} 
              placeholder="Ex: Robe, Sac à main, Chaussures de sport..." 
              placeholderTextColor={COLORS.textLight} 
            />
          </View>

          {/* 2. Catégorie / Sous-catégorie */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Catégories</Text>
            <TouchableOpacity style={styles.multiSelectButton} onPress={() => setShowCategoryPicker(true)}>
              <View style={styles.multiSelectContent}>
                <Text style={styles.multiSelectValue} numberOfLines={2}>
                  {selectedCategories.length > 0 ? selectedCategories.join(', ') : 'Sélectionner les catégories'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
            {selectedCategories.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedCategories.map((cat, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{cat}</Text>
                    <TouchableOpacity onPress={() => toggleCategory(cat)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 3. Budget */}
          <View style={styles.inputGroup}>
            {renderMultiSelectButton('Budget', selectedBudgets, () => setShowMultiPicker('budget'))}
            {selectedBudgets.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedBudgets.map((b, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{b}</Text>
                    <TouchableOpacity onPress={() => toggleBudget(b)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 4. Événement / Occasion */}
          <View style={styles.inputGroup}>
            {renderMultiSelectButton('Événement / Occasion', selectedEvents, () => setShowMultiPicker('event'))}
            {selectedEvents.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedEvents.map((e, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{e}</Text>
                    <TouchableOpacity onPress={() => toggleEvent(e)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 5. Marque (champ libre) */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Marques (séparées par des virgules)</Text>
            <TextInput 
              style={styles.input} 
              value={brands} 
              onChangeText={setBrands} 
              placeholder="Ex: Nike, Adidas, Zara..." 
              placeholderTextColor={COLORS.textLight} 
            />
          </View>

          {/* 6. Taille */}
          <View style={styles.inputGroup}>
            {renderMultiSelectButton('Taille', selectedSizes, () => setShowMultiPicker('size'))}
            {selectedSizes.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedSizes.map((s, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{s}</Text>
                    <TouchableOpacity onPress={() => toggleSize(s)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 7. Distance */}
          <View style={styles.inputGroup}>
            {renderMultiSelectButton('Distance', selectedDistances, () => setShowMultiPicker('distance'))}
            {selectedDistances.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedDistances.map((d, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{d}</Text>
                    <TouchableOpacity onPress={() => toggleDistance(d)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 8. Comportement */}
          <View style={styles.inputGroup}>
            {renderMultiSelectButton('Comportement client', selectedBehavioral, () => setShowMultiPicker('behavioral'))}
            {selectedBehavioral.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedBehavioral.map((b, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{b}</Text>
                    <TouchableOpacity onPress={() => toggleBehavioral(b)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 9. Météo */}
          <View style={styles.inputGroup}>
            {renderMultiSelectButton('Météo', selectedWeather, () => setShowMultiPicker('weather'))}
            {selectedWeather.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedWeather.map((w, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{w}</Text>
                    <TouchableOpacity onPress={() => toggleWeather(w)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 10. Âge */}
          <View style={styles.inputGroup}>
            {renderMultiSelectButton('Âge', selectedAges, () => setShowMultiPicker('age'))}
            {selectedAges.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedAges.map((a, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{a}</Text>
                    <TouchableOpacity onPress={() => toggleAge(a)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 11. Genre */}
          <View style={styles.inputGroup}>
            {renderMultiSelectButton('Genre', selectedGenders, () => setShowMultiPicker('gender'))}
            {selectedGenders.length > 0 && (
              <View style={styles.tagsContainer}>
                {selectedGenders.map((g, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{g}</Text>
                    <TouchableOpacity onPress={() => toggleGender(g)}>
                      <Ionicons name="close-circle" size={18} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          <Text style={styles.sectionTitle}>Limite de visiteurs</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Maximum de visiteurs par jour (0 = illimité)</Text>
            <TextInput 
              style={styles.input} 
              value={dailyVisitorLimit} 
              onChangeText={setDailyVisitorLimit} 
              placeholder="Ex: 40" 
              placeholderTextColor={COLORS.textLight} 
              keyboardType="number-pad"
            />
            <Text style={styles.hint}>Limitez le nombre de visiteurs pouvant valider leur visite chaque jour</Text>
          </View>

          <Text style={styles.sectionTitle}>Horaires d'ouverture</Text>

          <View style={styles.hoursContainer}>
            {DAYS.map((day) => (
              <View key={day.key} style={styles.dayRow}>
                <TouchableOpacity 
                  style={styles.dayToggle}
                  onPress={() => toggleDayOpen(day.key)}
                >
                  <View style={[styles.checkbox, openingHours[day.key] && styles.checkboxChecked]}>
                    {openingHours[day.key] && <Ionicons name="checkmark" size={14} color={COLORS.white} />}
                  </View>
                  <Text style={[styles.dayLabel, !openingHours[day.key] && styles.dayLabelClosed]}>
                    {day.label}
                  </Text>
                </TouchableOpacity>
                
                {openingHours[day.key] ? (
                  <View style={styles.hoursRow}>
                    <TouchableOpacity 
                      style={styles.timeButton}
                      onPress={() => openTimePicker(day.key, 'open')}
                    >
                      <Text style={styles.timeText}>{openingHours[day.key]?.open}</Text>
                    </TouchableOpacity>
                    <Text style={styles.timeSeparator}>à</Text>
                    <TouchableOpacity 
                      style={styles.timeButton}
                      onPress={() => openTimePicker(day.key, 'close')}
                    >
                      <Text style={styles.timeText}>{openingHours[day.key]?.close}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <Text style={styles.closedText}>Fermé</Text>
                )}
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Contact</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Téléphone</Text>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="Ex: 01 23 45 67 89" placeholderTextColor={COLORS.textLight} keyboardType="phone-pad" />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Ex: contact@commerce.fr" placeholderTextColor={COLORS.textLight} keyboardType="email-address" autoCapitalize="none" />
          </View>

          <Text style={styles.sectionTitle}>Offres spéciales</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Promos On Street (une par ligne)</Text>
            <TextInput style={[styles.input, styles.textArea]} value={promos} onChangeText={setPromos} placeholder={"Ex:\n-10% sur le premier achat\nCafé offert"} placeholderTextColor={COLORS.textLight} multiline numberOfLines={4} />
          </View>

          <TouchableOpacity style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} onPress={handleSave} disabled={isSaving}>
            {isSaving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.saveButtonText}>Enregistrer</Text>}
          </TouchableOpacity>

          {/* Delete Button */}
          <TouchableOpacity 
            style={[styles.deleteButton, isDeleting && styles.deleteButtonDisabled]} 
            onPress={handleDelete} 
            disabled={isDeleting}
          >
            {isDeleting ? (
              <ActivityIndicator color={COLORS.error} />
            ) : (
              <>
                <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                <Text style={styles.deleteButtonText}>Supprimer mon commerce</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>

        {/* Category Picker Modal */}
        <Modal visible={showCategoryPicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Sélectionner les catégories</Text>
                <TouchableOpacity onPress={() => setShowCategoryPicker(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.categoryList}>
                {Object.entries(SHOP_CATEGORIES).map(([parentCategory, subCategories]) => (
                  <View key={parentCategory}>
                    <TouchableOpacity 
                      style={styles.parentCategoryItem}
                      onPress={() => setExpandedCategory(expandedCategory === parentCategory ? null : parentCategory)}
                    >
                      <View style={styles.parentCategoryLeft}>
                        <Ionicons name={CATEGORY_ICONS[parentCategory] as any || 'storefront'} size={20} color={COLORS.primary} />
                        <Text style={styles.parentCategoryText}>{parentCategory}</Text>
                      </View>
                      <Ionicons 
                        name={expandedCategory === parentCategory ? 'chevron-up' : 'chevron-down'} 
                        size={20} 
                        color={COLORS.textSecondary} 
                      />
                    </TouchableOpacity>
                    {expandedCategory === parentCategory && (
                      <View style={styles.subCategoriesContainer}>
                        {subCategories.map((subCat) => (
                          <TouchableOpacity
                            key={subCat}
                            style={styles.subCategoryItem}
                            onPress={() => toggleCategory(subCat)}
                          >
                            <View style={[styles.checkbox, selectedCategories.includes(subCat) && styles.checkboxChecked]}>
                              {selectedCategories.includes(subCat) && <Ionicons name="checkmark" size={14} color={COLORS.white} />}
                            </View>
                            <Text style={styles.subCategoryText}>{subCat}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </ScrollView>
              <TouchableOpacity style={styles.modalDoneButton} onPress={() => setShowCategoryPicker(false)}>
                <Text style={styles.modalDoneText}>Terminé ({selectedCategories.length} sélectionnée(s))</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Multi-select Picker Modal */}
        <Modal visible={showMultiPicker !== null} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {showMultiPicker === 'gender' ? 'Sélectionner le genre' : 
                   showMultiPicker === 'size' ? 'Sélectionner les tailles' : 
                   showMultiPicker === 'age' ? 'Sélectionner les âges' :
                   showMultiPicker === 'event' ? 'Sélectionner les événements' :
                   showMultiPicker === 'budget' ? 'Sélectionner les budgets' :
                   showMultiPicker === 'weather' ? 'Sélectionner les conditions météo' :
                   showMultiPicker === 'distance' ? 'Sélectionner la distance' :
                   'Sélectionner le comportement client'}
                </Text>
                <TouchableOpacity onPress={() => setShowMultiPicker(null)}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 400 }}>
                <View style={styles.optionsGrid}>
                  {(showMultiPicker === 'gender' ? GENDERS : 
                    showMultiPicker === 'size' ? SIZES : 
                    showMultiPicker === 'age' ? AGES :
                    showMultiPicker === 'event' ? EVENTS :
                    showMultiPicker === 'budget' ? BUDGETS :
                    showMultiPicker === 'weather' ? WEATHER :
                    showMultiPicker === 'distance' ? DISTANCES :
                    BEHAVIORAL).map((option) => {
                    const isSelected = showMultiPicker === 'gender' ? selectedGenders.includes(option) :
                                       showMultiPicker === 'size' ? selectedSizes.includes(option) :
                                       showMultiPicker === 'age' ? selectedAges.includes(option) :
                                       showMultiPicker === 'event' ? selectedEvents.includes(option) :
                                       showMultiPicker === 'budget' ? selectedBudgets.includes(option) :
                                       showMultiPicker === 'weather' ? selectedWeather.includes(option) :
                                       showMultiPicker === 'distance' ? selectedDistances.includes(option) :
                                       selectedBehavioral.includes(option);
                    const onToggle = showMultiPicker === 'gender' ? () => toggleGender(option) :
                                     showMultiPicker === 'size' ? () => toggleSize(option) :
                                     showMultiPicker === 'age' ? () => toggleAge(option) :
                                     showMultiPicker === 'event' ? () => toggleEvent(option) :
                                     showMultiPicker === 'budget' ? () => toggleBudget(option) :
                                     showMultiPicker === 'weather' ? () => toggleWeather(option) :
                                     showMultiPicker === 'distance' ? () => toggleDistance(option) :
                                     () => toggleBehavioral(option);
                    return (
                      <TouchableOpacity
                        key={option}
                        style={[styles.optionButton, isSelected && styles.optionButtonSelected]}
                        onPress={onToggle}
                      >
                        <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{option}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              <TouchableOpacity style={styles.modalDoneButton} onPress={() => setShowMultiPicker(null)}>
                <Text style={styles.modalDoneText}>Terminé</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Time Picker Modal */}
        <Modal visible={showTimePicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Sélectionner l'heure</Text>
                <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                  <Ionicons name="close" size={24} color={COLORS.text} />
                </TouchableOpacity>
              </View>
              <FlatList
                data={TIME_OPTIONS}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.timeOption} onPress={() => selectTime(item)}>
                    <Text style={styles.timeOptionText}>{item}</Text>
                  </TouchableOpacity>
                )}
                style={styles.timeList}
              />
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  backButton: { width: 44, height: 44, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginTop: 16, marginBottom: 16 },
  photoSection: { marginBottom: 16 },
  photoContainer: { position: 'relative', borderRadius: 12, overflow: 'hidden' },
  storefrontPhoto: { width: '100%', height: 180, borderRadius: 12 },
  changePhotoButton: { position: 'absolute', bottom: 12, right: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, gap: 6 },
  changePhotoText: { color: COLORS.white, fontSize: 13, fontWeight: '500' },
  addPhotoButton: { width: '100%', height: 160, backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  addPhotoText: { fontSize: 16, fontWeight: '600', color: COLORS.primary, marginTop: 12 },
  addPhotoHint: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 8 },
  input: { backgroundColor: COLORS.white, borderRadius: 12, padding: 14, fontSize: 16, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border },
  textArea: { height: 100, textAlignVertical: 'top' },
  hint: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  addressContainer: { position: 'relative' },
  searchIndicator: { position: 'absolute', right: 14, top: 17 },
  suggestionsContainer: { backgroundColor: COLORS.white, borderRadius: 12, marginTop: 4, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  suggestionItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight, gap: 10 },
  suggestionContent: { flex: 1 },
  suggestionLabel: { fontSize: 14, color: COLORS.text },
  suggestionCity: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  coordsInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  coordsText: { fontSize: 12, color: COLORS.success },
  multiSelectButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  multiSelectContent: { flex: 1 },
  multiSelectLabel: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 4 },
  multiSelectValue: { fontSize: 15, color: COLORS.text },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12, gap: 6 },
  tagText: { fontSize: 13, color: COLORS.white, fontWeight: '500' },
  hoursContainer: { backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  dayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  dayToggle: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  dayLabel: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
  dayLabelClosed: { color: COLORS.textLight },
  hoursRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeButton: { backgroundColor: COLORS.backgroundSecondary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  timeText: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  timeSeparator: { fontSize: 14, color: COLORS.textSecondary },
  closedText: { fontSize: 14, color: COLORS.textLight, fontStyle: 'italic' },
  mapPickerContainer: { borderRadius: 12, overflow: 'hidden', backgroundColor: COLORS.backgroundSecondary, marginTop: 8 },
  coordsEditRow: { flexDirection: 'row', gap: 12 },
  coordsEditField: { flex: 1 },
  coordsInput: { backgroundColor: COLORS.white, borderRadius: 10, padding: 12, fontSize: 14, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  coordsStatusSuccess: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, backgroundColor: 'rgba(16,185,129,0.1)', padding: 10, borderRadius: 8 },
  coordsStatusWarning: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, backgroundColor: 'rgba(245,158,11,0.1)', padding: 10, borderRadius: 8 },
  coordsStatusText: { fontSize: 13, color: COLORS.success },
  coordsStatusTextWarning: { fontSize: 13, color: COLORS.warning },
  coordsContainer: { backgroundColor: COLORS.white, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: COLORS.success },
  coordsSuccess: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  coordsSuccessText: { fontSize: 14, fontWeight: '500', color: COLORS.success },
  coordsRow: { flexDirection: 'row', gap: 16 },
  coordsField: { flex: 1 },
  coordsLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  coordsValue: { fontSize: 14, fontWeight: '600', color: COLORS.text, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  coordsWarning: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: 'rgba(245,158,11,0.1)', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: COLORS.warning },
  coordsWarningText: { flex: 1, fontSize: 13, color: COLORS.warning, lineHeight: 18 },
  miniMapContainer: { position: 'relative', borderRadius: 12, overflow: 'hidden', backgroundColor: COLORS.backgroundSecondary },
  miniMapPlaceholder: { height: 200, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.backgroundSecondary },
  miniMapText: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginTop: 8 },
  miniMapCoords: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  miniMapOverlay: { position: 'absolute', bottom: 12, left: 12, right: 12 },
  miniMapBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, alignSelf: 'flex-start', ...SHADOWS.small },
  miniMapBadgeText: { fontSize: 13, fontWeight: '600', color: COLORS.white },
  saveButton: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24, ...SHADOWS.small },
  saveButtonDisabled: { opacity: 0.7 },
  saveButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  deleteButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(239,68,68,0.1)', borderWidth: 1, borderColor: COLORS.error, borderRadius: 12, padding: 16, marginTop: 16, marginBottom: 40 },
  deleteButtonDisabled: { opacity: 0.5 },
  deleteButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.error },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  categoryList: { maxHeight: 400 },
  parentCategoryItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  parentCategoryLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  parentCategoryText: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  subCategoriesContainer: { backgroundColor: COLORS.backgroundSecondary, paddingHorizontal: 16 },
  subCategoryItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  subCategoryText: { fontSize: 15, color: COLORS.text },
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 10 },
  optionButton: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: COLORS.backgroundSecondary, borderWidth: 1, borderColor: COLORS.border },
  optionButtonSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  optionText: { fontSize: 14, color: COLORS.text },
  optionTextSelected: { color: COLORS.white, fontWeight: '500' },
  modalDoneButton: { margin: 16, backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center' },
  modalDoneText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  timeList: { maxHeight: 300 },
  timeOption: { padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  timeOptionText: { fontSize: 16, color: COLORS.text, textAlign: 'center' },
});
