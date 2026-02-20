import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect } from 'expo-router';
import { visitAPI, authAPI } from '../../lib/api';
import { useAuthStore } from '../../lib/authStore';
import { useSearchCriteriaStore } from '../../lib/searchCriteriaStore';
import { COLORS, SHADOWS } from '../../lib/theme';

const { height } = Dimensions.get('window');

export default function ScanScreen() {
  const { updateWalletBalance } = useAuthStore();
  const { criteria } = useSearchCriteriaStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [scannerEnabled, setScannerEnabled] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const isProcessingRef = useRef(false);
  const scannedQRCodesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  // Re-enable scanner when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      setScannerEnabled(true);
      isProcessingRef.current = false;
      // Don't clear scannedQRCodes - keep them blocked for the session
      return () => {
        setScannerEnabled(false);
      };
    }, [])
  );

  const showSuccessAlert = (visit: any, qrCode: string) => {
    // Add to scanned codes so we don't scan it again
    scannedQRCodesRef.current.add(qrCode);
    
    let message = `Score: ${visit.score}/100\n`;
    message += `Récompense: ${visit.reward_amount.toFixed(2)}€`;
    if (visit.score >= 50) {
      message += '\n\nExcellent matching !';
    }
    
    Alert.alert(
      visit.reward_type,
      `${visit.shop_name}\n\n${message}`,
      [{ 
        text: 'Super !', 
        onPress: () => {
          // Re-enable scanner after delay
          setTimeout(() => {
            isProcessingRef.current = false;
            setScannerEnabled(true);
          }, 1500);
        } 
      }],
      { cancelable: false }
    );
  };

  const showErrorAlert = (message: string, qrCode: string) => {
    // If already validated today, add to blocked list
    if (message.includes('déjà validé')) {
      scannedQRCodesRef.current.add(qrCode);
    }
    
    Alert.alert(
      'Erreur', 
      message, 
      [{ 
        text: 'OK', 
        onPress: () => {
          // Re-enable scanner after longer delay for errors
          setTimeout(() => {
            isProcessingRef.current = false;
            setScannerEnabled(true);
          }, 2000);
        }
      }],
      { cancelable: false }
    );
  };

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    // Check if already processing or already scanned this QR code
    if (isProcessingRef.current) {
      return;
    }
    
    // Check if this QR was already scanned successfully
    if (scannedQRCodesRef.current.has(data)) {
      return;
    }
    
    // Immediately lock
    isProcessingRef.current = true;
    setScannerEnabled(false);
    setIsProcessing(true);

    try {
      const userCriteria = {
        product: criteria.product || '',
        categories: criteria.categories || [],
        budgets: criteria.budgets || [],
        events: criteria.events || [],
        brands: criteria.brands || [],
        sizes: criteria.sizes || [],
        distances: criteria.distances || [],
        behavioral: criteria.behavioral || [],
        weather: criteria.weather || [],
        ages: criteria.ages || [],
        genders: criteria.genders || [],
      };

      const visit = await visitAPI.validate(data, userCriteria);
      
      // Update wallet balance
      try {
        const userData = await authAPI.getMe();
        updateWalletBalance(userData.wallet_balance);
      } catch (e) {
        console.log('Failed to update wallet balance');
      }
      
      setIsProcessing(false);
      showSuccessAlert(visit, data);
      
    } catch (error: any) {
      setIsProcessing(false);
      const message = error.response?.data?.detail || 'Erreur lors de la validation';
      showErrorAlert(message, data);
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centeredContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centeredContainer}>
          <View style={styles.permissionIcon}>
            <Ionicons name="camera-outline" size={64} color={COLORS.textSecondary} />
          </View>
          <Text style={styles.permissionTitle}>Accès à la caméra requis</Text>
          <Text style={styles.permissionText}>
            Pour scanner les QR codes des commerces partenaires, nous avons besoin d'accéder à votre caméra.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Autoriser l'accès</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Scanner</Text>
        <Text style={styles.headerSubtitle}>Scannez le QR code du commerce</Text>
      </View>

      <View style={styles.cameraContainer}>
        {scannerEnabled ? (
          <CameraView
            style={styles.camera}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarCodeScanned}
          />
        ) : (
          <View style={[styles.camera, { backgroundColor: '#000' }]} />
        )}
        
        <View style={styles.overlay}>
          <View style={styles.scanArea}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
        </View>

        {isProcessing && (
          <View style={styles.processingOverlay}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.processingText}>Validation en cours...</Text>
          </View>
        )}
      </View>

      <View style={styles.instructions}>
        <View style={styles.instructionItem}>
          <View style={styles.instructionIcon}>
            <Ionicons name="walk" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.instructionContent}>
            <Text style={styles.instructionTitle}>1. Rendez-vous en boutique</Text>
            <Text style={styles.instructionText}>Trouvez un commerce partenaire sur la carte</Text>
          </View>
        </View>
        <View style={styles.instructionItem}>
          <View style={styles.instructionIcon}>
            <Ionicons name="qr-code" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.instructionContent}>
            <Text style={styles.instructionTitle}>2. Scannez le QR code</Text>
            <Text style={styles.instructionText}>Présentez votre téléphone devant le code</Text>
          </View>
        </View>
        <View style={styles.instructionItem}>
          <View style={styles.instructionIcon}>
            <Ionicons name="wallet" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.instructionContent}>
            <Text style={styles.instructionTitle}>3. Recevez votre récompense</Text>
            <Text style={styles.instructionText}>L'argent est crédité instantanément</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centeredContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  header: { padding: 20, paddingBottom: 16 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: COLORS.text },
  headerSubtitle: { fontSize: 15, color: COLORS.textSecondary, marginTop: 4 },
  cameraContainer: { flex: 1, marginHorizontal: 20, borderRadius: 24, overflow: 'hidden', position: 'relative' },
  camera: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  scanArea: { width: 250, height: 250, position: 'relative' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: COLORS.white },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  processingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  processingText: { color: COLORS.white, fontSize: 16, marginTop: 16, fontWeight: '600' },
  instructions: { padding: 20, gap: 16 },
  instructionItem: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  instructionIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  instructionContent: { flex: 1 },
  instructionTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  instructionText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  permissionIcon: { width: 120, height: 120, borderRadius: 60, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  permissionTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: 12 },
  permissionText: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  permissionButton: { backgroundColor: COLORS.primary, paddingHorizontal: 32, paddingVertical: 16, borderRadius: 12 },
  permissionButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '600' },
});
