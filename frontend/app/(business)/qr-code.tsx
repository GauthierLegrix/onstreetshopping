import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { businessAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

export default function QRCodeScreen() {
  const router = useRouter();
  const [qrData, setQrData] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [shop, setShop] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  const fetchData = async () => {
    try {
      const [shopData, statsData] = await Promise.all([
        businessAPI.getMyShop(),
        businessAPI.getStats(),
      ]);
      setShop(shopData);
      setStats(statsData);
      if (shopData.daily_qr_code && shopData.daily_qr_date === new Date().toISOString().split('T')[0]) {
        setQrData({ 
          qr_code: shopData.daily_qr_code, 
          date: shopData.daily_qr_date, 
          remaining_visitors: statsData.remaining_visitors 
        });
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

  const handleShare = async () => {
    if (!qrData?.qr_code) return;
    try {
      await Share.share({
        message: `Mon QR Code On Street Shopping: ${qrData.qr_code}\nCommerce: ${shop?.name || 'Mon commerce'}`,
      });
    } catch (error) {
      console.error('Share error:', error);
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

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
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
            {/* QR Code Box */}
            <View style={styles.qrBox}>
              <Text style={styles.shopName}>{shop?.name || 'Mon Commerce'}</Text>
              
              <View style={styles.qrCodeWrapper}>
                <QRCode
                  value={qrData.qr_code}
                  size={220}
                  color={COLORS.text}
                  backgroundColor={COLORS.white}
                  logo={require('../../assets/images/logo.png')}
                  logoSize={50}
                  logoBackgroundColor={COLORS.white}
                  logoMargin={5}
                  logoBorderRadius={10}
                />
              </View>
              
              <View style={styles.qrCodeTextContainer}>
                <Text style={styles.qrCodeLabel}>Code</Text>
                <Text style={styles.qrCodeText}>{qrData.qr_code}</Text>
              </View>
              
              <View style={styles.rewardBadge}>
                <Ionicons name="gift" size={18} color={COLORS.white} />
                <Text style={styles.rewardText}>+0,10€ par scan</Text>
              </View>
            </View>
            
            <Text style={styles.qrDate}>
              Valide le {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
            
            {/* Actions */}
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
                <Ionicons name="share-outline" size={24} color={COLORS.primary} />
                <Text style={styles.actionButtonText}>Partager</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton}>
                <Ionicons name="print-outline" size={24} color={COLORS.primary} />
                <Text style={styles.actionButtonText}>Imprimer</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.instructionsCard}>
              <Ionicons name="information-circle" size={24} color={COLORS.primary} />
              <Text style={styles.instructionsText}>
                Affichez ce QR code à l'entrée de votre commerce. Les visiteurs le scannent avec l'application On Street Shopping pour valider leur visite et recevoir 0,10€.
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.noQrContainer}>
            <View style={styles.noQrIcon}>
              <Ionicons name="qr-code-outline" size={64} color={COLORS.textLight} />
            </View>
            <Text style={styles.noQrTitle}>Pas de QR Code actif</Text>
            <Text style={styles.noQrText}>Générez un nouveau QR code pour commencer à recevoir des visiteurs aujourd'hui</Text>
            
            <TouchableOpacity
              style={[styles.generateButton, (isGenerating || stats?.remaining_visitors <= 0) && styles.generateButtonDisabled]}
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
              <View style={styles.noVisitorsWarning}>
                <Ionicons name="warning" size={20} color={COLORS.warning} />
                <Text style={styles.noVisitorsText}>
                  Vous n'avez plus de visiteurs disponibles. Achetez un forfait pour continuer.
                </Text>
              </View>
            )}

            {stats?.remaining_visitors <= 0 && (
              <TouchableOpacity style={styles.buyButton} onPress={() => router.push('/(business)/packages')}>
                <Ionicons name="cart" size={20} color={COLORS.white} />
                <Text style={styles.buyButtonText}>Acheter un forfait visiteurs</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  backButton: { width: 44, height: 44, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statItem: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  statValue: { fontSize: 28, fontWeight: 'bold', color: COLORS.primary },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  limitCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.backgroundSecondary, padding: 12, borderRadius: 12, marginBottom: 24 },
  limitText: { fontSize: 14, color: COLORS.text },
  qrContainer: { alignItems: 'center' },
  qrBox: { backgroundColor: COLORS.white, borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, width: '100%', ...SHADOWS.medium },
  shopName: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 20, textAlign: 'center' },
  qrCodeWrapper: { padding: 16, backgroundColor: COLORS.white, borderRadius: 16, borderWidth: 2, borderColor: COLORS.primary, marginBottom: 16 },
  qrCodeTextContainer: { alignItems: 'center', marginBottom: 16 },
  qrCodeLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  qrCodeText: { fontSize: 28, fontWeight: 'bold', color: COLORS.text, letterSpacing: 4 },
  rewardBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, gap: 8 },
  rewardText: { fontSize: 14, fontWeight: '600', color: COLORS.white },
  qrDate: { fontSize: 14, color: COLORS.textSecondary, marginTop: 20, marginBottom: 20 },
  actionsRow: { flexDirection: 'row', gap: 16, marginBottom: 20 },
  actionButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.white, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  actionButtonText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  instructionsCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, padding: 16, gap: 12, width: '100%' },
  instructionsText: { flex: 1, fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  noQrContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
  noQrIcon: { width: 120, height: 120, borderRadius: 60, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  noQrTitle: { fontSize: 22, fontWeight: '600', color: COLORS.text, marginBottom: 12 },
  noQrText: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 32, textAlign: 'center', paddingHorizontal: 20, lineHeight: 22 },
  generateButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingVertical: 16, paddingHorizontal: 32, borderRadius: 12, gap: 10, ...SHADOWS.small },
  generateButtonDisabled: { opacity: 0.5 },
  generateButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  noVisitorsWarning: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(245,158,11,0.1)', padding: 16, borderRadius: 12, marginTop: 24, gap: 12 },
  noVisitorsText: { flex: 1, fontSize: 14, color: COLORS.warning, lineHeight: 20 },
  buyButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.success, paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, marginTop: 16, gap: 8 },
  buyButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.white },
});
