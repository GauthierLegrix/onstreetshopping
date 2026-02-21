import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';
import * as WebBrowser from 'expo-web-browser';

const MIN_AMOUNT = 50;
const SUGGESTED_AMOUNTS = [50, 100, 200, 500];

export default function RechargeScreen() {
  const router = useRouter();
  const [shop, setShop] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [amount, setAmount] = useState('100');
  const [isProcessing, setIsProcessing] = useState(false);
  const [coefficient, setCoefficient] = useState(0.01);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const shopData = await businessAPI.getMyShop();
        setShop(shopData);
        
        // Fetch coefficient for this shop's category
        const pricingData = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL || ''}/api/pricing/coefficients`).then(r => r.json());
        if (shopData.categories?.length > 0) {
          const category = shopData.categories[0];
          const coef = pricingData.coefficients?.[category] || 0.01;
          setCoefficient(coef);
        }
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleRecharge = async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < MIN_AMOUNT) {
      Alert.alert('Erreur', `Le montant minimum est de ${MIN_AMOUNT}€`);
      return;
    }

    setIsProcessing(true);
    try {
      const response = await businessAPI.createRecharge(numAmount);
      
      if (response.url) {
        if (Platform.OS === 'web') {
          window.location.href = response.url;
        } else {
          const result = await WebBrowser.openBrowserAsync(response.url);
          
          if (result.type === 'cancel' || result.type === 'dismiss') {
            try {
              const status = await businessAPI.getPaymentStatus(response.session_id);
              if (status.status === 'paid') {
                Alert.alert('Succès', `${status.amount_credited}€ ont été ajoutés à votre solde !`, [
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

  const numAmount = parseFloat(amount) || 0;
  const exampleScores = [30, 50, 80];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Recharger mon solde</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Current Balance */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Solde actuel</Text>
          <Text style={styles.balanceAmount}>{(shop?.credit_balance || 0).toFixed(2)} €</Text>
        </View>

        {/* Amount Selection */}
        <Text style={styles.sectionTitle}>Montant à recharger</Text>
        
        <View style={styles.suggestedAmounts}>
          {SUGGESTED_AMOUNTS.map((amt) => (
            <TouchableOpacity
              key={amt}
              style={[styles.amountChip, amount === String(amt) && styles.amountChipSelected]}
              onPress={() => setAmount(String(amt))}
            >
              <Text style={[styles.amountChipText, amount === String(amt) && styles.amountChipTextSelected]}>
                {amt} €
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.customAmountContainer}>
          <Text style={styles.inputLabel}>Ou saisissez un montant personnalisé (min. {MIN_AMOUNT}€)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder={`${MIN_AMOUNT}`}
              placeholderTextColor={COLORS.textLight}
            />
            <Text style={styles.currencySymbol}>€</Text>
          </View>
        </View>

        {/* Pricing Explanation */}
        <View style={styles.pricingCard}>
          <View style={styles.pricingHeader}>
            <Ionicons name="calculator" size={24} color={COLORS.primary} />
            <Text style={styles.pricingTitle}>Comment ça marche ?</Text>
          </View>
          
          <Text style={styles.pricingFormula}>
            Prix par visiteur = Coefficient × Score d'intention
          </Text>

          <View style={styles.pricingDetail}>
            <View style={styles.pricingRow}>
              <Text style={styles.pricingLabel}>Votre coefficient ({shop?.categories?.[0] || 'Commerce'})</Text>
              <Text style={styles.pricingValue}>{coefficient}</Text>
            </View>
          </View>

          <Text style={styles.pricingSubtitle}>Exemples de coût par visiteur :</Text>
          
          <View style={styles.examplesContainer}>
            {exampleScores.map((score) => {
              const cost = (score * coefficient).toFixed(2);
              const visitors = numAmount > 0 ? Math.floor(numAmount / (score * coefficient)) : 0;
              return (
                <View key={score} style={styles.exampleRow}>
                  <View style={styles.exampleLeft}>
                    <Text style={styles.exampleScore}>Score {score}/100</Text>
                    <Text style={styles.exampleType}>
                      {score >= 70 ? 'Visiteur Premium' : score >= 40 ? 'Visiteur Qualifié' : 'Visiteur Intéressé'}
                    </Text>
                  </View>
                  <View style={styles.exampleRight}>
                    <Text style={styles.exampleCost}>{cost}€</Text>
                    <Text style={styles.exampleVisitors}>~{visitors} visiteurs</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={20} color={COLORS.primary} />
            <Text style={styles.infoText}>
              Plus le visiteur correspond à vos critères (catégorie, événement, budget, etc.), plus son score est élevé et plus il vous coûte cher - mais c'est un client très qualifié !
            </Text>
          </View>
        </View>

        {/* Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Récapitulatif</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Montant à recharger</Text>
            <Text style={styles.summaryValue}>{numAmount.toFixed(2)} €</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Visiteurs estimés (score moyen 50)</Text>
            <Text style={styles.summaryValue}>~{numAmount > 0 ? Math.floor(numAmount / (50 * coefficient)) : 0}</Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryTotal]}>
            <Text style={styles.summaryTotalLabel}>Total à payer</Text>
            <Text style={styles.summaryTotalValue}>{numAmount.toFixed(2)} €</Text>
          </View>
        </View>
      </ScrollView>

      {/* CTA */}
      <View style={styles.ctaContainer}>
        <TouchableOpacity
          style={[styles.ctaButton, (numAmount < MIN_AMOUNT || isProcessing) && styles.ctaButtonDisabled]}
          onPress={handleRecharge}
          disabled={numAmount < MIN_AMOUNT || isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="card" size={20} color={COLORS.white} />
              <Text style={styles.ctaButtonText}>
                Recharger {numAmount >= MIN_AMOUNT ? `${numAmount.toFixed(2)} €` : ''}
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
  scrollContent: { padding: 16, paddingBottom: 120 },
  
  balanceCard: { backgroundColor: COLORS.primary, borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 24 },
  balanceLabel: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  balanceAmount: { fontSize: 36, fontWeight: 'bold', color: COLORS.white },
  
  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 12 },
  
  suggestedAmounts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  amountChip: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 24, backgroundColor: COLORS.white, borderWidth: 2, borderColor: COLORS.border },
  amountChipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  amountChipText: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  amountChipTextSelected: { color: COLORS.white },
  
  customAmountContainer: { marginBottom: 24 },
  inputLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 16 },
  amountInput: { flex: 1, fontSize: 24, fontWeight: '600', color: COLORS.text, paddingVertical: 16 },
  currencySymbol: { fontSize: 24, fontWeight: '600', color: COLORS.textSecondary },
  
  pricingCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  pricingHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  pricingTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  pricingFormula: { fontSize: 14, fontWeight: '600', color: COLORS.primary, backgroundColor: COLORS.primaryLight, padding: 12, borderRadius: 8, textAlign: 'center', marginBottom: 16 },
  pricingDetail: { marginBottom: 16 },
  pricingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  pricingLabel: { fontSize: 14, color: COLORS.textSecondary },
  pricingValue: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  pricingSubtitle: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 12 },
  
  examplesContainer: { gap: 8, marginBottom: 16 },
  exampleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.backgroundSecondary, padding: 12, borderRadius: 10 },
  exampleLeft: { flex: 1 },
  exampleScore: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  exampleType: { fontSize: 12, color: COLORS.textSecondary },
  exampleRight: { alignItems: 'flex-end' },
  exampleCost: { fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
  exampleVisitors: { fontSize: 12, color: COLORS.textSecondary },
  
  infoBox: { flexDirection: 'row', backgroundColor: COLORS.primaryLight, padding: 12, borderRadius: 10, gap: 10 },
  infoText: { flex: 1, fontSize: 13, color: COLORS.primary, lineHeight: 18 },
  
  summaryCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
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
