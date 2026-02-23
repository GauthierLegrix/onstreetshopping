import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  TextInput,
  ActivityIndicator,
  Image,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../lib/authStore';
import { authAPI } from '../../lib/api';
import { COLORS, SHADOWS } from '../../lib/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, setAuth, token } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Editable fields
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [address, setAddress] = useState(user?.address || '');
  const [iban, setIban] = useState(user?.iban || '');
  const [bic, setBic] = useState(user?.bic || '');
  const [lydiaId, setLydiaId] = useState(user?.lydia_id || '');
  const [idCardFront, setIdCardFront] = useState<string | null>(user?.id_card_front || null);
  const [idCardBack, setIdCardBack] = useState<string | null>(user?.id_card_back || null);
  
  // Withdrawal modal
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<'bank_transfer' | 'western_union' | 'lydia'>('bank_transfer');
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  useEffect(() => {
    // Sync state when user changes
    if (user) {
      setFirstName(user.first_name || '');
      setLastName(user.last_name || '');
      setAddress(user.address || '');
      setIban(user.iban || '');
      setBic(user.bic || '');
      setLydiaId(user.lydia_id || '');
      setIdCardFront(user.id_card_front || null);
      setIdCardBack(user.id_card_back || null);
    }
  }, [user]);

  const handleLogout = async () => {
    console.log('handleLogout called - Platform:', Platform.OS);
    if (Platform.OS === 'web') {
      try {
        console.log('Calling logout...');
        await logout();
        console.log('Logout complete, redirecting...');
        window.location.href = '/';
      } catch (error) {
        console.error('Logout error:', error);
      }
    } else {
      Alert.alert('Déconnexion', 'Êtes-vous sûr de vouloir vous déconnecter ?', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Déconnexion', style: 'destructive', onPress: async () => { await logout(); router.replace('/'); } },
      ]);
    }
  };

  const pickImage = async (side: 'front' | 'back') => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      if (side === 'front') {
        setIdCardFront(base64Image);
      } else {
        setIdCardBack(base64Image);
      }
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          address: address,
          iban: iban,
          bic: bic,
          lydia_id: lydiaId,
          id_card_front: idCardFront,
          id_card_back: idCardBack,
        }),
      });
      
      if (response.ok) {
        const updatedUser = await response.json();
        await setAuth(updatedUser, token!);
        Alert.alert('Succès', 'Votre profil a été mis à jour');
        setIsEditing(false);
      } else {
        Alert.alert('Erreur', 'Impossible de mettre à jour le profil');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de mettre à jour le profil');
    } finally {
      setIsSaving(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    
    if (isNaN(amount) || amount < 20) {
      Alert.alert('Erreur', 'Le montant minimum de retrait est de 20€');
      return;
    }
    
    if (amount > (user?.wallet_balance || 0)) {
      Alert.alert('Erreur', 'Solde insuffisant');
      return;
    }

    setIsWithdrawing(true);
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/wallet/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: amount,
          method: withdrawMethod,
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        Alert.alert('Succès', data.message);
        setShowWithdrawModal(false);
        setWithdrawAmount('');
        // Refresh user data
        const userData = await authAPI.getMe();
        await setAuth(userData, token!);
      } else {
        Alert.alert('Erreur', data.detail || 'Impossible de traiter le retrait');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de traiter le retrait');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const canWithdraw = (user?.wallet_balance || 0) >= 20;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={{ flex: 1 }}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Mon Profil</Text>
            <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
              <Ionicons name={isEditing ? "close" : "create-outline"} size={24} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          {/* Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user?.first_name?.charAt(0).toUpperCase() || 'U'}</Text>
            </View>
            {isEditing ? (
              <View style={styles.nameInputs}>
                <TextInput
                  style={styles.nameInput}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Prénom"
                  placeholderTextColor={COLORS.textLight}
                />
                <TextInput
                  style={styles.nameInput}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Nom"
                  placeholderTextColor={COLORS.textLight}
                />
              </View>
            ) : (
              <>
                <Text style={styles.userName}>{user?.first_name} {user?.last_name}</Text>
                <Text style={styles.userPhone}>{user?.phone || ''}</Text>
              </>
            )}
            <View style={styles.memberSince}>
              <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.memberSinceText}>Membre depuis {user?.created_at ? formatDate(user.created_at) : 'récemment'}</Text>
            </View>
          </View>

          {/* Wallet Summary with Withdraw */}
          <View style={styles.walletCard}>
            <View style={styles.walletHeader}>
              <View style={styles.walletIcon}>
                <Ionicons name="wallet" size={24} color={COLORS.primary} />
              </View>
              <View style={styles.walletContent}>
                <Text style={styles.walletLabel}>Solde disponible</Text>
                <Text style={styles.walletAmount}>{(user?.wallet_balance || 0).toFixed(2)} €</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={[styles.withdrawButton, !canWithdraw && styles.withdrawButtonDisabled]} 
              onPress={() => setShowWithdrawModal(true)}
              disabled={!canWithdraw}
            >
              <Ionicons name="arrow-down-circle" size={20} color={COLORS.white} />
              <Text style={styles.withdrawButtonText}>Retirer</Text>
            </TouchableOpacity>
            {!canWithdraw && (
              <Text style={styles.withdrawHint}>Minimum 20€ pour retirer</Text>
            )}
          </View>

          {/* Banking Info Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Informations bancaires</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>IBAN</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={iban}
                  onChangeText={setIban}
                  placeholder="FR76 XXXX XXXX XXXX XXXX XXXX XXX"
                  placeholderTextColor={COLORS.textLight}
                  autoCapitalize="characters"
                />
              ) : (
                <Text style={styles.inputValue}>{iban || 'Non renseigné'}</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>BIC</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={bic}
                  onChangeText={setBic}
                  placeholder="BNPAFRPP"
                  placeholderTextColor={COLORS.textLight}
                  autoCapitalize="characters"
                />
              ) : (
                <Text style={styles.inputValue}>{bic || 'Non renseigné'}</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Adresse</Text>
              {isEditing ? (
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Votre adresse complète"
                  placeholderTextColor={COLORS.textLight}
                  multiline
                  numberOfLines={3}
                />
              ) : (
                <Text style={styles.inputValue}>{address || 'Non renseignée'}</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Identifiant Lydia</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={lydiaId}
                  onChangeText={setLydiaId}
                  placeholder="Votre numéro ou email Lydia"
                  placeholderTextColor={COLORS.textLight}
                  autoCapitalize="none"
                />
              ) : (
                <Text style={styles.inputValue}>{lydiaId || 'Non renseigné'}</Text>
              )}
            </View>
          </View>

          {/* ID Card Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Carte d'identité</Text>
            <Text style={styles.sectionHint}>Nécessaire pour les retraits par Western Union</Text>
            
            <View style={styles.idCardsRow}>
              <TouchableOpacity 
                style={styles.idCardBox} 
                onPress={() => isEditing && pickImage('front')}
                disabled={!isEditing}
              >
                {idCardFront ? (
                  <Image source={{ uri: idCardFront }} style={styles.idCardImage} />
                ) : (
                  <View style={styles.idCardPlaceholder}>
                    <Ionicons name="card-outline" size={32} color={COLORS.textLight} />
                    <Text style={styles.idCardLabel}>Recto</Text>
                  </View>
                )}
                {isEditing && (
                  <View style={styles.idCardEditBadge}>
                    <Ionicons name="camera" size={16} color={COLORS.white} />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.idCardBox} 
                onPress={() => isEditing && pickImage('back')}
                disabled={!isEditing}
              >
                {idCardBack ? (
                  <Image source={{ uri: idCardBack }} style={styles.idCardImage} />
                ) : (
                  <View style={styles.idCardPlaceholder}>
                    <Ionicons name="card-outline" size={32} color={COLORS.textLight} />
                    <Text style={styles.idCardLabel}>Verso</Text>
                  </View>
                )}
                {isEditing && (
                  <View style={styles.idCardEditBadge}>
                    <Ionicons name="camera" size={16} color={COLORS.white} />
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Save Button */}
          {isEditing && (
            <TouchableOpacity 
              style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} 
              onPress={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.saveButtonText}>Enregistrer les modifications</Text>
              )}
            </TouchableOpacity>
          )}

          {/* Logout Button */}
          {Platform.OS === 'web' ? (
            <button 
              onClick={handleLogout}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                backgroundColor: '#FEF2F2',
                border: '1px solid #EF4444',
                borderRadius: 12,
                padding: '16px 24px',
                marginTop: 16,
                cursor: 'pointer',
                width: '100%',
              }}
            >
              <Ionicons name="log-out-outline" size={20} color="#EF4444" />
              <span style={{ color: '#EF4444', fontSize: 16, fontWeight: '600' }}>Déconnexion</span>
            </button>
          ) : (
            <Pressable 
              style={styles.logoutButton} 
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
              <Text style={styles.logoutText}>Déconnexion</Text>
            </Pressable>
          )}

          <Text style={styles.version}>On Street Shopping v1.0.0</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Withdrawal Modal */}
      <Modal visible={showWithdrawModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Retirer de l'argent</Text>
              <TouchableOpacity onPress={() => setShowWithdrawModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.modalBalance}>Solde disponible: {(user?.wallet_balance || 0).toFixed(2)}€</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Montant à retirer (min. 20€)</Text>
                <TextInput
                  style={styles.input}
                  value={withdrawAmount}
                  onChangeText={setWithdrawAmount}
                  placeholder="20.00"
                  placeholderTextColor={COLORS.textLight}
                  keyboardType="decimal-pad"
                />
              </View>

              <Text style={styles.label}>Méthode de retrait</Text>
              <View style={styles.methodOptions}>
                <TouchableOpacity 
                  style={[styles.methodOption, withdrawMethod === 'bank_transfer' && styles.methodOptionActive]}
                  onPress={() => setWithdrawMethod('bank_transfer')}
                >
                  <Ionicons name="card" size={24} color={withdrawMethod === 'bank_transfer' ? COLORS.white : COLORS.primary} />
                  <Text style={[styles.methodText, withdrawMethod === 'bank_transfer' && styles.methodTextActive]}>Virement bancaire</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.methodOption, withdrawMethod === 'western_union' && styles.methodOptionActive]}
                  onPress={() => setWithdrawMethod('western_union')}
                >
                  <Ionicons name="globe" size={24} color={withdrawMethod === 'western_union' ? COLORS.white : COLORS.primary} />
                  <Text style={[styles.methodText, withdrawMethod === 'western_union' && styles.methodTextActive]}>Western Union</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.methodOption, withdrawMethod === 'lydia' && styles.methodOptionActive]}
                  onPress={() => setWithdrawMethod('lydia')}
                >
                  <Ionicons name="phone-portrait" size={24} color={withdrawMethod === 'lydia' ? COLORS.white : COLORS.primary} />
                  <Text style={[styles.methodText, withdrawMethod === 'lydia' && styles.methodTextActive]}>Lydia</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity 
                style={[styles.confirmWithdrawButton, isWithdrawing && styles.confirmWithdrawButtonDisabled]} 
                onPress={handleWithdraw}
                disabled={isWithdrawing}
              >
                {isWithdrawing ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.confirmWithdrawText}>Confirmer le retrait</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: COLORS.text },
  profileCard: { alignItems: 'center', paddingVertical: 24, marginHorizontal: 16, backgroundColor: COLORS.white, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  avatarText: { fontSize: 32, fontWeight: 'bold', color: COLORS.white },
  nameInputs: { flexDirection: 'row', gap: 8, marginBottom: 12, paddingHorizontal: 16 },
  nameInput: { flex: 1, backgroundColor: COLORS.backgroundSecondary, borderRadius: 8, padding: 10, fontSize: 16, color: COLORS.text, textAlign: 'center', borderWidth: 1, borderColor: COLORS.border },
  userName: { fontSize: 22, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  userPhone: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 12 },
  memberSince: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  memberSinceText: { fontSize: 12, color: COLORS.textSecondary },
  walletCard: { marginHorizontal: 16, marginTop: 16, backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.small },
  walletHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  walletIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.backgroundSecondary, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  walletContent: { flex: 1 },
  walletLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4 },
  walletAmount: { fontSize: 24, fontWeight: 'bold', color: COLORS.primary },
  withdrawButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.success, paddingVertical: 12, borderRadius: 12, gap: 8 },
  withdrawButtonDisabled: { backgroundColor: COLORS.textLight },
  withdrawButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  withdrawHint: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8 },
  section: { marginTop: 24, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  sectionHint: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 16 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 8 },
  input: { backgroundColor: COLORS.white, borderRadius: 12, padding: 14, fontSize: 16, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border },
  inputValue: { fontSize: 16, color: COLORS.text, backgroundColor: COLORS.backgroundSecondary, padding: 14, borderRadius: 12 },
  textArea: { height: 80, textAlignVertical: 'top' },
  idCardsRow: { flexDirection: 'row', gap: 12 },
  idCardBox: { flex: 1, aspectRatio: 1.5, backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden', position: 'relative' },
  idCardPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  idCardLabel: { fontSize: 12, color: COLORS.textLight, marginTop: 8 },
  idCardImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  idCardEditBadge: { position: 'absolute', bottom: 8, right: 8, backgroundColor: COLORS.primary, width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  saveButton: { backgroundColor: COLORS.primary, marginHorizontal: 16, marginTop: 24, paddingVertical: 16, borderRadius: 12, alignItems: 'center', ...SHADOWS.small },
  saveButtonDisabled: { opacity: 0.7 },
  saveButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: 16, marginTop: 24, backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: 12, padding: 16, gap: 8, borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' },
  logoutText: { fontSize: 16, fontWeight: '600', color: COLORS.error },
  version: { textAlign: 'center', fontSize: 12, color: COLORS.textLight, marginTop: 24 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 20, fontWeight: '600', color: COLORS.text },
  modalBody: { padding: 20 },
  modalBalance: { fontSize: 16, fontWeight: '600', color: COLORS.primary, marginBottom: 20, textAlign: 'center' },
  methodOptions: { gap: 12, marginBottom: 24 },
  methodOption: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: COLORS.backgroundSecondary, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  methodOptionActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  methodText: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
  methodTextActive: { color: COLORS.white },
  confirmWithdrawButton: { backgroundColor: COLORS.success, paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  confirmWithdrawButtonDisabled: { opacity: 0.7 },
  confirmWithdrawText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
});
