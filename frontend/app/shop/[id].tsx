import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Image,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { shopAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://local-commerce-stage.preview.emergentagent.com';

interface OpeningHoursDay {
  open: string;
  close: string;
}

interface Shop {
  id: string;
  name: string;
  description: string;
  categories: string[];
  promos: string[];
  address: string;
  latitude: number;
  longitude: number;
  reward_amount: number;
  qr_code: string;
  phone?: string;
  email?: string;
  opening_hours?: Record<string, OpeningHoursDay | null>;
  photo_filename?: string;
  storefront_photo?: string;
}

const DAYS_LABELS: Record<string, string> = {
  monday: 'Lundi',
  tuesday: 'Mardi',
  wednesday: 'Mercredi',
  thursday: 'Jeudi',
  friday: 'Vendredi',
  saturday: 'Samedi',
  sunday: 'Dimanche',
};

const formatOpeningHours = (hours: Record<string, OpeningHoursDay | null> | undefined): string[] => {
  if (!hours) return [];
  
  const result: string[] = [];
  const daysOrder = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  
  for (const day of daysOrder) {
    const dayHours = hours[day];
    if (dayHours) {
      result.push(`${DAYS_LABELS[day]}: ${dayHours.open} - ${dayHours.close}`);
    } else {
      result.push(`${DAYS_LABELS[day]}: Fermé`);
    }
  }
  
  return result;
};

export default function ShopDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [shop, setShop] = useState<Shop | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchShop = async () => {
      try {
        const data = await shopAPI.getById(id);
        setShop(data);
      } catch (error) {
        console.error('Error fetching shop:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchShop();
    }
  }, [id]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!shop) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color={COLORS.textSecondary} />
          <Text style={styles.errorText}>Commerce non trouvé</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBackButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{shop.name}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Shop Banner */}
        <View style={styles.bannerContainer}>
          {shop.storefront_photo ? (
            <Image 
              source={{ uri: `${API_URL}${shop.storefront_photo}` }}
              style={styles.bannerImage}
              resizeMode="cover"
              onError={(e) => console.log('Image error:', e.nativeEvent.error)}
            />
          ) : shop.photo_filename ? (
            <Image 
              source={{ uri: `${API_URL}/api/uploads/${shop.photo_filename}` }}
              style={styles.bannerImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.bannerPlaceholder}>
              <Ionicons name="storefront" size={64} color={COLORS.primary} />
            </View>
          )}
        </View>

        {/* Shop Info */}
        <View style={styles.infoSection}>
          <Text style={styles.shopName}>{shop.name}</Text>
          <View style={styles.categoriesContainer}>
            {shop.categories?.map((cat, index) => (
              <View key={index} style={styles.categoryTag}>
                <Text style={styles.categoryTagText}>{cat}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.description}>{shop.description}</Text>
        </View>

        {/* QR Code Info */}
        <View style={styles.qrSection}>
          <View style={styles.qrIcon}>
            <Ionicons name="qr-code" size={32} color={COLORS.primary} />
          </View>
          <View style={styles.qrContent}>
            <Text style={styles.qrTitle}>QR Code en boutique</Text>
            <Text style={styles.qrSubtitle}>Scannez pour valider votre visite et gagner une récompense calculée selon vos critères de recherche</Text>
          </View>
        </View>

        {/* Promos */}
        {shop.promos && shop.promos.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Offres spéciales On Street</Text>
            {shop.promos.map((promo, index) => (
              <View key={index} style={styles.promoItem}>
                <View style={styles.promoIcon}>
                  <Ionicons name="gift" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.promoText}>{promo}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Contact Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informations pratiques</Text>
          
          <View style={styles.contactItem}>
            <View style={styles.contactIcon}>
              <Ionicons name="location" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.contactContent}>
              <Text style={styles.contactLabel}>Adresse</Text>
              <Text style={styles.contactValue}>{shop.address}</Text>
            </View>
          </View>

          {shop.opening_hours && Object.keys(shop.opening_hours).length > 0 && (
            <View style={styles.contactItem}>
              <View style={styles.contactIcon}>
                <Ionicons name="time" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.contactContent}>
                <Text style={styles.contactLabel}>Horaires</Text>
                {formatOpeningHours(shop.opening_hours).map((line, index) => (
                  <Text key={index} style={styles.contactValue}>{line}</Text>
                ))}
              </View>
            </View>
          )}

          {shop.phone && (
            <View style={styles.contactItem}>
              <View style={styles.contactIcon}>
                <Ionicons name="call" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.contactContent}>
                <Text style={styles.contactLabel}>Téléphone</Text>
                <Text style={styles.contactValue}>{shop.phone}</Text>
              </View>
            </View>
          )}

          {shop.email && (
            <View style={styles.contactItem}>
              <View style={styles.contactIcon}>
                <Ionicons name="mail" size={20} color={COLORS.primary} />
              </View>
              <View style={styles.contactContent}>
                <Text style={styles.contactLabel}>Email</Text>
                <Text style={styles.contactValue}>{shop.email}</Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomCTA}>
        <TouchableOpacity
          style={styles.navigateButton}
          onPress={() => {
            const destination = `${shop.latitude},${shop.longitude}`;
            const url = Platform.select({
              ios: `maps://app?daddr=${destination}&dirflg=w`,
              android: `google.navigation:q=${destination}&mode=w`,
            });
            if (url) {
              Linking.openURL(url).catch(() => {
                // Fallback to Google Maps web
                Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=walking`);
              });
            }
          }}
        >
          <Ionicons name="navigate" size={20} color={COLORS.white} />
          <Text style={styles.navigateButtonText}>Y aller à pied</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => router.push('/(tabs)/scan')}
        >
          <Ionicons name="qr-code" size={20} color={COLORS.white} />
          <Text style={styles.scanButtonText}>Scanner</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  errorText: { fontSize: 18, color: COLORS.textSecondary, marginTop: 16, marginBottom: 24 },
  backButton: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  backButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  headerBackButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '600', color: COLORS.text, textAlign: 'center' },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 100 },
  bannerContainer: { position: 'relative' },
  bannerPlaceholder: { width: '100%', height: 200, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center' },
  rewardBadge: { position: 'absolute', bottom: -20, right: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, ...SHADOWS.medium },
  rewardBadgeText: { fontSize: 18, fontWeight: 'bold', color: COLORS.white },
  infoSection: { paddingHorizontal: 16, paddingTop: 32, paddingBottom: 20 },
  shopName: { fontSize: 26, fontWeight: 'bold', color: COLORS.text, marginBottom: 12 },
  categoriesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  categoryTag: { backgroundColor: COLORS.backgroundSecondary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  categoryTagText: { color: COLORS.primary, fontSize: 12, fontWeight: '500' },
  description: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 24 },
  qrSection: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  qrIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  qrContent: { flex: 1 },
  qrTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  qrSubtitle: { fontSize: 13, color: COLORS.textSecondary },
  qrReward: { backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  qrRewardText: { fontSize: 16, fontWeight: 'bold', color: COLORS.white },
  section: { paddingHorizontal: 16, marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 16 },
  promoItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  promoIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  promoText: { flex: 1, fontSize: 14, color: COLORS.text },
  contactItem: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: COLORS.white, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  contactIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  contactContent: { flex: 1 },
  contactLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  contactValue: { fontSize: 14, color: COLORS.text },
  bottomCTA: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 16, paddingBottom: 32, borderTopWidth: 1, borderTopColor: COLORS.border, flexDirection: 'row', gap: 12 },
  navigateButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.success, paddingVertical: 16, borderRadius: 12, gap: 8, ...SHADOWS.small },
  navigateButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  scanButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 12, gap: 8, ...SHADOWS.small },
  scanButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  bannerImage: { width: '100%', height: 200 },
});
