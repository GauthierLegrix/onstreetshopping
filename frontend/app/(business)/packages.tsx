import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';
import * as WebBrowser from 'expo-web-browser';

interface Package {
  id: string;
  visitors: number;
  price: number;
  price_per_visitor: number;
}

export default function PackagesScreen() {
  const router = useRouter();
  const [packages, setPackages] = useState<Package[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPackage, setSelectedPackage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const data = await businessAPI.getPackages();
        setPackages(data);
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPackages();
  }, []);

  const handlePurchase = async () => {
    if (!selectedPackage) {
      Alert.alert('Erreur', 'Veuillez sélectionner un forfait');
      return;
    }

    setIsProcessing(true);
    try {
      const response = await businessAPI.createCheckout(selectedPackage);
      
      if (response.url) {
        // Open Stripe checkout in browser
        if (Platform.OS === 'web') {
          window.location.href = response.url;
        } else {
          const result = await WebBrowser.openBrowserAsync(response.url);
          
          // After returning from browser, check payment status
          if (result.type === 'cancel' || result.type === 'dismiss') {
            try {
              const status = await businessAPI.getPaymentStatus(response.session_id);
              if (status.status === 'paid') {
                Alert.alert('Succès', `${status.visitors_added} visiteurs ajoutés à votre forfait !`, [
                  { text: 'OK', onPress: () => router.back() }
                ]);
              }
            } catch (e) {
              // Payment not completed yet
            }
          }
        }
      }
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Erreur lors du paiement';
      Alert.alert('Erreur', message);
    } finally {
      setIsProcessing(false);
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

  const selectedPkg = packages.find(p => p.id === selectedPackage);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Acheter des visiteurs</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.subtitle}>
          Choisissez le nombre de visiteurs que vous souhaitez recevoir. Chaque visiteur qui scanne votre QR code vous coûte 0,10€.
        </Text>

        <View style={styles.packagesGrid}>
          {packages.map((pkg) => (
            <TouchableOpacity
              key={pkg.id}
              style={[
                styles.packageCard,
                selectedPackage === pkg.id && styles.packageCardSelected,
              ]}
              onPress={() => setSelectedPackage(pkg.id)}
            >
              <View style={styles.packageHeader}>
                <Ionicons
                  name="people"
                  size={32}
                  color={selectedPackage === pkg.id ? COLORS.white : COLORS.primary}
                />
              </View>
              <Text style={[styles.packageVisitors, selectedPackage === pkg.id && styles.packageTextSelected]}>
                {pkg.visitors}
              </Text>
              <Text style={[styles.packageLabel, selectedPackage === pkg.id && styles.packageTextSelectedLight]}>
                visiteurs
              </Text>
              <Text style={[styles.packagePrice, selectedPackage === pkg.id && styles.packageTextSelected]}>
                {pkg.price.toFixed(2)} €
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Summary */}
        {selectedPkg && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Récapitulatif</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Forfait sélectionné</Text>
              <Text style={styles.summaryValue}>{selectedPkg.visitors} visiteurs</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Prix par visiteur</Text>
              <Text style={styles.summaryValue}>0,10 €</Text>
            </View>
            <View style={[styles.summaryRow, styles.summaryTotal]}>
              <Text style={styles.summaryTotalLabel}>Total à payer</Text>
              <Text style={styles.summaryTotalValue}>{selectedPkg.price.toFixed(2)} €</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* CTA */}
      <View style={styles.ctaContainer}>
        <TouchableOpacity
          style={[styles.ctaButton, (!selectedPackage || isProcessing) && styles.ctaButtonDisabled]}
          onPress={handlePurchase}
          disabled={!selectedPackage || isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="card" size={20} color={COLORS.white} />
              <Text style={styles.ctaButtonText}>
                Payer {selectedPkg ? `${selectedPkg.price.toFixed(2)} €` : ''}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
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
  scrollContent: { padding: 16, paddingBottom: 100 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22, marginBottom: 24 },
  packagesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  packageCard: { width: '47%', backgroundColor: COLORS.white, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 2, borderColor: COLORS.border, ...SHADOWS.small },
  packageCardSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  packageHeader: { marginBottom: 8 },
  packageVisitors: { fontSize: 32, fontWeight: 'bold', color: COLORS.text },
  packageLabel: { fontSize: 14, color: COLORS.textSecondary },
  packagePrice: { fontSize: 18, fontWeight: '600', color: COLORS.primary, marginTop: 8 },
  packageTextSelected: { color: COLORS.white },
  packageTextSelectedLight: { color: 'rgba(255,255,255,0.8)' },
  summaryCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginTop: 24, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  summaryTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  summaryLabel: { fontSize: 14, color: COLORS.textSecondary },
  summaryValue: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  summaryTotal: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12, marginTop: 4 },
  summaryTotalLabel: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  summaryTotalValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.primary },
  ctaContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 32, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.border },
  ctaButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 12, gap: 8, ...SHADOWS.small },
  ctaButtonDisabled: { opacity: 0.5 },
  ctaButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
});
