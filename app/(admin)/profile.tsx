import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';

import { ActionButton, AppHeader, AppScreen, Card, Pill, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

export default function AdminProfileScreen() {
  const { authUser, logout, resetDemo } = useApp();
  const performLogout = async () => { await logout(); router.replace('/login'); };
  const signOut = () => {
    if (Platform.OS === 'web') { void performLogout(); return; }
    Alert.alert('Oturumu kapat', 'Admin hesabından çıkmak istiyor musun?', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Çıkış yap', style: 'destructive', onPress: () => void performLogout() }]);
  };

  return <AppScreen>
    <AppHeader title="Admin hesabı" subtitle="Yetkiler, veri kaynağı ve oturum" />
    <View style={styles.profileCard}><View style={styles.avatar}><Ionicons name="shield-checkmark" size={29} color={Colors.white} /></View><View style={styles.profileCopy}><Text style={styles.name}>{authUser?.name}</Text><Text style={styles.email}>{authUser?.email}</Text><Pill label="Sistem yöneticisi" color={Colors.blue} backgroundColor={Colors.blueSoft} /></View></View>
    <Card style={styles.organizationCard}><View style={styles.organizationIcon}><Ionicons name="business-outline" size={23} color={Colors.blue} /></View><View style={styles.organizationCopy}><Text style={styles.organizationTitle}>{authUser?.organization}</Text><Text style={styles.organizationText}>{authUser?.region} • saha ve kutu yönetimi yetkisi</Text></View></Card>
    <View style={styles.section}><SectionTitle title="Yetkiler" /><PermissionRow icon="map-outline" title="Toplama noktaları" detail="Ekleme, silme, konum ve malzeme yönetimi" /><PermissionRow icon="speedometer-outline" title="Doluluk yönetimi" detail="Anlık oran ve durum güncelleme" /><PermissionRow icon="people-outline" title="Saha operasyonu" detail="Ekip, rota, bakım ve uyarı takibi" /></View>
    <View style={styles.notice}><Ionicons name="information-circle-outline" size={20} color={Colors.blue} /><Text style={styles.noticeText}>Bu yarışma sürümü cihazda kalıcı demo verisi kullanır. Üretimde tüm admin işlemleri sunucu tarafında yetki kontrolü ve işlem günlüğü ile saklanmalıdır.</Text></View>
    <ActionButton label="Tüm demo verisini sıfırla" icon="refresh-outline" variant="ghost" onPress={() => void resetDemo()} />
    <ActionButton label="Çıkış yap" icon="log-out-outline" variant="danger" onPress={signOut} />
  </AppScreen>;
}

function PermissionRow({ icon, title, detail }: { icon: IconName; title: string; detail: string }) { return <Card style={styles.permissionCard}><View style={styles.permissionIcon}><Ionicons name={icon} size={21} color={Colors.blue} /></View><View style={styles.permissionCopy}><Text style={styles.permissionTitle}>{title}</Text><Text style={styles.permissionDetail}>{detail}</Text></View><Ionicons name="checkmark-circle" size={20} color={Colors.green} /></Card>; }

const styles = StyleSheet.create({
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, borderRadius: Radius.xl, backgroundColor: '#153D52', padding: Spacing.xl }, avatar: { width: 66, height: 66, borderRadius: 22, backgroundColor: '#28617A', alignItems: 'center', justifyContent: 'center' }, profileCopy: { flex: 1, alignItems: 'flex-start', gap: 4 }, name: { ...Typography.h2, color: Colors.white }, email: { ...Typography.small, color: '#C7DCE5' }, organizationCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md }, organizationIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: Colors.blueSoft, alignItems: 'center', justifyContent: 'center' }, organizationCopy: { flex: 1, gap: 3 }, organizationTitle: { ...Typography.bodyStrong, color: Colors.ink }, organizationText: { ...Typography.small, color: Colors.muted }, section: { gap: Spacing.sm }, permissionCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md }, permissionIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: Colors.blueSoft, alignItems: 'center', justifyContent: 'center' }, permissionCopy: { flex: 1, gap: 2 }, permissionTitle: { ...Typography.bodyStrong, color: Colors.ink }, permissionDetail: { ...Typography.small, color: Colors.muted }, notice: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.blueSoft, padding: Spacing.md }, noticeText: { ...Typography.small, color: Colors.inkSoft, flex: 1 },
});
