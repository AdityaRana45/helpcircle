import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ClayBackButton,
  ClayButton,
  ClayCard,
  ClayInput,
  ClayPill,
} from '../components/ClayUI';
import { api, setApiToken } from '../services/apiClient';
import { CLAY, clayShadow } from '../theme/clay';

export default function AuthScreen({ initialMode = 'login', onBack, onSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot'
  const [forgotStep, setForgotStep] = useState('email'); // 'email' | 'otp'
  const [name, setName] = useState('');
  const [loginOrEmail, setLoginOrEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [bio, setBio] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';

  function handlePhoneChange(val) {
    setPhone(val.replace(/[^0-9]/g, '').slice(0, 10));
  }

  function handlePincodeChange(val) {
    setPincode(val.replace(/[^0-9]/g, '').slice(0, 6));
  }

  async function handleSubmit() {
    setError('');
    setNotice('');
    if (isRegister) {
      if (!name.trim() || !loginOrEmail.trim()) {
        setError('Please enter your full name and email.');
        return;
      }
      if (!/^\d{10}$/.test(phone)) {
        setError('Phone number must be exactly 10 digits (without +91).');
        return;
      }
      if (!neighborhood.trim() || !city.trim()) {
        setError('Please enter your area and city.');
        return;
      }
      if (!/^\d{6}$/.test(pincode)) {
        setError('Please enter a valid 6-digit pincode.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please confirm you are 18+ and accept the Terms & Privacy Policy.');
        return;
      }
    } else if (!loginOrEmail.trim() || !password) {
      setError('Enter your email or 10-digit phone number and password.');
      return;
    }

    setLoading(true);
    try {
      const res = isRegister
        ? await api.register({
            name: name.trim(),
            email: loginOrEmail.trim(),
            phone,
            neighborhood: neighborhood.trim(),
            city: city.trim(),
            pincode,
            bio: bio.trim(),
            password,
            accepted_terms: true,
          })
        : await api.login({
            login: loginOrEmail.trim(),
            password,
          });

      setApiToken(res.token);
      await onSuccess(res.token, res.user);
    } catch (e) {
      setError(
        e.message || 'Could not reach server. Make sure Laravel backend is running.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp() {
    setError('');
    setNotice('');
    if (!loginOrEmail.trim() || !loginOrEmail.includes('@')) {
      setError('Enter a valid email address to receive your OTP.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPassword(loginOrEmail.trim());
      setNotice(
        res.message || 'If an account exists for that email, an OTP has been sent.'
      );
      setForgotStep('otp');
    } catch (e) {
      setError(e.message || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    setError('');
    setNotice('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit OTP from your email.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.resetPassword({
        email: loginOrEmail.trim(),
        otp: otp.trim(),
        password: newPassword,
      });
      setMode('login');
      setForgotStep('email');
      setOtp('');
      setPassword(newPassword);
      setNewPassword('');
      setNotice(res.message || 'Password updated! You can now log in.');
    } catch (e) {
      setError(e.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(email) {
    setMode('login');
    setLoginOrEmail(email);
    setPassword('password123');
    setError('');
    setNotice('');
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <View style={styles.backRow}>
            <ClayBackButton
              onPress={() => {
                if (isForgot) {
                  setMode('login');
                  setForgotStep('email');
                  setError('');
                  setNotice('');
                } else {
                  onBack();
                }
              }}
            />
          </View>

          <Text style={styles.heading}>
            {isForgot
              ? 'Reset Password'
              : isRegister
              ? 'Sign Up'
              : 'Welcome Back'}
          </Text>
          <Text style={styles.subheading}>
            {isForgot
              ? 'We will send a 6-digit OTP to your registered email.'
              : isRegister
              ? 'Create a new account to post tasks and help neighbours.'
              : 'Sign in with your email or 10-digit phone number.'}
          </Text>

          {!isForgot ? (
            <View style={styles.toggleRow}>
              <ClayPill
                label="Login"
                vectorIcon="log-in-outline"
                selected={!isRegister}
                onPress={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}
              />
              <View style={{ width: 10 }} />
              <ClayPill
                label="Sign Up"
                vectorIcon="person-add-outline"
                selected={isRegister}
                onPress={() => {
                  setMode('register');
                  setError('');
                  setNotice('');
                }}
              />
            </View>
          ) : null}

          <ClayCard style={styles.card}>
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

            {isForgot ? (
              <>
                <ClayInput
                  label="Registered Email"
                  icon="mail-outline"
                  placeholder="you@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={loginOrEmail}
                  onChangeText={setLoginOrEmail}
                />

                {forgotStep === 'otp' ? (
                  <>
                    <ClayInput
                      label="6-Digit OTP"
                      icon="key-outline"
                      placeholder="123456"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={otp}
                      onChangeText={(v) => setOtp(v.replace(/[^0-9]/g, '').slice(0, 6))}
                    />
                    <ClayInput
                      label="New Password"
                      icon="lock-closed-outline"
                      placeholder="Minimum 6 characters"
                      secureTextEntry
                      value={newPassword}
                      onChangeText={setNewPassword}
                    />
                    <ClayButton
                      title="Verify OTP & Reset Password"
                      icon="checkmark-circle-outline"
                      loading={loading}
                      onPress={handleResetPassword}
                      style={{ marginTop: 6 }}
                    />
                    <Pressable
                      onPress={handleSendOtp}
                      style={styles.switchPrompt}
                    >
                      <Text style={styles.switchPromptText}>Resend OTP</Text>
                    </Pressable>
                  </>
                ) : (
                  <ClayButton
                    title="Send OTP to Email"
                    icon="mail-outline"
                    loading={loading}
                    onPress={handleSendOtp}
                    style={{ marginTop: 6 }}
                  />
                )}

                <Pressable
                  onPress={() => {
                    setMode('login');
                    setForgotStep('email');
                    setError('');
                    setNotice('');
                  }}
                  style={styles.switchPrompt}
                >
                  <Text style={styles.switchPromptText}>Back to Login</Text>
                </Pressable>
              </>
            ) : (
              <>
                {isRegister ? (
                  <ClayInput
                    label="Full Name"
                    icon="person-outline"
                    placeholder="e.g., Aarav Sharma"
                    value={name}
                    onChangeText={setName}
                  />
                ) : null}

                <ClayInput
                  label={
                    isRegister ? 'Email' : 'Email or 10-Digit Phone Number'
                  }
                  icon={isRegister ? 'mail-outline' : 'person-circle-outline'}
                  placeholder={
                    isRegister ? 'you@example.com' : 'email or 9876543210'
                  }
                  autoCapitalize="none"
                  keyboardType={isRegister ? 'email-address' : 'default'}
                  value={loginOrEmail}
                  onChangeText={setLoginOrEmail}
                />

                {isRegister ? (
                  <>
                    <ClayInput
                      label="Mobile Number (10 digits, no +91)"
                      icon="call-outline"
                      placeholder="e.g., 9876543210"
                      keyboardType="number-pad"
                      maxLength={10}
                      value={phone}
                      onChangeText={handlePhoneChange}
                    />
                    <ClayInput
                      label="Neighborhood / Area"
                      icon="location-outline"
                      placeholder="e.g., Indiranagar"
                      value={neighborhood}
                      onChangeText={setNeighborhood}
                    />
                    <View style={styles.twoCol}>
                      <ClayInput
                        label="City"
                        icon="business-outline"
                        placeholder="e.g., Bengaluru"
                        value={city}
                        onChangeText={setCity}
                        style={{ flex: 1, marginRight: 8 }}
                      />
                      <ClayInput
                        label="Pincode"
                        placeholder="560038"
                        keyboardType="number-pad"
                        maxLength={6}
                        value={pincode}
                        onChangeText={handlePincodeChange}
                        style={{ width: 112 }}
                      />
                    </View>
                    <ClayInput
                      label="Skills / Short Bio (optional)"
                      icon="sparkles-outline"
                      placeholder="Handy with shopping, moving, deliveries..."
                      multiline
                      value={bio}
                      onChangeText={setBio}
                    />
                  </>
                ) : null}

                <ClayInput
                  label="Password"
                  icon="lock-closed-outline"
                  placeholder="Minimum 6 characters"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  style={isRegister ? undefined : { marginBottom: 4 }}
                />

                {isRegister ? (
                  <View style={styles.consentRow}>
                    <Pressable
                      onPress={() => setAcceptedTerms((v) => !v)}
                      style={[
                        styles.checkbox,
                        acceptedTerms && styles.checkboxChecked,
                      ]}
                    >
                      {acceptedTerms ? (
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      ) : null}
                    </Pressable>
                    <View style={styles.consentTextWrap}>
                      <Text style={styles.consentText}>
                        I confirm I am 18+ years old and agree to the{' '}
                        <Text
                          onPress={() => setShowPolicy(true)}
                          style={styles.policyLink}
                        >
                          Terms & Privacy Policy
                        </Text>
                        .
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => {
                      setMode('forgot');
                      setForgotStep('email');
                      setError('');
                      setNotice('');
                    }}
                    style={styles.forgotLink}
                  >
                    <Text style={styles.forgotText}>Forgot Password?</Text>
                  </Pressable>
                )}

                <ClayButton
                  title={isRegister ? 'Sign Up' : 'Login'}
                  icon={isRegister ? 'person-add-outline' : 'log-in-outline'}
                  loading={loading}
                  onPress={handleSubmit}
                  style={{ marginTop: 8 }}
                />

                <Pressable
                  onPress={() => {
                    setMode(isRegister ? 'login' : 'register');
                    setError('');
                    setNotice('');
                  }}
                  style={styles.switchPrompt}
                >
                  <Text style={styles.switchPromptText}>
                    {isRegister
                      ? 'Already have an account? Login'
                      : "Don't have an account? Create new account"}
                  </Text>
                </Pressable>
              </>
            )}
          </ClayCard>

          {!isRegister && !isForgot ? (
            <ClayCard tint={CLAY.surfaceSoft} style={styles.demoCard}>
              <Text style={styles.demoTitle}>
                Quick Demo Accounts (local seeded)
              </Text>
              <View style={styles.demoButtons}>
                <ClayPill
                  label="Aarav (Customer)"
                  selected={false}
                  onPress={() => fillDemo('aarav@helpcircle.local')}
                />
                <View style={{ width: 8 }} />
                <ClayPill
                  label="Priya (Helper)"
                  selected={false}
                  onPress={() => fillDemo('priya@helpcircle.local')}
                />
              </View>
            </ClayCard>
          ) : null}
        </View>
      </ScrollView>

      <Modal
        visible={showPolicy}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPolicy(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, clayShadow(12)]}>
            <Text style={styles.modalTitle}>Terms & Privacy Policy</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              <Text style={styles.modalBody}>
                • You must be 18+ years old to use HelpCircle.{'\n\n'}
                • We collect your name, email, 10-digit phone number, area,
                city, and pincode solely to connect neighbours for tasks.{'\n\n'}
                • Your phone number stays hidden on open tasks and is shared
                only after a helper is selected.{'\n\n'}
                • Payments happen directly offline (cash/UPI) after task
                completion. HelpCircle charges zero commission.{'\n\n'}
                • You can permanently delete your account anytime inside
                Profile → Delete Account.
              </Text>
            </ScrollView>
            <ClayButton
              title="Close"
              onPress={() => setShowPolicy(false)}
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CLAY.bg,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    padding: 18,
    paddingBottom: 36,
  },
  container: {
    width: '100%',
    maxWidth: 420,
  },
  backRow: {
    marginBottom: 12,
  },
  heading: {
    fontSize: 28,
    fontWeight: '900',
    color: CLAY.text,
  },
  subheading: {
    fontSize: 14,
    color: CLAY.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  card: {
    marginBottom: 16,
  },
  twoCol: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  noticeBox: {
    backgroundColor: CLAY.greenSoft,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  noticeText: {
    color: CLAY.greenText,
    fontSize: 13,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: CLAY.coralSoft,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: CLAY.coralText,
    fontSize: 13,
    fontWeight: '700',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 2,
    marginBottom: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: CLAY.recessed,
    borderWidth: 1.5,
    borderColor: '#A9C2B9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: CLAY.primary,
    borderColor: CLAY.primaryLip,
  },
  consentTextWrap: {
    flex: 1,
  },
  consentText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: CLAY.textMuted,
  },
  policyLink: {
    color: CLAY.primaryLip,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  forgotLink: {
    alignSelf: 'flex-end',
    paddingVertical: 6,
    marginBottom: 4,
  },
  forgotText: {
    color: CLAY.primaryLip,
    fontSize: 13,
    fontWeight: '700',
  },
  demoCard: {
    padding: 14,
  },
  demoTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: CLAY.textMuted,
    marginBottom: 10,
  },
  demoButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  switchPrompt: {
    marginTop: 14,
    alignItems: 'center',
  },
  switchPromptText: {
    color: CLAY.primaryLip,
    fontSize: 13.5,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 42, 36, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalSheet: {
    backgroundColor: CLAY.surface,
    borderRadius: 26,
    padding: 20,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: CLAY.text,
    marginBottom: 10,
  },
  modalBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: CLAY.textMuted,
  },
});
