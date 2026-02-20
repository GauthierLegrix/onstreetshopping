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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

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
  const [categories, setCategories] = useState('');
  const [promos, setPromos] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dailyVisitorLimit, setDailyVisitorLimit] = useState('');
  const [openingHours, setOpeningHours] = useState<Record<string, { open: string; close: string } | null>>({
    monday: { open: '09:00', close: '18:00' },
    tuesday: { open: '09:00', close: '18:00' },
    wednesday: { open: '09:00', close: '18:00' },
    thursday: { open: '09:00', close: '18:00' },
    friday: { open: '09:00', close: '18:00' },
    saturday: { open: '09:00', close: '18:00' },
    sunday: null,
  });

  // Address autocomplete
  const [addressSuggestions, setAddressSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Time picker
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedTimeType, setSelectedTimeType] = useState<'open' | 'close'>('open');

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
        setCategories((data.categories || []).join(', '));
        setPromos((data.promos || []).join('\n'));
        setPhone(data.phone || '');
        setEmail(data.email || '');
        setDailyVisitorLimit(data.daily_visitor_limit ? String(data.daily_visitor_limit) : '');
        if (data.opening_hours) {
          setOpeningHours(data.opening_hours);
        }
      } catch (error) {
        console.error('Error fetching shop:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchShop();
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
        categories: categories.split(',').map(c => c.trim()).filter(c => c),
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
            {latitude !== 48.8566 && (
              <View style={styles.coordsInfo}>
                <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                <Text style={styles.coordsText}>Adresse géolocalisée</Text>
              </View>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput style={[styles.input, styles.textArea]} value={description} onChangeText={setDescription} placeholder="Décrivez votre commerce..." placeholderTextColor={COLORS.textLight} multiline numberOfLines={4} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Catégories (séparées par des virgules)</Text>
            <TextInput style={styles.input} value={categories} onChangeText={setCategories} placeholder="Ex: Boulangerie, Pâtisserie" placeholderTextColor={COLORS.textLight} />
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
            <Text style={styles.hint}>Limitez le nombre de visiteurs pouvant scanner votre QR code chaque jour</Text>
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
        </ScrollView>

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
  saveButton: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24, ...SHADOWS.small },
  saveButtonDisabled: { opacity: 0.7 },
  saveButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '60%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  timeList: { maxHeight: 300 },
  timeOption: { padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  timeOptionText: { fontSize: 16, color: COLORS.text, textAlign: 'center' },
});
