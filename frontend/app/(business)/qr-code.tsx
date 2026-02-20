import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

export default function QRCodeScreen() {
  const router = useRouter();
  const [qrData, setQrData] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  const fetchData = async () => {
    try {
      const [shop, statsData] = await Promise.all([
        businessAPI.getMyShop(),
        businessAPI.getStats(),
      ]);
      setStats(statsData);
      if (shop.daily_qr_code && shop.daily_qr_date === new Date().toISOString().split('T')[0]) {
        setQrData({ qr_code: shop.daily_qr_code, date: shop.daily_qr_date, remaining_visitors: statsData.remaining_visitors });
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleGenerateQR = async () => {
    setIsGenerating(true);
    try {
      const data = await businessAPI.generateQR();
      setQrData(data);
      Alert.alert('Succès', 'QR Code généré pour aujourd\'hui !');
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Erreur lors de la génération';
      Alert.alert('Erreur', message);
    } finally {
      setIsGenerating(false);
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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>QR Code du jour</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.content}>
        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats?.remaining_visitors || 0}</Text>
            <Text style={styles.statLabel}>Visiteurs restants</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats?.today_visitors || 0}</Text>
            <Text style={styles.statLabel}>Visites aujourd'hui</Text>
          </View>
        </View>

        {/* Daily limit */}
        {stats?.daily_visitor_limit > 0 && (
          <View style={styles.limitCard}>
            <Ionicons name="speedometer" size={20} color={COLORS.primary} />
            <Text style={styles.limitText}>
              Limite journalière : {stats.today_visitors} / {stats.daily_visitor_limit} visiteurs
            </Text>
          </View>
        )}

        {qrData ? (
          <View style={styles.qrContainer}>
            <View style={styles.qrBox}>
              <View style={styles.qrPlaceholder}>
                <Ionicons name="qr-code" size={120} color={COLORS.primary} />
              </View>
              <Text style={styles.qrCodeText}>{qrData.qr_code}</Text>
            </View>
            <Text style={styles.qrDate}>Généré le {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
            <Text style={styles.qrHint}>Affichez ce code à l'entrée de votre commerce</Text>
            
            <View style={styles.instructionsCard}>
              <Ionicons name="information-circle" size={24} color={COLORS.primary} />
              <Text style={styles.instructionsText}>
                Les visiteurs scannent ce QR code avec l'application pour valider leur visite et recevoir leur récompense.
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.noQrContainer}>
            <View style={styles.noQrIcon}>
              <Ionicons name="qr-code-outline" size={64} color={COLORS.textLight} />
            </View>
            <Text style={styles.noQrTitle}>Pas de QR Code actif</Text>
            <Text style={styles.noQrText}>Générez un nouveau QR code pour aujourd'hui</Text>
            
            <TouchableOpacity
              style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
              onPress={handleGenerateQR}
              disabled={isGenerating || stats?.remaining_visitors <= 0}
            >
              {isGenerating ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="add-circle" size={24} color={COLORS.white} />
                  <Text style={styles.generateButtonText}>Générer le QR Code</Text>
                </>
              )}
            </TouchableOpacity>

            {stats?.remaining_visitors <= 0 && (
              <TouchableOpacity style={styles.buyButton} onPress={() => router.push('/(business)/packages')}>
                <Text style={styles.buyButtonText}>Acheter un forfait visiteurs</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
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
  content: { flex: 1, padding: 16 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statItem: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  statValue: { fontSize: 28, fontWeight: 'bold', color: COLORS.primary },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  limitCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.backgroundSecondary, padding: 12, borderRadius: 12, marginBottom: 24 },
  limitText: { fontSize: 14, color: COLORS.text },
  qrContainer: { alignItems: 'center' },
  qrBox: { backgroundColor: COLORS.white, borderRadius: 24, padding: 32, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.medium },
  qrPlaceholder: { marginBottom: 16 },
  qrCodeText: { fontSize: 24, fontWeight: 'bold', color: COLORS.text, letterSpacing: 4 },
  qrDate: { fontSize: 14, color: COLORS.textSecondary, marginTop: 16 },
  qrHint: { fontSize: 14, color: COLORS.textSecondary, marginTop: 8 },
  instructionsCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, padding: 16, marginTop: 24, gap: 12 },
  instructionsText: { flex: 1, fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  noQrContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noQrIcon: { width: 120, height: 120, borderRadius: 60, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  noQrTitle: { fontSize: 20, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  noQrText: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 32, textAlign: 'center' },
  generateButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingVertical: 16, paddingHorizontal: 32, borderRadius: 12, gap: 8, ...SHADOWS.small },
  generateButtonDisabled: { opacity: 0.7 },
  generateButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  buyButton: { marginTop: 16 },
  buyButtonText: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
});
