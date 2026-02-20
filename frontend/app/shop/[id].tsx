import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { shopAPI } from '../../src/services/api';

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
  opening_hours?: string;
}

const { width } = Dimensions.get('window');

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
          <ActivityIndicator size="large" color="#00C853" />
        </View>
      </SafeAreaView>
    );
  }

  if (!shop) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color="#888" />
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
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{shop.name}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Shop Banner */}
        <View style={styles.bannerContainer}>
          <View style={styles.bannerPlaceholder}>
            <Ionicons name="storefront" size={64} color="#00C853" />
          </View>
          <View style={styles.rewardBadge}>
            <Ionicons name="wallet" size={16} color="#FFFFFF" />
            <Text style={styles.rewardBadgeText}>+{shop.reward_amount.toFixed(2)}€</Text>
          </View>
        </View>

        {/* Shop Info */}
        <View style={styles.infoSection}>
          <Text style={styles.shopName}>{shop.name}</Text>
          <View style={styles.categoriesContainer}>
            {shop.categories.map((cat, index) => (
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
            <Ionicons name="qr-code" size={32} color="#00C853" />
          </View>
          <View style={styles.qrContent}>
            <Text style={styles.qrTitle}>Code QR en boutique</Text>
            <Text style={styles.qrSubtitle}>Scannez pour valider votre visite</Text>
          </View>
          <View style={styles.qrReward}>
            <Text style={styles.qrRewardText}>+{shop.reward_amount.toFixed(2)}€</Text>
          </View>
        </View>

        {/* Promos */}
        {shop.promos && shop.promos.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Offres spéciales On Street</Text>
            {shop.promos.map((promo, index) => (
              <View key={index} style={styles.promoItem}>
                <View style={styles.promoIcon}>
                  <Ionicons name="gift" size={20} color="#00C853" />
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
              <Ionicons name="location" size={20} color="#00C853" />
            </View>
            <View style={styles.contactContent}>
              <Text style={styles.contactLabel}>Adresse</Text>
              <Text style={styles.contactValue}>{shop.address}</Text>
            </View>
          </View>

          {shop.opening_hours && (
            <View style={styles.contactItem}>
              <View style={styles.contactIcon}>
                <Ionicons name="time" size={20} color="#00C853" />
              </View>
              <View style={styles.contactContent}>
                <Text style={styles.contactLabel}>Horaires</Text>
                <Text style={styles.contactValue}>{shop.opening_hours}</Text>
              </View>
            </View>
          )}

          {shop.phone && (
            <View style={styles.contactItem}>
              <View style={styles.contactIcon}>
                <Ionicons name="call" size={20} color="#00C853" />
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
                <Ionicons name="mail" size={20} color="#00C853" />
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
          style={styles.scanButton}
          onPress={() => router.push('/(tabs)/scan')}
        >
          <Ionicons name="qr-code" size={20} color="#0A0A0A" />
          <Text style={styles.scanButtonText}>Scanner le QR code</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorText: {
    fontSize: 18,
    color: '#888',
    marginTop: 16,
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: '#00C853',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#0A0A0A',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1A1A',
  },
  headerBackButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  bannerContainer: {
    position: 'relative',
  },
  bannerPlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rewardBadge: {
    position: 'absolute',
    bottom: -20,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#00C853',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#00C853',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  rewardBadgeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  infoSection: {
    paddingHorizontal: 16,
    paddingTop: 32,
    paddingBottom: 20,
  },
  shopName: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  categoryTag: {
    backgroundColor: 'rgba(0, 200, 83, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  categoryTagText: {
    color: '#00C853',
    fontSize: 12,
    fontWeight: '500',
  },
  description: {
    fontSize: 15,
    color: '#AAA',
    lineHeight: 24,
  },
  qrSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  qrIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0, 200, 83, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  qrContent: {
    flex: 1,
  },
  qrTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  qrSubtitle: {
    fontSize: 13,
    color: '#888',
  },
  qrReward: {
    backgroundColor: '#00C853',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  qrRewardText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  section: {
    paddingHorizontal: 16,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  promoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  promoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 200, 83, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  promoText: {
    flex: 1,
    fontSize: 14,
    color: '#FFFFFF',
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 200, 83, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contactContent: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  contactValue: {
    fontSize: 14,
    color: '#FFFFFF',
  },
  bottomCTA: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0A0A0A',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#1A1A1A',
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00C853',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  scanButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A0A0A',
  },
});
