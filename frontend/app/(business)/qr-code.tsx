import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

export default function DailyCodeScreen() {
  const router = useRouter();
  const [dailyCode, setDailyCode] = useState<string | null>(null);
  const [shop, setShop] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchDailyCode = async () => {
    try {
      const data = await businessAPI.generateQR();
      setDailyCode(data.daily_code);
      
      const shopData = await businessAPI.getMyShop();
      setShop(shopData);
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Erreur lors de la récupération du code';
      if (Platform.OS === 'web') {
        window.alert(message);
      } else {
        Alert.alert('Erreur', message);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => { 
    fetchDailyCode(); 
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchDailyCode();
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Code du jour</Text>
        <TouchableOpacity onPress={handleRefresh} style={styles.refreshButton}>
          {isRefreshing ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons name="refresh" size={24} color={COLORS.primary} />
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Shop Name */}
        {shop && (
          <Text style={styles.shopName}>{shop.name}</Text>
        )}

        {/* Instructions */}
        <View style={styles.instructionCard}>
          <Ionicons name="information-circle" size={24} color={COLORS.primary} />
          <Text style={styles.instructionText}>
            Affichez ce code dans votre commerce.{'\n'}
            Les visiteurs le saisiront pour valider leur visite.
          </Text>
        </View>

        {/* Daily Code Display */}
        {dailyCode ? (
          <View style={styles.codeContainer}>
            <Text style={styles.codeLabel}>CODE DU JOUR</Text>
            <View style={styles.codeBox}>
              {dailyCode.split('').map((char, index) => (
                <View key={index} style={styles.charBox}>
                  <Text style={styles.charText}>{char}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.codeDate}>
              Valable aujourd'hui uniquement
            </Text>
            <Text style={styles.codeNote}>
              Ce code change automatiquement chaque jour à minuit
            </Text>
          </View>
        ) : (
          <View style={styles.noCodeContainer}>
            <Ionicons name="alert-circle" size={48} color={COLORS.warning} />
            <Text style={styles.noCodeText}>
              Rechargez votre crédit pour obtenir le code du jour
            </Text>
            <TouchableOpacity 
              style={styles.rechargeButton}
              onPress={() => router.push('/(business)/pricing')}
            >
              <Text style={styles.rechargeButtonText}>Recharger</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Credit Balance */}
        {shop && (
          <View style={styles.creditCard}>
            <View style={styles.creditRow}>
              <Ionicons name="wallet" size={20} color={COLORS.primary} />
              <Text style={styles.creditLabel}>Crédit disponible</Text>
            </View>
            <Text style={styles.creditAmount}>{shop.credit_balance?.toFixed(2) || '0.00'}€</Text>
          </View>
        )}

        {/* Info Card */}
        <View style={styles.qrInfoCard}>
          <Ionicons name="information-circle" size={32} color={COLORS.textSecondary} />
          <View style={styles.qrInfoContent}>
            <Text style={styles.qrInfoTitle}>Comment ça marche ?</Text>
            <Text style={styles.qrInfoText}>
              Affichez ce code dans votre commerce.{'\n'}
              Les visiteurs le saisissent dans l'app pour valider leur visite.
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  refreshButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  shopName: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 20,
  },
  instructionCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryLight,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    alignItems: 'flex-start',
    gap: 12,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.primary,
    lineHeight: 20,
  },
  codeContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  codeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 16,
  },
  codeBox: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  charBox: {
    width: 64,
    height: 80,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  charText: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.white,
  },
  codeDate: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.success,
    marginBottom: 4,
  },
  codeNote: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  noCodeContainer: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 16,
    marginBottom: 24,
  },
  noCodeText: {
    fontSize: 16,
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 20,
  },
  rechargeButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
  },
  rechargeButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  creditCard: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    ...SHADOWS.small,
  },
  creditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  creditLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  creditAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.primary,
  },
  qrInfoCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.backgroundSecondary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 16,
  },
  qrInfoContent: {
    flex: 1,
  },
  qrInfoTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  qrInfoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
});
