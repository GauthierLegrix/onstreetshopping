import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { businessAPI } from '../../lib/api';
import { COLORS } from '../../lib/theme';

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const { session_id } = useLocalSearchParams<{ session_id: string }>();
  const [status, setStatus] = useState<'checking' | 'success' | 'error'>('checking');
  const [customersAdded, setCustomersAdded] = useState(0);

  useEffect(() => {
    const checkStatus = async () => {
      if (!session_id) {
        setStatus('error');
        return;
      }

      let attempts = 0;
      const maxAttempts = 5;

      const poll = async () => {
        try {
          const result = await businessAPI.getPaymentStatus(session_id);
          if (result.status === 'paid') {
            setStatus('success');
            setCustomersAdded(result.customers_added || 0);
            setTimeout(() => router.replace('/(business)/dashboard'), 3000);
          } else if (attempts < maxAttempts) {
            attempts++;
            setTimeout(poll, 2000);
          } else {
            setStatus('error');
          }
        } catch (error) {
          setStatus('error');
        }
      };

      poll();
    };

    checkStatus();
  }, [session_id]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {status === 'checking' && (
          <>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.title}>Vérification du paiement...</Text>
            <Text style={styles.subtitle}>Veuillez patienter</Text>
          </>
        )}

        {status === 'success' && (
          <>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={80} color={COLORS.success} />
            </View>
            <Text style={styles.title}>Paiement réussi !</Text>
            <Text style={styles.subtitle}>
              {customersAdded} visiteurs ont été ajoutés à votre forfait
            </Text>
            <Text style={styles.redirect}>Redirection vers le tableau de bord...</Text>
          </>
        )}

        {status === 'error' && (
          <>
            <View style={styles.errorIcon}>
              <Ionicons name="close-circle" size={80} color={COLORS.error} />
            </View>
            <Text style={styles.title}>Erreur de paiement</Text>
            <Text style={styles.subtitle}>Le paiement n'a pas pu être vérifié</Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  successIcon: { marginBottom: 24 },
  errorIcon: { marginBottom: 24 },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 16, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8 },
  redirect: { fontSize: 14, color: COLORS.textLight, marginTop: 24 },
});
