import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
import { useAuthStore } from '../../lib/authStore';
import { COLORS, SHADOWS } from '../../lib/theme';

export default function BusinessDashboard() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [shop, setShop] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer un code promo');
      return;
    }
    
    setIsApplyingPromo(true);
    try {
      const result = await businessAPI.applyPromoCode(promoCode.trim());
      Alert.alert('Succès', result.message);
      setShop((prev: any) => ({ ...prev, credit_balance: result.new_balance }));
      setPromoCode('');
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Code promo invalide';
      Alert.alert('Erreur', message);
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const fetchData = async () => {
    try {
      const [shopData, statsData] = await Promise.all([
        businessAPI.getMyShop(),
        businessAPI.getStats(),
      ]);
      setShop(shopData);
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching business data:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Êtes-vous sûr de vouloir vous déconnecter ?');
      if (confirmed) {
        logout().then(() => {
          router.replace('/');
        });
      }
    } else {
      Alert.alert('Déconnexion', 'Êtes-vous sûr ?', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Déconnexion', style: 'destructive', onPress: async () => { await logout(); router.replace('/'); } },
      ]);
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
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Bonjour {user?.first_name} !</Text>
            <Text style={styles.headerTitle}>{shop?.name || 'Mon Commerce'}</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        {/* Status Card */}
        {!shop?.is_configured ? (
          <TouchableOpacity style={styles.warningCard} onPress={() => router.push('/(business)/shop-config')}>
            <Ionicons name="warning" size={32} color={COLORS.warning} />
            <View style={styles.warningContent}>
              <Text style={styles.warningTitle}>Configuration requise</Text>
              <Text style={styles.warningText}>Complétez les informations de votre commerce pour apparaître sur la carte</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
              <Text style={styles.statusTitle}>Commerce actif</Text>
            </View>
            <Text style={styles.statusText}>Votre commerce est visible sur la carte</Text>
          </View>
        )}

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="people" size={28} color={COLORS.primary} />
            <Text style={styles.statValue}>{stats?.today_visitors || 0}</Text>
            <Text style={styles.statLabel}>Aujourd'hui</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="trending-up" size={28} color={COLORS.success} />
            <Text style={styles.statValue}>{stats?.total_visits || 0}</Text>
            <Text style={styles.statLabel}>Total visites</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="wallet" size={28} color={COLORS.warning} />
            <Text style={styles.statValue}>{shop?.credit_balance?.toFixed(2) || '0.00'}€</Text>
            <Text style={styles.statLabel}>Crédit</Text>
          </View>
        </View>

        {/* Daily limit info */}
        {stats?.daily_visitor_limit > 0 && (
          <View style={styles.limitInfo}>
            <Ionicons name="information-circle" size={18} color={COLORS.primary} />
            <Text style={styles.limitText}>
              Limite : {stats.today_visitors}/{stats.daily_visitor_limit} visiteurs/jour
            </Text>
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Actions rapides</Text>
        
        <TouchableOpacity
          style={[styles.actionCard, (shop?.credit_balance || 0) <= 0 && styles.actionCardDisabled]}
          onPress={() => (shop?.credit_balance || 0) > 0 ? router.push('/(business)/qr-code') : Alert.alert('Crédit requis', 'Rechargez votre crédit pour générer un QR code')}
        >
          <View style={[styles.actionIcon, { backgroundColor: stats?.is_qr_active ? 'rgba(16,185,129,0.15)' : COLORS.backgroundSecondary }]}>
            <Ionicons name="qr-code" size={28} color={stats?.is_qr_active ? COLORS.success : COLORS.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>QR Code du jour</Text>
            <Text style={styles.actionSubtitle}>
              {stats?.is_qr_active ? 'QR Code actif' : 'Générer le QR code'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(business)/packages')}>
          <View style={styles.actionIcon}>
            <Ionicons name="wallet" size={28} color={COLORS.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Recharger mon crédit</Text>
            <Text style={styles.actionSubtitle}>Minimum 50€ de crédit</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(business)/shop-config')}>
          <View style={styles.actionIcon}>
            <Ionicons name="settings" size={28} color={COLORS.primary} />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Configurer ma boutique</Text>
            <Text style={styles.actionSubtitle}>Informations, photos, promos</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>

        {/* Promo Code Section */}
        <View style={styles.promoSection}>
          <Text style={styles.promoTitle}>Code promo</Text>
          <View style={styles.promoInputContainer}>
            <TextInput
              style={styles.promoInput}
              placeholder="Entrez votre code"
              placeholderTextColor={COLORS.textLight}
              value={promoCode}
              onChangeText={setPromoCode}
              autoCapitalize="characters"
            />
            <TouchableOpacity 
              style={[styles.promoButton, isApplyingPromo && styles.promoButtonDisabled]}
              onPress={handleApplyPromo}
              disabled={isApplyingPromo}
            >
              {isApplyingPromo ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.promoButtonText}>Appliquer</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  greeting: { fontSize: 14, color: COLORS.textSecondary },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.text },
  logoutBtn: { padding: 8 },
  warningCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(245,158,11,0.1)', borderRadius: 16, padding: 16, marginBottom: 24, borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)' },
  warningContent: { flex: 1, marginLeft: 12 },
  warningTitle: { fontSize: 16, fontWeight: '600', color: COLORS.warning },
  warningText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  statusCard: { backgroundColor: 'rgba(16,185,129,0.1)', borderRadius: 16, padding: 16, marginBottom: 24, borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)' },
  statusHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  statusTitle: { fontSize: 16, fontWeight: '600', color: COLORS.success },
  statusText: { fontSize: 13, color: COLORS.textSecondary },
  statsContainer: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  statValue: { fontSize: 24, fontWeight: 'bold', color: COLORS.text, marginTop: 8 },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  limitInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.backgroundSecondary, padding: 12, borderRadius: 12, marginBottom: 24 },
  limitText: { fontSize: 13, color: COLORS.textSecondary },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 16 },
  actionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  actionCardDisabled: { opacity: 0.5 },
  actionIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  actionContent: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  actionSubtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  promoSection: { marginTop: 8, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  promoTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 12 },
  promoInputContainer: { flexDirection: 'row', gap: 12 },
  promoInput: { flex: 1, backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border },
  promoButton: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, justifyContent: 'center', alignItems: 'center' },
  promoButtonDisabled: { opacity: 0.6 },
  promoButtonText: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
});
