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
  const [visitQrData, setVisitQrData] = useState<any>(null);
  const [purchaseQrData, setPurchaseQrData] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [shop, setShop] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingVisit, setIsGeneratingVisit] = useState(false);
  const [isGeneratingPurchase, setIsGeneratingPurchase] = useState(false);
  const [activeTab, setActiveTab] = useState<'visit' | 'purchase'>('visit');

  const fetchData = async () => {
    try {
      const [shopData, statsData] = await Promise.all([
        businessAPI.getMyShop(),
        businessAPI.getStats(),
      ]);
      setShop(shopData);
      setStats(statsData);
      
      const today = new Date().toISOString().split('T')[0];
      
      if (shopData.daily_qr_code && shopData.daily_qr_date === today) {
        setVisitQrData({ 
          qr_code: shopData.daily_qr_code, 
          date: shopData.daily_qr_date
        });
      }
      
      if (shopData.purchase_qr_code && shopData.purchase_qr_date === today) {
        setPurchaseQrData({ 
          qr_code: shopData.purchase_qr_code, 
          date: shopData.purchase_qr_date
        });
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleGenerateVisitQR = async () => {
    setIsGeneratingVisit(true);
    try {
      const data = await businessAPI.generateQR();
      setVisitQrData(data);
      Alert.alert('Succès', 'QR Code de visite généré pour aujourd\'hui !');
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Erreur lors de la génération';
      Alert.alert('Erreur', message);
    } finally {
      setIsGeneratingVisit(false);
    }
  };

  const handleGeneratePurchaseQR = async () => {
    setIsGeneratingPurchase(true);
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/business/generate-purchase-qr`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getToken()}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setPurchaseQrData(data);
        Alert.alert('Succès', 'QR Code d\'achat généré pour aujourd\'hui !');
      } else {
        const err = await response.json();
        Alert.alert('Erreur', err.detail || 'Erreur lors de la génération');
      }
    } catch (error: any) {
      Alert.alert('Erreur', 'Erreur lors de la génération');
    } finally {
      setIsGeneratingPurchase(false);
    }
  };

  const getToken = async () => {
    const { useAuthStore } = await import('../../lib/authStore');
    return useAuthStore.getState().token;
  };

  const handleShare = async (type: 'visit' | 'purchase') => {
    const qrData = type === 'visit' ? visitQrData : purchaseQrData;
    if (!qrData?.qr_code) return;
    try {
      await Share.share({
        message: `Mon QR Code On Street Shopping (${type === 'visit' ? 'Visite' : 'Achat'}): ${qrData.qr_code}\nCommerce: ${shop?.name || 'Mon commerce'}`,
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  const renderQRSection = (type: 'visit' | 'purchase') => {
    const qrData = type === 'visit' ? visitQrData : purchaseQrData;
    const isGenerating = type === 'visit' ? isGeneratingVisit : isGeneratingPurchase;
    const handleGenerate = type === 'visit' ? handleGenerateVisitQR : handleGeneratePurchaseQR;
    const color = type === 'visit' ? COLORS.primary : '#10B981';
    const title = type === 'visit' ? 'QR Visite' : 'QR Achat';
    const description = type === 'visit' 
      ? 'Pour valider les visites des clients' 
      : 'Pour valider les achats (récompense plus élevée)';

    if (qrData) {
      return (
        <View style={styles.qrContainer}>
          <View style={[styles.qrBox, type === 'purchase' && styles.qrBoxPurchase]}>
            <Text style={styles.shopName}>{shop?.name || 'Mon Commerce'}</Text>
            <View style={[styles.typeBadge, { backgroundColor: color }]}>
              <Ionicons name={type === 'visit' ? 'walk' : 'cart'} size={16} color={COLORS.white} />
              <Text style={styles.typeBadgeText}>{title}</Text>
            </View>
            
            <View style={[styles.qrCodeWrapper, { borderColor: color }]}>
              <QRCode
                value={qrData.qr_code}
                size={200}
                color={COLORS.text}
                backgroundColor={COLORS.white}
                logo={require('../../assets/images/logo.png')}
                logoSize={45}
                logoBackgroundColor={COLORS.white}
                logoMargin={5}
                logoBorderRadius={10}
              />
            </View>
            
            <View style={styles.qrCodeTextContainer}>
              <Text style={styles.qrCodeLabel}>Code</Text>
              <Text style={styles.qrCodeText}>{qrData.qr_code}</Text>
            </View>
            
            <View style={[styles.rewardBadge, { backgroundColor: color }]}>
              <Ionicons name="gift" size={18} color={COLORS.white} />
              <Text style={styles.rewardText}>
                {type === 'visit' ? 'Récompense variable selon critères' : 'Récompense achat (max)'}
              </Text>
            </View>
          </View>
          
          <Text style={styles.qrDate}>
            Valide le {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
          
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.actionButton} onPress={() => handleShare(type)}>
              <Ionicons name="share-outline" size={24} color={color} />
              <Text style={[styles.actionButtonText, { color }]}>Partager</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="print-outline" size={24} color={color} />
              <Text style={[styles.actionButtonText, { color }]}>Imprimer</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.noQrContainer}>
        <View style={[styles.noQrIcon, { backgroundColor: type === 'purchase' ? 'rgba(16,185,129,0.1)' : COLORS.backgroundSecondary }]}>
          <Ionicons name={type === 'visit' ? 'qr-code-outline' : 'cart-outline'} size={48} color={color} />
        </View>
        <Text style={styles.noQrTitle}>{title}</Text>
        <Text style={styles.noQrText}>{description}</Text>
        
        <TouchableOpacity
          style={[styles.generateButton, { backgroundColor: color }, (isGenerating || (shop?.credit_balance || 0) <= 0) && styles.generateButtonDisabled]}
          onPress={handleGenerate}
          disabled={isGenerating || (shop?.credit_balance || 0) <= 0}
        >
          {isGenerating ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="add-circle" size={24} color={COLORS.white} />
              <Text style={styles.generateButtonText}>Générer le {title}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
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
        <Text style={styles.headerTitle}>Mes QR Codes</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{shop?.credit_balance?.toFixed(2) || '0.00'}€</Text>
            <Text style={styles.statLabel}>Crédit disponible</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats?.today_visitors || 0}</Text>
            <Text style={styles.statLabel}>Aujourd'hui</Text>
          </View>
        </View>

        {(shop?.credit_balance || 0) < 10 && (
          <TouchableOpacity style={styles.buyBanner} onPress={() => router.push('/(business)/packages')}>
            <Ionicons name="warning" size={20} color={COLORS.warning} />
            <Text style={styles.buyBannerText}>Crédit faible ! Recharger votre solde</Text>
            <Ionicons name="chevron-forward" size={20} color={COLORS.warning} />
          </TouchableOpacity>
        )}

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'visit' && styles.tabActive]}
            onPress={() => setActiveTab('visit')}
          >
            <Ionicons name="walk" size={20} color={activeTab === 'visit' ? COLORS.white : COLORS.primary} />
            <Text style={[styles.tabText, activeTab === 'visit' && styles.tabTextActive]}>Visite</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'purchase' && styles.tabActivePurchase]}
            onPress={() => setActiveTab('purchase')}
          >
            <Ionicons name="cart" size={20} color={activeTab === 'purchase' ? COLORS.white : '#10B981'} />
            <Text style={[styles.tabText, { color: activeTab === 'purchase' ? COLORS.white : '#10B981' }]}>Achat</Text>
          </TouchableOpacity>
        </View>

        {/* QR Section */}
        {renderQRSection(activeTab)}

        {/* Info card */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color={COLORS.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Comment ça marche ?</Text>
            <Text style={styles.infoText}>
              • <Text style={styles.bold}>QR Visite</Text> : Récompense basée sur les critères (Lambda, 1 critère, 3 critères){'\n'}
              • <Text style={styles.bold}>QR Achat</Text> : Récompense maximale quand un client fait un achat
            </Text>
          </View>
        </View>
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
  buyBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(245,158,11,0.1)', padding: 12, borderRadius: 12, marginBottom: 16, gap: 8 },
  buyBannerText: { flex: 1, fontSize: 14, color: COLORS.warning, fontWeight: '500' },
  tabsContainer: { flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: 12, padding: 4, marginBottom: 20, borderWidth: 1, borderColor: COLORS.border },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 8, gap: 8 },
  tabActive: { backgroundColor: COLORS.primary },
  tabActivePurchase: { backgroundColor: '#10B981' },
  tabText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  tabTextActive: { color: COLORS.white },
  qrContainer: { alignItems: 'center' },
  qrBox: { backgroundColor: COLORS.white, borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 2, borderColor: COLORS.primary, width: '100%', ...SHADOWS.medium },
  qrBoxPurchase: { borderColor: '#10B981' },
  shopName: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 12, textAlign: 'center' },
  typeBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 6, marginBottom: 16 },
  typeBadgeText: { fontSize: 13, fontWeight: '600', color: COLORS.white },
  qrCodeWrapper: { padding: 12, backgroundColor: COLORS.white, borderRadius: 16, borderWidth: 3, marginBottom: 16 },
  qrCodeTextContainer: { alignItems: 'center', marginBottom: 16 },
  qrCodeLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  qrCodeText: { fontSize: 22, fontWeight: 'bold', color: COLORS.text, letterSpacing: 2 },
  rewardBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, gap: 8 },
  rewardText: { fontSize: 13, fontWeight: '600', color: COLORS.white },
  qrDate: { fontSize: 14, color: COLORS.textSecondary, marginTop: 16, marginBottom: 16 },
  actionsRow: { flexDirection: 'row', gap: 16, marginBottom: 20 },
  actionButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.white, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  actionButtonText: { fontSize: 14, fontWeight: '600' },
  noQrContainer: { alignItems: 'center', paddingVertical: 32 },
  noQrIcon: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  noQrTitle: { fontSize: 20, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  noQrText: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 24, textAlign: 'center', paddingHorizontal: 20 },
  generateButton: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 32, borderRadius: 12, gap: 10, ...SHADOWS.small },
  generateButtonDisabled: { opacity: 0.5 },
  generateButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  infoCard: { flexDirection: 'row', backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, padding: 16, marginTop: 20, gap: 12 },
  infoContent: { flex: 1 },
  infoTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  infoText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  bold: { fontWeight: '600', color: COLORS.text },
});
