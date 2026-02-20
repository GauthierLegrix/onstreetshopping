import React, { useEffect, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

export default function ShopConfigScreen() {
  const router = useRouter();
  const [shop, setShop] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [categories, setCategories] = useState('');
  const [promos, setPromos] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [openingHours, setOpeningHours] = useState('');

  useEffect(() => {
    const fetchShop = async () => {
      try {
        const data = await businessAPI.getMyShop();
        setShop(data);
        setName(data.name || '');
        setDescription(data.description || '');
        setAddress(data.address || '');
        setCategories((data.categories || []).join(', '));
        setPromos((data.promos || []).join('\n'));
        setPhone(data.phone || '');
        setEmail(data.email || '');
        setOpeningHours(data.opening_hours || '');
      } catch (error) {
        console.error('Error fetching shop:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchShop();
  }, []);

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
        categories: categories.split(',').map(c => c.trim()).filter(c => c),
        promos: promos.split('\n').map(p => p.trim()).filter(p => p),
        phone,
        email,
        opening_hours: openingHours,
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

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>Informations générales</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nom du commerce *</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Ex: Boulangerie du Coin" placeholderTextColor={COLORS.textLight} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Adresse *</Text>
            <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="Ex: 15 Rue de Paris, 75001 Paris" placeholderTextColor={COLORS.textLight} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput style={[styles.input, styles.textArea]} value={description} onChangeText={setDescription} placeholder="Décrivez votre commerce..." placeholderTextColor={COLORS.textLight} multiline numberOfLines={4} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Catégories (séparées par des virgules)</Text>
            <TextInput style={styles.input} value={categories} onChangeText={setCategories} placeholder="Ex: Boulangerie, Pâtisserie" placeholderTextColor={COLORS.textLight} />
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

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Horaires d'ouverture</Text>
            <TextInput style={styles.input} value={openingHours} onChangeText={setOpeningHours} placeholder="Ex: Lun-Sam 8h-19h" placeholderTextColor={COLORS.textLight} />
          </View>

          <Text style={styles.sectionTitle}>Offres spéciales</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Promos On Street (une par ligne)</Text>
            <TextInput style={[styles.input, styles.textArea]} value={promos} onChangeText={setPromos} placeholder="Ex:\n-10% sur le premier achat\nCafé offert" placeholderTextColor={COLORS.textLight} multiline numberOfLines={4} />
          </View>

          <TouchableOpacity style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} onPress={handleSave} disabled={isSaving}>
            {isSaving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.saveButtonText}>Enregistrer</Text>}
          </TouchableOpacity>
        </ScrollView>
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
  saveButton: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24, ...SHADOWS.small },
  saveButtonDisabled: { opacity: 0.7 },
  saveButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
});
