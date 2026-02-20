import React, { useState, useEffect, useRef } from 'react';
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
import { visitAPI, authAPI } from '../../lib/api';
import { useAuthStore } from '../../lib/authStore';
import { useSearchCriteriaStore } from '../../lib/searchCriteriaStore';
import { COLORS, SHADOWS } from '../../lib/theme';

const { height } = Dimensions.get('window');

export default function ScanScreen() {
  const { updateWalletBalance } = useAuthStore();
  const { criteria } = useSearchCriteriaStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraActive, setCameraActive] = useState(true);
  const lastScannedRef = useRef<string>('');
  const processingRef = useRef(false);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    // Prevent multiple scans of same QR code
    if (processingRef.current || !cameraActive) return;
    if (lastScannedRef.current === data) return;
    
    processingRef.current = true;
    lastScannedRef.current = data;
    setScanned(true);
    setIsProcessing(true);
    setCameraActive(false);

    try {
      // Convert criteria to API format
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
      
      const userData = await authAPI.getMe();
      updateWalletBalance(userData.wallet_balance);
      
      setIsProcessing(false);
      
      // Format reward message based on score
      let message = `Score: ${visit.score}/100\n`;
      message += `Récompense: ${visit.reward_amount.toFixed(2)}€`;
      if (visit.score >= 50) {
        message += '\n\nExcellent matching !';
      }
      
      Alert.alert(
        `${visit.reward_type}`,
        `${visit.shop_name}\n\n${message}`,
        [{ 
          text: 'Super !', 
          onPress: () => { 
            // Reset for next scan
            setTimeout(() => {
              setScanned(false);
              lastScannedRef.current = '';
              processingRef.current = false;
              setCameraActive(true);
            }, 500);
          } 
        }],
        { cancelable: false }
      );
    } catch (error: any) {
      setIsProcessing(false);
      const message = error.response?.data?.detail || 'Erreur lors de la validation';
      
      Alert.alert(
        'Erreur', 
        message, 
        [{ 
          text: 'OK', 
          onPress: () => {
            // Reset for next scan after delay
            setTimeout(() => {
              setScanned(false);
              lastScannedRef.current = '';
              processingRef.current = false;
              setCameraActive(true);
            }, 1000);
          }
        }],
        { cancelable: false }
      );
    }
  };
          }
        }]
      );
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
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        />
        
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
            <Text style={styles.instructionText}>Présenté à l'entrée ou en caisse</Text>
          </View>
        </View>
        <View style={styles.instructionItem}>
          <View style={styles.instructionIcon}>
            <Ionicons name="wallet" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.instructionContent}>
            <Text style={styles.instructionTitle}>3. Gagnez de l'argent</Text>
            <Text style={styles.instructionText}>Vos gains sont crédités instantanément</Text>
          </View>
        </View>
      </View>

      {scanned && !isProcessing && (
        <TouchableOpacity style={styles.scanAgainButton} onPress={() => setScanned(false)}>
          <Ionicons name="refresh" size={20} color={COLORS.white} />
          <Text style={styles.scanAgainText}>Scanner à nouveau</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centeredContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  header: { paddingHorizontal: 16, paddingVertical: 16, alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.text, marginBottom: 4 },
  headerSubtitle: { fontSize: 14, color: COLORS.textSecondary },
  cameraContainer: { height: height * 0.35, marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: COLORS.backgroundSecondary },
  camera: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  scanArea: { width: 200, height: 200, position: 'relative' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: COLORS.primary },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  processingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.95)', justifyContent: 'center', alignItems: 'center' },
  processingText: { color: COLORS.text, fontSize: 16, marginTop: 16 },
  instructions: { flex: 1, paddingHorizontal: 16, paddingTop: 24 },
  instructionItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  instructionIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  instructionContent: { flex: 1 },
  instructionTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  instructionText: { fontSize: 13, color: COLORS.textSecondary },
  permissionIcon: { width: 120, height: 120, borderRadius: 60, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  permissionTitle: { fontSize: 20, fontWeight: '600', color: COLORS.text, marginBottom: 12, textAlign: 'center' },
  permissionText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 32, lineHeight: 22 },
  permissionButton: { backgroundColor: COLORS.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 12 },
  permissionButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '600' },
  scanAgainButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, marginHorizontal: 16, marginBottom: 16, paddingVertical: 14, borderRadius: 12, gap: 8 },
  scanAgainText: { color: COLORS.white, fontSize: 16, fontWeight: '600' },
});
