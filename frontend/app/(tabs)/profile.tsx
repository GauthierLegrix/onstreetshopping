import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../lib/authStore';
import { COLORS, SHADOWS } from '../../lib/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Êtes-vous sûr de vouloir vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnexion', style: 'destructive', onPress: async () => { await logout(); router.replace('/'); } },
    ]);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profil</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.first_name?.charAt(0).toUpperCase() || 'U'}</Text>
          </View>
          <Text style={styles.userName}>{user?.first_name || 'Utilisateur'}</Text>
          <Text style={styles.userPhone}>{user?.phone || ''}</Text>
          <View style={styles.memberSince}>
            <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
            <Text style={styles.memberSinceText}>Membre depuis {user?.created_at ? formatDate(user.created_at) : 'récemment'}</Text>
          </View>
        </View>

        <View style={styles.walletSummary}>
          <View style={styles.walletIcon}>
            <Ionicons name="wallet" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.walletContent}>
            <Text style={styles.walletLabel}>Solde du portefeuille</Text>
            <Text style={styles.walletAmount}>{(user?.wallet_balance || 0).toFixed(2)} €</Text>
          </View>
          <TouchableOpacity style={styles.walletButton} onPress={() => router.push('/(tabs)/wallet')}>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>Informations</Text>
          <View style={styles.menuItem}>
            <View style={styles.menuItemIcon}><Ionicons name="person-outline" size={20} color={COLORS.primary} /></View>
            <View style={styles.menuItemContent}>
              <Text style={styles.menuItemLabel}>Prénom</Text>
              <Text style={styles.menuItemValue}>{user?.first_name || '-'}</Text>
            </View>
          </View>
          <View style={styles.menuItem}>
            <View style={styles.menuItemIcon}><Ionicons name="call-outline" size={20} color={COLORS.primary} /></View>
            <View style={styles.menuItemContent}>
              <Text style={styles.menuItemLabel}>Téléphone</Text>
              <Text style={styles.menuItemValue}>{user?.phone || '-'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>À propos</Text>
          <TouchableOpacity style={styles.menuItem}>
            <View style={styles.menuItemIcon}><Ionicons name="information-circle-outline" size={20} color={COLORS.primary} /></View>
            <View style={styles.menuItemContent}><Text style={styles.menuItemLabel}>Comment ça marche ?</Text></View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem}>
            <View style={styles.menuItemIcon}><Ionicons name="document-text-outline" size={20} color={COLORS.primary} /></View>
            <View style={styles.menuItemContent}><Text style={styles.menuItemLabel}>Conditions d'utilisation</Text></View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Déconnexion</Text>
        </TouchableOpacity>

        <Text style={styles.version}>On Street Shopping v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 32 },
  header: { paddingHorizontal: 16, paddingVertical: 16 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: COLORS.text },
  profileCard: { alignItems: 'center', paddingVertical: 24, marginHorizontal: 16, backgroundColor: COLORS.white, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  avatarText: { fontSize: 32, fontWeight: 'bold', color: COLORS.white },
  userName: { fontSize: 22, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  userPhone: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 12 },
  memberSince: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  memberSinceText: { fontSize: 12, color: COLORS.textSecondary },
  walletSummary: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 16, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  walletIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  walletContent: { flex: 1 },
  walletLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4 },
  walletAmount: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  walletButton: { padding: 8 },
  menuSection: { marginTop: 24, paddingHorizontal: 16 },
  menuSectionTitle: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  menuItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  menuItemIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  menuItemContent: { flex: 1 },
  menuItemLabel: { fontSize: 15, color: COLORS.text },
  menuItemValue: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: 16, marginTop: 32, backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: 12, padding: 16, gap: 8, borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' },
  logoutText: { fontSize: 16, fontWeight: '600', color: COLORS.error },
  version: { textAlign: 'center', fontSize: 12, color: COLORS.textLight, marginTop: 24 },
});
