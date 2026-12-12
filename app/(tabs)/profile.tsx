import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ActionButton,
  AppHeader,
  AppScreen,
  Card,
  Pill,
  ProgressBar,
  SectionTitle,
  type IconName,
} from '@/components/ui';
import { WasteRow } from '@/components/WasteRow';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { getLevelProgress } from '@/data/levels';
import { isRemoteAiConfigured } from '@/services/ai';

const teamMembers = [
  'Mustafa Berk Keskin',
  'Simge Demir',
  'Melis Aydın',
  'Selma Ada Arı',
  'Burcu Halide Özüduru',
];

export default function ProfileScreen() {
  const { authUser, stats, trackedWaste, logout, resetDemo } = useApp();
  const levelProgress = getLevelProgress(stats.experiencePoints);
  const displayName = authUser?.name ?? `${stats.name} Berk Keskin`;
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase('tr-TR'))
    .join('');

  const confirmReset = () => {
    Alert.alert('Demo verisini sıfırla', 'Puanlar, görevler ve süreç kayıtları başlangıç durumuna dönecek.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sıfırla', style: 'destructive', onPress: () => void resetDemo() },
    ]);
  };

  const confirmLogout = () => {
    const performLogout = async () => {
      await logout();
      router.replace('/login');
    };
    if (Platform.OS === 'web') {
      void performLogout();
      return;
    }
    Alert.alert('Oturumu kapat', 'Bireysel kullanıcı hesabından çıkmak istiyor musun?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış yap',
        style: 'destructive',
        onPress: () => void performLogout(),
      },
    ]);
  };

  return (
    <AppScreen>
      <AppHeader title="Profil ve etki" subtitle="Kişisel ilerleme • EcoLoop takım demosu" />

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
          <View style={styles.levelBadge}>
            <Text style={styles.levelBadgeText}>{stats.level}</Text>
          </View>
        </View>
        <View style={styles.profileCopy}>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.role}>EcoLoop • Takım üyesi</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Seviye ${levelProgress.current.level}, ${levelProgress.current.name}. Tüm seviyeleri ve ilerlemeyi gör`}
            onPress={() => router.push('/levels' as Href)}
            style={({ pressed }) => [styles.levelButton, pressed && styles.levelButtonPressed]}
          >
            <View style={styles.levelButtonTop}>
              <View style={styles.levelButtonIcon}>
                <Ionicons name={levelProgress.current.icon as IconName} size={17} color={Colors.greenDark} />
              </View>
              <View style={styles.levelButtonCopy}>
                <Text numberOfLines={1} style={styles.levelButtonTitle}>
                  Seviye {levelProgress.current.level} • {levelProgress.current.name}
                </Text>
                <Text style={styles.levelButtonMeta}>
                  {levelProgress.next
                    ? `${levelProgress.remaining.toLocaleString('tr-TR')} XP sonra ${levelProgress.next.name}`
                    : 'En yüksek seviyeye ulaştın'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.greenDark} />
            </View>
            <ProgressBar value={levelProgress.progress} color={Colors.green} height={5} />
          </Pressable>
        </View>
      </View>

      <View style={styles.impactCard}>
        <Text style={styles.impactEyebrow}>ÖLÇÜLEBİLİR ETKİ ÖZETİ</Text>
        <Text style={styles.impactValue}>{stats.carbonSavedKg.toLocaleString('tr-TR')} kg</Text>
        <Text style={styles.impactLabel}>tahmini CO₂e geri kazanım göstergesi</Text>
        <View style={styles.impactStats}>
          <ImpactMini value={`${stats.wasteCount}`} label="tanımlanan" />
          <View style={styles.divider} />
          <ImpactMini value={`${stats.verifiedCount}`} label="doğrulanan" />
          <View style={styles.divider} />
          <ImpactMini value={`${stats.streak}`} label="günlük seri" />
        </View>
      </View>

      <View style={styles.sectionGroup}>
        <SectionTitle title="Son süreçler" />
        {trackedWaste.slice(0, 4).map((item) => (
          <WasteRow
            key={item.id}
            item={item}
            onPress={() => router.push(`/tracking/${item.id}`)}
          />
        ))}
      </View>

      <View style={styles.sectionGroup}>
        <SectionTitle title="Proje durumu" />
        <InfoRow
          icon="phone-portrait-outline"
          color={Colors.green}
          soft={Colors.greenSoft}
          title="Mobil MVP"
          text="Expo Go ile Android ve iOS üzerinde çalışır."
          badge="Hazır"
        />
        <InfoRow
          icon="sparkles-outline"
          color={Colors.purple}
          soft={Colors.purpleSoft}
          title="Yapay zekâ servisi"
          text={isRemoteAiConfigured ? 'Güvenli sunucu adresi yapılandırıldı.' : 'Yerel sunum modu etkin; API isteğe bağlıdır.'}
          badge={isRemoteAiConfigured ? 'Bağlı' : 'Demo'}
        />
        <InfoRow
          icon="shield-checkmark-outline"
          color={Colors.blue}
          soft={Colors.blueSoft}
          title="KVKK yaklaşımı"
          text="Minimum veri, açık bilgilendirme ve fotoğrafı kalıcı saklamama."
          badge="Taslak"
        />
      </View>

      <Card style={styles.teamCard}>
        <View style={styles.teamHeader}>
          <View style={styles.teamIcon}>
            <Ionicons name="people" size={25} color={Colors.navy} />
          </View>
          <View style={styles.teamCopy}>
            <Text style={styles.teamTitle}>EcoLoop Takımı</Text>
            <Text style={styles.teamSubtitle}>TEKNOFEST 2026 • Devridaim</Text>
          </View>
        </View>
        <View style={styles.memberList}>
          {teamMembers.map((member, index) => (
            <View key={member} style={styles.memberRow}>
              <View style={styles.memberAvatar}>
                <Text style={styles.memberInitial}>{member.charAt(0)}</Text>
              </View>
              <Text style={styles.memberName}>{member}</Text>
              {index === 0 && <Pill label="İletişim" color={Colors.blue} backgroundColor={Colors.blueSoft} />}
            </View>
          ))}
        </View>
      </Card>

      <ActionButton
        label="Demo verisini sıfırla"
        icon="refresh-outline"
        variant="danger"
        onPress={confirmReset}
      />
      <ActionButton
        label="Çıkış yap"
        icon="log-out-outline"
        variant="ghost"
        onPress={confirmLogout}
      />
    </AppScreen>
  );
}

function ImpactMini({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.impactMini}>
      <Text style={styles.impactMiniValue}>{value}</Text>
      <Text style={styles.impactMiniLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({
  icon,
  color,
  soft,
  title,
  text,
  badge,
}: {
  icon: IconName;
  color: string;
  soft: string;
  title: string;
  text: string;
  badge: string;
}) {
  return (
    <Card style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: soft }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <View style={styles.infoCopy}>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoText}>{text}</Text>
      </View>
      <Pill label={badge} color={color} backgroundColor={soft} />
    </Card>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: 27,
    backgroundColor: Colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.lime, fontSize: 25, fontWeight: '900' },
  levelBadge: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: Colors.lime,
    borderWidth: 3,
    borderColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: { ...Typography.label, color: Colors.navy },
  profileCopy: { flex: 1, gap: 5 },
  name: { ...Typography.h2, color: Colors.ink },
  role: { ...Typography.small, color: Colors.muted },
  levelButton: {
    width: '100%',
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 7,
    borderRadius: Radius.md,
    backgroundColor: Colors.greenSoft,
    borderWidth: 1,
    borderColor: Colors.mintSoft,
  },
  levelButtonPressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  levelButtonTop: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  levelButtonIcon: { width: 28, height: 28, borderRadius: 10, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  levelButtonCopy: { flex: 1, minWidth: 0, gap: 1 },
  levelButtonTitle: { fontSize: 11, lineHeight: 14, fontWeight: '800', color: Colors.greenDark },
  levelButtonMeta: { fontSize: 9, lineHeight: 12, fontWeight: '600', color: Colors.inkSoft },
  impactCard: {
    borderRadius: Radius.xl,
    backgroundColor: Colors.navy,
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: 4,
  },
  impactEyebrow: { ...Typography.label, color: Colors.lime, letterSpacing: 1.1 },
  impactValue: { color: Colors.white, fontSize: 45, lineHeight: 52, fontWeight: '900', marginTop: Spacing.md },
  impactLabel: { ...Typography.small, color: '#C7D6CE', textAlign: 'center' },
  impactStats: { flexDirection: 'row', alignItems: 'center', width: '100%', marginTop: Spacing.xl },
  impactMini: { flex: 1, alignItems: 'center', gap: 2 },
  impactMiniValue: { ...Typography.h2, color: Colors.white },
  impactMiniLabel: { fontSize: 10, color: '#9FB3A8', fontWeight: '600' },
  divider: { width: 1, height: 32, backgroundColor: '#3A5549' },
  sectionGroup: { gap: Spacing.sm },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  infoIcon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  infoCopy: { flex: 1, gap: 2 },
  infoTitle: { ...Typography.bodyStrong, color: Colors.ink },
  infoText: { ...Typography.small, color: Colors.muted },
  teamCard: { gap: Spacing.lg },
  teamHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  teamIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center' },
  teamCopy: { flex: 1, gap: 2 },
  teamTitle: { ...Typography.h3, color: Colors.ink },
  teamSubtitle: { ...Typography.small, color: Colors.muted },
  memberList: { gap: Spacing.sm },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  memberAvatar: { width: 30, height: 30, borderRadius: 10, backgroundColor: Colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  memberInitial: { ...Typography.label, color: Colors.greenDark },
  memberName: { ...Typography.small, color: Colors.inkSoft, flex: 1, fontWeight: '600' },
});
