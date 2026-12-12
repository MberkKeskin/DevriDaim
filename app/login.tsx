import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, type Href } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  Text,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';

import { AppScreen, BrandMark, type IconName } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { demoAccounts, roleLabels, roleRoutes } from '@/data/auth';
import type { UserRole } from '@/types';

type AuthMode = 'login' | 'register';

const roleIcons: Record<UserRole, IconName> = {
  citizen: 'person-outline',
  admin: 'settings-outline',
  organization: 'business-outline',
};

const roleColors: Record<UserRole, { color: string; soft: string }> = {
  citizen: { color: Colors.greenDark, soft: Colors.greenSoft },
  admin: { color: Colors.blue, soft: Colors.blueSoft },
  organization: { color: Colors.purple, soft: Colors.purpleSoft },
};

const roleDescriptions: Record<UserRole, string> = {
  citizen: 'Atık tanıma, görevler ve ödüller',
  admin: 'Kutu, harita ve operasyon yönetimi',
  organization: 'Bölgesel analiz ve karar destek paneli',
};

const roles: UserRole[] = ['citizen', 'admin', 'organization'];

export default function LoginScreen() {
  const { authUser, hydrated, login, register } = useApp();
  const [mode, setMode] = useState<AuthMode>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState(demoAccounts[0]!.email);
  const [password, setPassword] = useState(demoAccounts[0]!.password);
  const [selectedRole, setSelectedRole] = useState<UserRole>('citizen');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!hydrated) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={Colors.green} />
      </View>
    );
  }

  if (authUser) return <Redirect href={roleRoutes[authUser.role] as Href} />;

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setShowPassword(false);
    if (nextMode === 'register') {
      setEmail('');
      setPassword('');
      setFirstName('');
      setLastName('');
      setSelectedRole('citizen');
    } else {
      setEmail(demoAccounts[0]!.email);
      setPassword(demoAccounts[0]!.password);
    }
  };

  const submit = async () => {
    setError('');
    setLoading(true);
    const result = mode === 'login'
      ? await login(email, password)
      : await register({ firstName, lastName, email, password, role: selectedRole });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.replace(roleRoutes[result.user.role] as Href);
  };

  const selectDemo = (accountIndex: number) => {
    const account = demoAccounts[accountIndex]!;
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  const passwordChecks = {
    length: password.length >= 6,
    letter: /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(password),
    number: /\d/.test(password),
  };

  return (
    <AppScreen contentStyle={styles.screenContent}>
      <View style={styles.shell}>
        <BrandMark />

        <View style={styles.heroCopy}>
          <View style={styles.eyebrow}>
            <Ionicons name="shield-checkmark-outline" size={15} color={Colors.greenDark} />
            <Text style={styles.eyebrowText}>ROL TABANLI GÜVENLİ ERİŞİM</Text>
          </View>
          <Text style={styles.title}>
            {mode === 'login' ? 'Döngüye kaldığın yerden devam et' : 'Döngüdeki yerini şimdi oluştur'}
          </Text>
          <Text style={styles.subtitle}>
            {mode === 'login'
              ? 'Tek giriş ekranı hesabının rolünü tanır ve doğru çalışma alanını açar.'
              : 'Bilgilerini tamamla, rolünü seç; hesabın uygun uygulama deneyimiyle açılsın.'}
          </Text>
        </View>

        <View style={styles.authCard}>
          <View style={styles.modeSwitch}>
            <ModeButton label="Giriş Yap" icon="log-in-outline" active={mode === 'login'} onPress={() => changeMode('login')} />
            <ModeButton label="Kayıt Ol" icon="person-add-outline" active={mode === 'register'} onPress={() => changeMode('register')} />
          </View>

          <View style={styles.cardHeading}>
            <Text style={styles.cardTitle}>{mode === 'login' ? 'Hesabına giriş yap' : 'Yeni hesap oluştur'}</Text>
            <Text style={styles.cardSubtitle}>
              {mode === 'login' ? 'E-posta ve şifreni kullan.' : 'Tüm alanlar zorunludur.'}
            </Text>
          </View>

          {mode === 'register' ? (
            <View style={styles.nameRow}>
              <AuthField
                autoComplete="name-given"
                autoCapitalize="words"
                icon="person-outline"
                label="Ad"
                onChangeText={setFirstName}
                placeholder="Adın"
                value={firstName}
                wrapperStyle={styles.nameField}
              />
              <AuthField
                autoComplete="name-family"
                autoCapitalize="words"
                icon="person-outline"
                label="Soyad"
                onChangeText={setLastName}
                placeholder="Soyadın"
                value={lastName}
                wrapperStyle={styles.nameField}
              />
            </View>
          ) : null}

          <AuthField
            autoCapitalize="none"
            autoComplete="email"
            icon="mail-outline"
            keyboardType="email-address"
            label="E-posta"
            onChangeText={setEmail}
            placeholder="ornek@devridaim.app"
            value={email}
          />

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Şifre</Text>
            <View style={styles.inputShell}>
              <Ionicons name="lock-closed-outline" size={19} color={Colors.muted} />
              <TextInput
                accessibilityLabel="Şifre"
                autoCapitalize="none"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                onChangeText={setPassword}
                onSubmitEditing={() => void submit()}
                placeholder={mode === 'register' ? 'En az 6 karakter' : 'Şifren'}
                placeholderTextColor={Colors.muted}
                secureTextEntry={!showPassword}
                style={styles.input}
                value={password}
              />
              <Pressable accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'} hitSlop={8} onPress={() => setShowPassword((value) => !value)}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.muted} />
              </Pressable>
            </View>
            {mode === 'register' ? (
              <View style={styles.passwordRules}>
                <PasswordRule passed={passwordChecks.length} label="6+ karakter" />
                <PasswordRule passed={passwordChecks.letter} label="Harf" />
                <PasswordRule passed={passwordChecks.number} label="Rakam" />
              </View>
            ) : null}
          </View>

          {mode === 'register' ? (
            <View style={styles.roleSection}>
              <View>
                <Text style={styles.fieldLabel}>Uygulamadaki rolün</Text>
                <Text style={styles.roleHint}>Kayıttan sonra bu role ait panel açılır.</Text>
              </View>
              <View style={styles.roleList}>
                {roles.map((role) => {
                  const palette = roleColors[role];
                  const selected = selectedRole === role;
                  return (
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      key={role}
                      onPress={() => setSelectedRole(role)}
                      style={[
                        styles.roleCard,
                        selected && { backgroundColor: palette.soft, borderColor: palette.color },
                      ]}
                    >
                      <View style={[styles.roleIcon, { backgroundColor: selected ? Colors.surface : palette.soft }]}>
                        <Ionicons name={roleIcons[role]} size={21} color={palette.color} />
                      </View>
                      <View style={styles.roleCopy}>
                        <Text style={styles.roleTitle}>{roleLabels[role]}</Text>
                        <Text numberOfLines={1} style={styles.roleDescription}>{roleDescriptions[role]}</Text>
                      </View>
                      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={21} color={selected ? palette.color : Colors.muted} />
                    </Pressable>
                  );
                })}
              </View>
              {selectedRole !== 'citizen' ? (
                <View style={styles.elevatedRoleNotice}>
                  <Ionicons name="information-circle-outline" size={17} color={Colors.amber} />
                  <Text style={styles.elevatedRoleText}>
                    Yarışma demosunda bu rol doğrudan açılır. Gerçek sistemde yönetici veya kurum doğrulaması gerekir.
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={Colors.red} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => void submit()}
            style={({ pressed }) => [styles.submitButton, pressed && styles.pressed, loading && styles.disabled]}
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <>
                <Ionicons name={mode === 'login' ? 'log-in-outline' : 'person-add-outline'} size={20} color={Colors.white} />
                <Text style={styles.submitButtonText}>{mode === 'login' ? 'Hesabıma giriş yap' : 'Hesabımı oluştur'}</Text>
                <Ionicons name="arrow-forward" size={20} color={Colors.white} />
              </>
            )}
          </Pressable>

          <View style={styles.inlineSwitch}>
            <Text style={styles.inlineSwitchText}>{mode === 'login' ? 'Henüz hesabın yok mu?' : 'Zaten hesabın var mı?'}</Text>
            <Pressable hitSlop={8} onPress={() => changeMode(mode === 'login' ? 'register' : 'login')}>
              <Text style={styles.inlineSwitchAction}>{mode === 'login' ? 'Kayıt ol' : 'Giriş yap'}</Text>
            </Pressable>
          </View>
        </View>

        {mode === 'login' ? (
          <View style={styles.demoSection}>
            <View style={styles.demoHeadingRow}>
              <Text style={styles.demoTitle}>Jüri demosu hesapları</Text>
              <View style={styles.demoBadge}><Text style={styles.demoBadgeText}>Şifre: 123456</Text></View>
            </View>
            <Text style={styles.demoHint}>Bir hesabı seçip üç rolü de hızlıca deneyebilirsin.</Text>
            <View style={styles.demoList}>
              {demoAccounts.map((account, index) => {
                const palette = roleColors[account.role];
                const selected = email === account.email;
                return (
                  <Pressable
                    key={account.id}
                    onPress={() => selectDemo(index)}
                    style={[styles.demoCard, selected && { borderColor: palette.color, backgroundColor: palette.soft }]}
                  >
                    <View style={[styles.demoIcon, { backgroundColor: palette.soft }]}>
                      <Ionicons name={roleIcons[account.role]} size={22} color={palette.color} />
                    </View>
                    <View style={styles.demoCopy}>
                      <Text style={styles.demoLabel}>{account.label}</Text>
                      <Text style={styles.demoEmail}>{account.email}</Text>
                      <Text numberOfLines={2} style={styles.demoDescription}>{account.description}</Text>
                    </View>
                    <Ionicons name={selected ? 'checkmark-circle' : 'chevron-forward'} size={21} color={selected ? palette.color : Colors.muted} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.privacyCard}>
            <View style={styles.privacyIcon}><Ionicons name="lock-closed-outline" size={20} color={Colors.greenDark} /></View>
            <View style={styles.privacyCopy}>
              <Text style={styles.privacyTitle}>Parolan cihazda düz metin olarak tutulmaz</Text>
              <Text style={styles.privacyText}>Rastgele tuzla oluşturulan parola özeti saklanır; kayıt sonrasında rolün otomatik uygulanır.</Text>
            </View>
          </View>
        )}

        <Text style={styles.securityNote}>
          Demo hesapları cihaz içinde çalışır. Üretimde hesap, rol ve yetkiler güvenli sunucu üzerinden doğrulanmalıdır.
        </Text>
      </View>
    </AppScreen>
  );
}

function ModeButton({ label, icon, active, onPress }: { label: string; icon: IconName; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.modeButton, active && styles.modeButtonActive]}>
      <Ionicons name={icon} size={17} color={active ? Colors.white : Colors.muted} />
      <Text style={[styles.modeButtonText, active && styles.modeButtonTextActive]}>{label}</Text>
    </Pressable>
  );
}

function AuthField({ label, icon, wrapperStyle, ...props }: { label: string; icon: IconName; wrapperStyle?: StyleProp<ViewStyle> } & ComponentProps<typeof TextInput>) {
  return (
    <View style={[styles.fieldGroup, wrapperStyle]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputShell}>
        <Ionicons name={icon} size={19} color={Colors.muted} />
        <TextInput accessibilityLabel={label} {...props} placeholderTextColor={Colors.muted} style={styles.input} />
      </View>
    </View>
  );
}

function PasswordRule({ passed, label }: { passed: boolean; label: string }) {
  return (
    <View style={styles.passwordRule}>
      <Ionicons name={passed ? 'checkmark-circle' : 'ellipse-outline'} size={13} color={passed ? Colors.green : Colors.muted} />
      <Text style={[styles.passwordRuleText, passed && styles.passwordRulePassed]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  screenContent: { paddingBottom: 48, alignItems: 'center' },
  shell: { width: '100%', maxWidth: 560, gap: Spacing.xl },
  heroCopy: { gap: Spacing.sm, paddingTop: Spacing.sm },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyebrowText: { ...Typography.label, color: Colors.greenDark, letterSpacing: 1.1 },
  title: { ...Typography.hero, color: Colors.ink, letterSpacing: -0.8 },
  subtitle: { ...Typography.body, color: Colors.muted },
  authCard: { backgroundColor: Colors.surface, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, padding: Spacing.xl, gap: Spacing.lg, ...Shadow },
  modeSwitch: { flexDirection: 'row', gap: 5, borderRadius: Radius.md, padding: 4, backgroundColor: Colors.surfaceMuted },
  modeButton: { flex: 1, minHeight: 42, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  modeButtonActive: { backgroundColor: Colors.navy },
  modeButtonText: { ...Typography.label, color: Colors.muted },
  modeButtonTextActive: { color: Colors.white },
  cardHeading: { gap: 2 },
  cardTitle: { ...Typography.h2, color: Colors.ink },
  cardSubtitle: { ...Typography.small, color: Colors.muted },
  nameRow: { flexDirection: 'row', gap: Spacing.sm },
  nameField: { flex: 1, minWidth: 0 },
  fieldGroup: { gap: 7 },
  fieldLabel: { ...Typography.label, color: Colors.inkSoft },
  inputShell: { minHeight: 54, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.background, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, gap: Spacing.sm },
  input: { flex: 1, minWidth: 0, ...Typography.body, color: Colors.ink, paddingVertical: 0 },
  passwordRules: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  passwordRule: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  passwordRuleText: { fontSize: 10, lineHeight: 14, color: Colors.muted, fontWeight: '600' },
  passwordRulePassed: { color: Colors.greenDark },
  roleSection: { gap: Spacing.sm },
  roleHint: { ...Typography.small, color: Colors.muted, marginTop: 2 },
  roleList: { gap: Spacing.sm },
  roleCard: { minHeight: 68, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, padding: Spacing.sm, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.surface },
  roleIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  roleCopy: { flex: 1, minWidth: 0, gap: 2 },
  roleTitle: { ...Typography.bodyStrong, color: Colors.ink },
  roleDescription: { fontSize: 11, lineHeight: 15, color: Colors.muted },
  elevatedRoleNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, borderRadius: Radius.md, backgroundColor: Colors.amberSoft, padding: Spacing.sm },
  elevatedRoleText: { fontSize: 11, lineHeight: 16, color: Colors.inkSoft, flex: 1 },
  errorBox: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, backgroundColor: Colors.redSoft, borderRadius: Radius.md, padding: Spacing.md },
  errorText: { ...Typography.small, color: Colors.red, flex: 1 },
  submitButton: { minHeight: 54, borderRadius: Radius.md, backgroundColor: Colors.navy, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  submitButtonText: { ...Typography.bodyStrong, color: Colors.white, flex: 1, textAlign: 'center' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.65 },
  inlineSwitch: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  inlineSwitchText: { ...Typography.small, color: Colors.muted },
  inlineSwitchAction: { ...Typography.small, color: Colors.greenDark, fontWeight: '800' },
  demoSection: { gap: Spacing.sm },
  demoHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  demoTitle: { ...Typography.h3, color: Colors.ink },
  demoBadge: { backgroundColor: Colors.limeSoft, borderRadius: Radius.full, paddingHorizontal: 9, paddingVertical: 5 },
  demoBadgeText: { fontSize: 10, lineHeight: 13, fontWeight: '800', color: Colors.greenDark },
  demoHint: { ...Typography.small, color: Colors.muted },
  demoList: { gap: Spacing.sm },
  demoCard: { minHeight: 92, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  demoIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  demoCopy: { flex: 1, minWidth: 0, gap: 2 },
  demoLabel: { ...Typography.bodyStrong, color: Colors.ink },
  demoEmail: { fontSize: 11, lineHeight: 15, color: Colors.greenDark, fontWeight: '700' },
  demoDescription: { ...Typography.small, color: Colors.muted, fontSize: 12, lineHeight: 16 },
  privacyCard: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: '#CDE5D5', backgroundColor: Colors.greenSoft, padding: Spacing.lg },
  privacyIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  privacyCopy: { flex: 1, gap: 3 },
  privacyTitle: { ...Typography.bodyStrong, color: Colors.ink },
  privacyText: { ...Typography.small, color: Colors.inkSoft },
  securityNote: { ...Typography.small, color: Colors.muted, textAlign: 'center' },
});
