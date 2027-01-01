import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AboutHelpCircleModal from '../components/AboutHelpCircleModal';
import {
  ClayAvatar,
  ClayButton,
  ClayCard,
  ClayInput,
} from '../components/ClayUI';
import { api } from '../services/apiClient';
import { CLAY, clayShadow } from '../theme/clay';

export default function ProfileScreen({ user, onUpdated, onLogout, onAccountDeleted }) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [neighborhood, setNeighborhood] = useState(user?.neighborhood || '');
  const [city, setCity] = useState(user?.city || '');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [showAbout, setShowAbout] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [supportEmail, setSupportEmail] = useState(user?.email || '');
  const [supportPhone, setSupportPhone] = useState(user?.phone || '');
  const [supportMsg, setSupportMsg] = useState('');
  const [supportBusy, setSupportBusy] = useState(false);
  const [supportErr, setSupportErr] = useState('');
  const [supportDone, setSupportDone] = useState('');

  async function handleSupportSubmit() {
    setSupportErr('');
    setSupportDone('');
    const trimmedEmail = supportEmail.trim();
    const cleanPhone = supportPhone.replace(/[^0-9]/g, '').slice(0, 10);
    const trimmedMsg = supportMsg.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setSupportErr('Please enter a valid email address.');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      setSupportErr('Phone number must be exactly 10 digits (without +91).');
      return;
    }
    if (trimmedMsg.length < 5) {
      setSupportErr('Please write your query or complaint (at least 5 characters).');
      return;
    }

    setSupportBusy(true);
    try {
      const res = await api.submitSupport({
        email: trimmedEmail,
        phone: cleanPhone,
        message: trimmedMsg,
      });
      setSupportMsg('');
      setSupportDone(res.message || 'Your query has been sent to HelpCircle Support!');
    } catch (e) {
      setSupportErr(e.message || 'Could not send message right now.');
    } finally {
      setSupportBusy(false);
    }
  }

  async function handleSave() {
    setError('');
    setNotice('');

    if (!name.trim()) {
      setError('Full name cannot be empty.');
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      setError('Phone number must be exactly 10 digits (without +91).');
      return;
    }
    if (!neighborhood.trim() || !city.trim()) {
      setError('Area and city cannot be empty.');
      return;
    }
    if (!/^\d{6}$/.test(pincode)) {
      setError('Pincode must be exactly 6 digits.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateProfile({
        name: name.trim(),
        phone,
        neighborhood: neighborhood.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        bio: bio.trim(),
      });
      onUpdated(res.user);
      setNotice('Profile saved!');
    } catch (e) {
      setError(e.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  }

  async function performDeleteAccount() {
    setDeleting(true);
    setError('');
    try {
      await api.deleteAccount();
      await onAccountDeleted();
    } catch (e) {
      setError(e.message || 'Could not delete account');
    } finally {
      setDeleting(false);
    }
  }

  function confirmDelete() {
    if (Platform.OS === 'web') {
      performDeleteAccount();
      return;
    }
    Alert.alert(
      'Delete Account',
      'Are you sure you want to permanently delete your HelpCircle account and all data? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: performDeleteAccount },
      ]
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <ClayCard style={styles.headerCard}>
        <View style={styles.headerRow}>
          <ClayAvatar name={user?.name} size={62} />
          <View style={styles.headerInfo}>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={styles.email}>{user?.email}</Text>
            <View style={styles.statsRow}>
              <Text style={styles.statText}>
                ★ {Number(user?.rating_avg || 0).toFixed(1)} ({user?.rating_count || 0})
              </Text>
              <Text style={styles.statText}>
                • {user?.completed_tasks_count || 0} completed
              </Text>
            </View>
          </View>
          <Pressable
            onPress={onLogout}
            style={({ pressed }) => [
              styles.topLogoutBtn,
              clayShadow(pressed ? 1 : 4),
              pressed && { transform: [{ translateY: 1 }] },
            ]}
          >
            <Ionicons
              name="log-out-outline"
              size={14}
              color="#FFFFFF"
              style={{ marginRight: 5 }}
            />
            <Text style={styles.topLogoutText}>Log Out</Text>
          </Pressable>
        </View>
      </ClayCard>

      <ClayCard style={{ marginBottom: 14 }}>
        <Text style={styles.sectionTitle}>Your Single Unified Profile</Text>
        {notice ? (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <ClayInput label="Full Name" value={name} onChangeText={setName} />
        <ClayInput
          label="Mobile Number (10 digits, no +91)"
          keyboardType="number-pad"
          maxLength={10}
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/[^0-9]/g, '').slice(0, 10))}
        />
        <ClayInput
          label="Area / Neighborhood"
          value={neighborhood}
          onChangeText={setNeighborhood}
        />
        <View style={styles.twoCol}>
          <ClayInput
            label="City"
            value={city}
            onChangeText={setCity}
            style={{ flex: 1, marginRight: 8 }}
          />
          <ClayInput
            label="Pincode"
            keyboardType="number-pad"
            maxLength={6}
            value={pincode}
            onChangeText={(v) => setPincode(v.replace(/[^0-9]/g, '').slice(0, 6))}
            style={{ width: 120 }}
          />
        </View>
        <ClayInput
          label="Bio / Skills"
          multiline
          value={bio}
          onChangeText={setBio}
        />

        <ClayButton
          title="Save Profile"
          icon="checkmark-outline"
          loading={saving}
          onPress={handleSave}
        />
      </ClayCard>

      <ClayButton
        title="Contact Us / Support"
        icon="chatbox-ellipses-outline"
        variant="soft"
        onPress={() => {
          setSupportEmail(user?.email || '');
          setSupportPhone(phone || user?.phone || '');
          setSupportErr('');
          setSupportDone('');
          setShowSupport(true);
        }}
        style={{ marginBottom: 10 }}
      />

      <ClayButton
        title="How HelpCircle Works (Examples)"
        icon="help-circle-outline"
        variant="soft"
        onPress={() => setShowAbout(true)}
        style={{ marginBottom: 10 }}
      />

      <ClayButton
        title="Log Out"
        icon="log-out-outline"
        variant="secondary"
        onPress={onLogout}
        style={{ marginBottom: 10 }}
      />

      <ClayButton
        title="Delete Account"
        icon="trash-outline"
        variant="danger"
        loading={deleting}
        onPress={confirmDelete}
      />

      <AboutHelpCircleModal
        visible={showAbout}
        onClose={() => setShowAbout(false)}
      />

      <Modal
        visible={showSupport}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSupport(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={[styles.modalSheet, clayShadow(12)]}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Contact Us / Support</Text>
                <Pressable
                  onPress={() => setShowSupport(false)}
                  style={styles.modalCloseBtn}
                >
                  <Ionicons name="close" size={20} color={CLAY.text} />
                </Pressable>
              </View>
              <Text style={styles.modalSub}>
                Have a query or complaint? Send it directly to the HelpCircle admin team (adityaranacode@gmail.com).
              </Text>

              {supportDone ? (
                <View style={styles.noticeBox}>
                  <Text style={styles.noticeText}>{supportDone}</Text>
                </View>
              ) : null}
              {supportErr ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{supportErr}</Text>
                </View>
              ) : null}

              <ClayInput
                label="Your Email"
                icon="mail-outline"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="you@example.com"
                value={supportEmail}
                onChangeText={setSupportEmail}
              />

              <ClayInput
                label="Mobile Number (10 digits, no +91)"
                icon="call-outline"
                keyboardType="number-pad"
                maxLength={10}
                placeholder="e.g., 9876543210"
                value={supportPhone}
                onChangeText={(v) => setSupportPhone(v.replace(/[^0-9]/g, '').slice(0, 10))}
              />

              <ClayInput
                label="Query / Complaint"
                placeholder="Describe your issue or question..."
                multiline
                value={supportMsg}
                onChangeText={setSupportMsg}
              />

              <ClayButton
                title="Send to Admin"
                icon="send-outline"
                loading={supportBusy}
                onPress={handleSupportSubmit}
                style={{ marginBottom: 10 }}
              />
              <ClayButton
                title="Close"
                variant="soft"
                onPress={() => setShowSupport(false)}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  headerCard: {
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 14,
  },
  name: {
    fontSize: 19,
    fontWeight: '900',
    color: CLAY.text,
  },
  email: {
    fontSize: 13,
    color: CLAY.textMuted,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  statText: {
    fontSize: 13,
    fontWeight: '700',
    color: CLAY.primaryLip,
    marginRight: 8,
  },
  topLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CLAY.coral,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 3,
    borderRightWidth: 2,
    borderTopColor: '#F37A7A',
    borderLeftColor: '#F37A7A',
    borderBottomColor: CLAY.coralLip,
    borderRightColor: CLAY.coralLip,
    marginLeft: 8,
  },
  topLogoutText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  twoCol: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: CLAY.text,
    marginBottom: 12,
  },
  noticeBox: {
    backgroundColor: CLAY.greenSoft,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  noticeText: {
    color: CLAY.greenText,
    fontWeight: '700',
    fontSize: 13,
  },
  errorBox: {
    backgroundColor: CLAY.coralSoft,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    color: CLAY.coralText,
    fontWeight: '700',
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 42, 36, 0.45)',
    justifyContent: 'center',
    padding: 18,
  },
  modalSheet: {
    backgroundColor: CLAY.surface,
    borderRadius: 26,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: CLAY.text,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: CLAY.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSub: {
    fontSize: 13,
    lineHeight: 19,
    color: CLAY.textMuted,
    marginBottom: 14,
  },
});
