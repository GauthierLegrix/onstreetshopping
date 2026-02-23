import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  Keyboard,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { visitAPI } from '../../lib/api';
import { useAuthStore } from '../../lib/authStore';
import { COLORS, SHADOWS } from '../../lib/theme';

export default function ScanScreen() {
  const { updateWalletBalance, user } = useAuthStore();
  const [code, setCode] = useState(['', '', '', '', '']);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleCodeChange = (value: string, index: number) => {
    // Only allow alphanumeric characters
    const cleanValue = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    
    if (cleanValue.length <= 1) {
      const newCode = [...code];
      newCode[index] = cleanValue;
      setCode(newCode);
      
      // Auto-focus next input
      if (cleanValue && index < 4) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    // Handle backspace to go to previous input
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleValidate = async () => {
    const fullCode = code.join('');
    
    if (fullCode.length !== 4) {
      showAlert('Code incomplet', 'Veuillez entrer les 4 caractères du code');
      return;
    }

    setIsProcessing(true);
    setResult(null);
    Keyboard.dismiss();

    try {
      const response = await visitAPI.validateVisit(fullCode);
      
      // Update wallet balance
      if (response.new_balance !== undefined) {
        updateWalletBalance(response.new_balance);
      }

      setResult({
        success: true,
        shopName: response.shop_name,
        reward: response.reward_amount,
        score: response.score,
        message: response.reward_type
      });

      // Clear code for next scan
      setCode(['', '', '', '']);

    } catch (error: any) {
      const message = error.response?.data?.detail || 'Code invalide ou expiré';
      setResult({
        success: false,
        message: message
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setCode(['', '', '', '', '']);
    setResult(null);
    inputRefs.current[0]?.focus();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="qr-code" size={28} color={COLORS.primary} />
        <Text style={styles.headerTitle}>Valider ma visite</Text>
      </View>

      <View style={styles.content}>
        {/* Instructions */}
        <View style={styles.instructionCard}>
          <View style={styles.instructionStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>Repérez le code affiché dans le commerce</Text>
          </View>
          <View style={styles.instructionStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>Entrez le code à 5 caractères affiché</Text>
          </View>
          <View style={styles.instructionStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>Validez pour recevoir votre récompense</Text>
          </View>
        </View>

        {/* Code Input */}
        <View style={styles.codeSection}>
          <Text style={styles.codeLabel}>CODE DU COMMERCE</Text>
          <View style={styles.codeInputContainer}>
            {[0, 1, 2, 3, 4].map((index) => (
              <TextInput
                key={index}
                ref={(ref) => (inputRefs.current[index] = ref)}
                style={[
                  styles.codeInput,
                  code[index] ? styles.codeInputFilled : null
                ]}
                value={code[index]}
                onChangeText={(value) => handleCodeChange(value, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                maxLength={1}
                autoCapitalize="characters"
                autoCorrect={false}
                keyboardType="default"
                selectTextOnFocus
              />
            ))}
          </View>
        </View>

        {/* Validate Button */}
        <TouchableOpacity
          style={[
            styles.validateButton,
            code.join('').length !== 5 && styles.validateButtonDisabled
          ]}
          onPress={handleValidate}
          disabled={isProcessing || code.join('').length !== 5}
        >
          {isProcessing ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={24} color={COLORS.white} />
              <Text style={styles.validateButtonText}>Valider ma visite</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Result */}
        {result && (
          <View style={[
            styles.resultCard,
            result.success ? styles.resultSuccess : styles.resultError
          ]}>
            <Ionicons 
              name={result.success ? "checkmark-circle" : "close-circle"} 
              size={48} 
              color={result.success ? COLORS.success : COLORS.error} 
            />
            
            {result.success ? (
              <>
                <Text style={styles.resultTitle}>Visite validée !</Text>
                <Text style={styles.resultShop}>{result.shopName}</Text>
                <View style={styles.rewardBox}>
                  <Text style={styles.rewardLabel}>Récompense</Text>
                  <Text style={styles.rewardAmount}>+{result.reward?.toFixed(2)}€</Text>
                </View>
                {result.score !== undefined && (
                  <Text style={styles.resultScore}>Score: {result.score}/100</Text>
                )}
              </>
            ) : (
              <>
                <Text style={styles.resultTitle}>Erreur</Text>
                <Text style={styles.resultMessage}>{result.message}</Text>
              </>
            )}

            <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
              <Text style={styles.resetButtonText}>Nouvelle visite</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Wallet Balance */}
        <View style={styles.walletCard}>
          <Ionicons name="wallet" size={20} color={COLORS.primary} />
          <Text style={styles.walletLabel}>Mon portefeuille</Text>
          <Text style={styles.walletAmount}>{user?.wallet_balance?.toFixed(2) || '0.00'}€</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  instructionCard: {
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    ...SHADOWS.small,
  },
  instructionStep: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },
  codeSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  codeLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  codeInputContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  codeInput: {
    width: 60,
    height: 72,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    color: COLORS.text,
  },
  codeInputFilled: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  validateButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
    ...SHADOWS.medium,
  },
  validateButtonDisabled: {
    backgroundColor: COLORS.textLight,
  },
  validateButtonText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
  },
  resultCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  resultSuccess: {
    backgroundColor: '#E8F5E9',
  },
  resultError: {
    backgroundColor: '#FFEBEE',
  },
  resultTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 8,
  },
  resultShop: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  rewardBox: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  rewardLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  rewardAmount: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.success,
  },
  resultScore: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  resultMessage: {
    fontSize: 15,
    color: COLORS.error,
    textAlign: 'center',
    marginTop: 8,
  },
  resetButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
  },
  resetButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  walletCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 12,
    gap: 10,
    ...SHADOWS.small,
  },
  walletLabel: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  walletAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
