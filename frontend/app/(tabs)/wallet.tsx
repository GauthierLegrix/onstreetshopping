import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../lib/authStore';
import { walletAPI, authAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  shop_name: string;
  created_at: string;
}

export default function WalletScreen() {
  const { user, updateWalletBalance } = useAuthStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  const fetchData = async () => {
    try {
      const [txData, userData] = await Promise.all([
        walletAPI.getTransactions(),
        authAPI.getMe(),
      ]);
      setTransactions(txData);
      updateWalletBalance(userData.wallet_balance);
    } catch (error) {
      console.error('Error fetching wallet data:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer un code promo');
      return;
    }
    
    setIsApplyingPromo(true);
    try {
      const result = await walletAPI.applyPromoCode(promoCode.trim());
      Alert.alert('Succès', result.message);
      updateWalletBalance(result.new_balance);
      setPromoCode('');
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Code promo invalide';
      Alert.alert('Erreur', message);
    } finally {
      setIsApplyingPromo(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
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
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Portefeuille</Text>
        </View>

        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View style={styles.balanceIcon}>
              <Ionicons name="wallet" size={28} color={COLORS.white} />
            </View>
            <Text style={styles.balanceLabel}>Solde disponible</Text>
          </View>
          <Text style={styles.balanceAmount}>{(user?.wallet_balance || 0).toFixed(2)} €</Text>
          <View style={styles.balanceFooter}>
            <Ionicons name="trending-up" size={16} color={COLORS.white} />
            <Text style={styles.balanceFooterText}>
              {transactions.length} visite{transactions.length > 1 ? 's' : ''} validée{transactions.length > 1 ? 's' : ''}
            </Text>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="storefront" size={24} color={COLORS.primary} />
            <Text style={styles.statValue}>{transactions.length}</Text>
            <Text style={styles.statLabel}>Visites</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="cash" size={24} color={COLORS.primary} />
            <Text style={styles.statValue}>{(user?.wallet_balance || 0).toFixed(2)}€</Text>
            <Text style={styles.statLabel}>Gagné</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="calendar" size={24} color={COLORS.primary} />
            <Text style={styles.statValue}>
              {transactions.length > 0 ? new Date(transactions[0].created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '-'}
            </Text>
            <Text style={styles.statLabel}>Dernière</Text>
          </View>
        </View>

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

        <View style={styles.transactionsSection}>
          <Text style={styles.sectionTitle}>Historique des visites</Text>
          
          {transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="receipt-outline" size={48} color={COLORS.textLight} />
              </View>
              <Text style={styles.emptyTitle}>Aucune visite</Text>
              <Text style={styles.emptyText}>Scannez le QR code d'un commerce partenaire pour commencer à gagner</Text>
            </View>
          ) : (
            <View style={styles.transactionsList}>
              {transactions.map((tx) => (
                <View key={tx.id} style={styles.transactionItem}>
                  <View style={styles.transactionIcon}>
                    <Ionicons name="storefront" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.transactionContent}>
                    <Text style={styles.transactionName}>{tx.shop_name}</Text>
                    <Text style={styles.transactionDate}>{formatDate(tx.created_at)}</Text>
                  </View>
                  <Text style={styles.transactionAmount}>+{tx.amount.toFixed(2)}€</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  header: { paddingHorizontal: 16, paddingVertical: 16 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: COLORS.text },
  balanceCard: { marginHorizontal: 16, backgroundColor: COLORS.primary, borderRadius: 20, padding: 24, ...SHADOWS.large },
  balanceHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  balanceIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  balanceLabel: { fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
  balanceAmount: { fontSize: 48, fontWeight: 'bold', color: COLORS.white, marginBottom: 16 },
  balanceFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, alignSelf: 'flex-start' },
  balanceFooterText: { color: COLORS.white, fontSize: 13, fontWeight: '500' },
  statsContainer: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginTop: 20 },
  statCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  statValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginTop: 8 },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  promoSection: { marginTop: 20, marginHorizontal: 16, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  promoTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 12 },
  promoInputContainer: { flexDirection: 'row', gap: 12 },
  promoInput: { flex: 1, backgroundColor: COLORS.backgroundSecondary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border },
  promoButton: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, justifyContent: 'center', alignItems: 'center' },
  promoButtonDisabled: { opacity: 0.6 },
  promoButtonText: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  transactionsSection: { marginTop: 28, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 16 },
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: 24 },
  transactionsList: { gap: 12 },
  transactionItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  transactionIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  transactionContent: { flex: 1 },
  transactionName: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  transactionDate: { fontSize: 12, color: COLORS.textSecondary },
  transactionAmount: { fontSize: 16, fontWeight: '600', color: COLORS.success },
});
