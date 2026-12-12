import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ActionButton,
  AppScreen,
  BrandMark,
  Card,
  IconButton,
  Pill,
  ProgressBar,
  SectionTitle,
  type IconName,
} from '@/components/ui';
import { AnimatedFlame } from '@/components/AnimatedFlame';
import { WasteRow } from '@/components/WasteRow';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

export default function HomeScreen() {
  const { authUser, stats, missions, trackedWaste, wallet } = useApp();
  const activeMission = missions.find((mission) => !mission.completed) ?? missions[0];
  const firstName = authUser?.name.split(' ')[0] ?? stats.name;
  const dailyGoalCurrent = activeMission?.current ?? 0;
  const dailyGoalTarget = activeMission?.target ?? 1;
  const dailyGoalProgress = Math.min(1, dailyGoalCurrent / dailyGoalTarget);
  const dailyFireActive = Boolean(
    stats.lastDailyCompletionAt
      && new Date(stats.lastDailyCompletionAt).toDateString() === new Date().toDateString(),
  );

  return (
    <View style={styles.root}>
      <AppScreen contentStyle={styles.content}>
        <View style={styles.topBar}>
          <BrandMark />
          <View style={styles.topActions}>
            <Pill
              label={`${stats.points.toLocaleString('tr-TR')} puan`}
              icon="sparkles"
              color={Colors.navy}
              backgroundColor={Colors.limeSoft}
            />
            <IconButton icon="notifications-outline" label="Bildirimler" />
          </View>
        </View>

        <View style={styles.welcomeRow}>
          <View style={styles.welcomeCopy}>
            <Text style={styles.eyebrow}>BUGÜNÜN ETKİSİ</Text>
            <Text style={styles.welcome}>Merhaba, {firstName}</Text>
            <Text style={styles.subtitle}>Döngüye kattığın her parça görünür bir iz bırakıyor.</Text>
          </View>
          <View style={styles.streakChip}>
            <AnimatedFlame active={dailyFireActive} size={20} />
            <View>
              <Text style={styles.streakValue}>{stats.streak} gün</Text>
              <Text style={styles.streakLabel}>aktif seri</Text>
            </View>
          </View>
        </View>

        <LinearGradient
          colors={['#12392C', '#1B6046', '#2A8B62']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroGlow} />
          <View style={styles.heroIconHalo}>
            <Ionicons name="sync" size={54} color={Colors.lime} />
          </View>
          <Pill
            label={`GÜNLÜK HEDEF • ${dailyGoalCurrent}/${dailyGoalTarget}`}
            icon="leaf"
            color={Colors.navy}
            backgroundColor={Colors.lime}
          />
          <Text style={styles.heroTitle}>Bugün bir atığı{`\n`}daha döngüye kat.</Text>
          <Text style={styles.heroSubtitle}>
            Fotoğrafını çek, çevresel etkisini gör ve doğru toplama noktasına ulaştır.
          </Text>
          <View style={styles.goalWrap}>
            <View style={styles.goalCopy}>
              <Text style={styles.goalLabel}>Günlük ilerleme</Text>
              <Text style={styles.goalValue}>%{Math.round(dailyGoalProgress * 100)}</Text>
            </View>
            <ProgressBar
              value={dailyGoalProgress}
              color={Colors.lime}
              trackColor="rgba(255,255,255,0.18)"
              height={8}
            />
          </View>
          <ActionButton
            label="Atığı tanımaya başla"
            icon="scan"
            onPress={() => router.push('/(tabs)/scan')}
            style={styles.heroButton}
          />
        </LinearGradient>

        <View style={styles.quickRow}>
          <QuickAction
            icon="leaf-outline"
            label="Karbon etkisi"
            caption="Hesapla ve gör"
            color={Colors.greenDark}
            soft={Colors.greenSoft}
            onPress={() => router.push('/carbon' as Href)}
          />
          <QuickAction
            icon="map-outline"
            label="Yakın noktalar"
            caption="Haritada bul"
            color={Colors.blue}
            soft={Colors.blueSoft}
            onPress={() => router.push('/(tabs)/points')}
          />
          <QuickAction
            icon="trophy-outline"
            label="Görevler"
            caption="Puanını artır"
            color={Colors.purple}
            soft={Colors.purpleSoft}
            onPress={() => router.push('/(tabs)/missions')}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Nakit cüzdanı aç, mevcut bakiye ${wallet.balanceTry.toLocaleString('tr-TR')} Türk lirası`}
          onPress={() => router.push('/wallet' as Href)}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <LinearGradient
            colors={['#173D31', '#246347']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.walletCard}
          >
            <View style={styles.walletIcon}>
              <Ionicons name="wallet" size={24} color={Colors.lime} />
            </View>
            <View style={styles.walletCopy}>
              <Text style={styles.walletEyebrow}>NAKİT CÜZDAN</Text>
              <Text style={styles.walletValue}>₺{wallet.balanceTry.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
              <Text style={styles.walletText}>Görev gelirleri ve puan dönüşümleri</Text>
            </View>
            <View style={styles.walletArrow}>
              <Ionicons name="chevron-forward" size={20} color={Colors.navy} />
            </View>
          </LinearGradient>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Karbon etkisi ayrıntılarını aç"
          onPress={() => router.push('/carbon' as Href)}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <LinearGradient
            colors={['#12392C', '#1B6046', '#2A8B62']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.impactCard}
          >
            <View style={styles.impactOrb}>
              <View style={styles.impactOrbInner}>
                <Ionicons name="leaf" size={25} color={Colors.lime} />
              </View>
            </View>
            <View style={styles.impactCopy}>
              <Text style={styles.impactEyebrow}>TOPLAM KARBON KAZANIMI</Text>
              <Text style={styles.impactValue}>
                {stats.carbonSavedKg.toLocaleString('tr-TR')} <Text style={styles.impactUnit}>kg CO₂e</Text>
              </Text>
              <Text style={styles.impactText}>Atık türlerine göre etkiyi incele veya yeni bir hesaplama yap.</Text>
            </View>
            <View style={styles.impactArrow}>
              <Ionicons name="arrow-forward" size={20} color={Colors.navy} />
            </View>
          </LinearGradient>
        </Pressable>

        <View style={styles.miniStatsRow}>
          <MiniStat icon="checkmark-circle" value={`${stats.verifiedCount}`} label="Doğrulanmış teslim" color={Colors.blue} soft={Colors.blueSoft} />
          <MiniStat icon="repeat" value={`${stats.wasteCount}`} label="Toplam döngü" color={Colors.purple} soft={Colors.purpleSoft} />
        </View>

        <View style={styles.sectionGroup}>
          <SectionTitle
            title="Aktif süreçler"
            action="Tümünü gör"
            onAction={() => router.push('/(tabs)/profile')}
          />
          <View style={styles.listGap}>
            {trackedWaste.slice(0, 2).map((item) => (
              <WasteRow
                key={item.id}
                item={item}
                onPress={() => router.push(`/tracking/${item.id}`)}
              />
            ))}
          </View>
        </View>

        {activeMission && (
          <View style={styles.sectionGroup}>
            <SectionTitle title="Sıradaki görev" action="Görevler" onAction={() => router.push('/(tabs)/missions')} />
            <Card style={styles.missionCard}>
              <View style={[styles.missionIcon, { backgroundColor: activeMission.softColor }]}>
                <Ionicons name={activeMission.icon as IconName} size={27} color={activeMission.color} />
              </View>
              <View style={styles.missionCopy}>
                <View style={styles.missionTitleRow}>
                  <Text style={styles.missionTitle}>{activeMission.title}</Text>
                  <View style={styles.rewardWrap}>
                    <Text style={styles.rewardText}>+{activeMission.reward}</Text>
                    {!!activeMission.cashReward && (
                      <Text style={styles.cashRewardText}>+₺{activeMission.cashReward.toLocaleString('tr-TR')}</Text>
                    )}
                  </View>
                </View>
                <Text style={styles.missionDescription}>{activeMission.description}</Text>
                <View style={styles.missionProgressRow}>
                  <View style={styles.missionProgressTrack}>
                    <ProgressBar value={activeMission.current / activeMission.target} color={activeMission.color} />
                  </View>
                  <Text style={styles.missionProgressLabel}>{activeMission.current}/{activeMission.target}</Text>
                </View>
              </View>
            </Card>
          </View>
        )}
      </AppScreen>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Döngü Asistanını aç"
        onPress={() => router.push('/chat')}
        style={({ pressed }) => [styles.chatBubble, pressed && styles.chatBubblePressed]}
      >
        <View style={styles.chatStatus} />
        <Ionicons name="chatbubble-ellipses" size={26} color={Colors.white} />
        <View style={styles.chatLeaf}><Ionicons name="leaf" size={10} color={Colors.navy} /></View>
      </Pressable>
    </View>
  );
}

function QuickAction({ icon, label, caption, color, soft, onPress }: { icon: IconName; label: string; caption: string; color: string; soft: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
      <View style={[styles.quickIcon, { backgroundColor: soft }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
      <Text style={styles.quickCaption}>{caption}</Text>
    </Pressable>
  );
}

function MiniStat({ icon, value, label, color, soft }: { icon: IconName; value: string; label: string; color: string; soft: string }) {
  return (
    <Card style={styles.miniStat}>
      <View style={[styles.miniStatIcon, { backgroundColor: soft }]}>
        <Ionicons name={icon} size={19} color={color} />
      </View>
      <View style={styles.miniStatCopy}>
        <Text style={styles.miniStatValue}>{value}</Text>
        <Text style={styles.miniStatLabel}>{label}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: { paddingBottom: 154 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  welcomeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  welcomeCopy: { flex: 1, gap: 3 },
  eyebrow: { ...Typography.label, color: Colors.greenDark, letterSpacing: 1.15 },
  welcome: { ...Typography.h1, color: Colors.ink, letterSpacing: -0.7 },
  subtitle: { ...Typography.small, color: Colors.muted, maxWidth: 270 },
  streakChip: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 10, borderRadius: Radius.md, backgroundColor: Colors.amberSoft },
  streakValue: { fontSize: 13, lineHeight: 16, color: Colors.ink, fontWeight: '800' },
  streakLabel: { fontSize: 10, lineHeight: 13, color: Colors.muted, fontWeight: '600' },
  heroCard: { minHeight: 390, borderRadius: Radius.xl, overflow: 'hidden', padding: Spacing.xxl, gap: Spacing.lg, ...Shadow },
  heroGlow: { position: 'absolute', width: 260, height: 260, right: -110, top: -100, borderRadius: 130, backgroundColor: 'rgba(200,239,121,0.09)' },
  heroIconHalo: { position: 'absolute', right: 23, top: 30, width: 88, height: 88, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  heroTitle: { ...Typography.hero, color: Colors.white, letterSpacing: -0.8, maxWidth: '82%' },
  heroSubtitle: { ...Typography.body, color: '#D7E5DE', maxWidth: '86%' },
  goalWrap: { gap: 8, marginTop: 2 },
  goalCopy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  goalLabel: { ...Typography.label, color: '#D7E5DE' },
  goalValue: { ...Typography.label, color: Colors.lime },
  heroButton: { backgroundColor: Colors.lime, borderColor: Colors.lime, alignSelf: 'stretch' },
  quickRow: { flexDirection: 'row', gap: Spacing.sm },
  quickAction: { flex: 1, minWidth: 0, backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, padding: 12, gap: 5, ...Shadow },
  quickIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  quickLabel: { fontSize: 12, lineHeight: 16, color: Colors.ink, fontWeight: '800' },
  quickCaption: { fontSize: 10, lineHeight: 14, color: Colors.muted, fontWeight: '500' },
  walletCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: 17, borderRadius: Radius.lg, overflow: 'hidden', ...Shadow },
  walletIcon: { width: 50, height: 50, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' },
  walletCopy: { flex: 1, gap: 1 },
  walletEyebrow: { fontSize: 9, lineHeight: 12, fontWeight: '900', letterSpacing: 1, color: Colors.lime },
  walletValue: { fontSize: 25, lineHeight: 30, fontWeight: '900', color: Colors.white, letterSpacing: -0.5 },
  walletText: { fontSize: 10, lineHeight: 14, color: '#D7E5DE' },
  walletArrow: { width: 34, height: 34, borderRadius: 13, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center' },
  impactCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: 18, borderRadius: Radius.lg, overflow: 'hidden', ...Shadow },
  impactOrb: { width: 62, height: 62, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' },
  impactOrbInner: { width: 44, height: 44, borderRadius: 17, backgroundColor: 'rgba(200,239,121,0.13)', alignItems: 'center', justifyContent: 'center' },
  impactCopy: { flex: 1, gap: 3 },
  impactEyebrow: { fontSize: 9, lineHeight: 12, fontWeight: '800', letterSpacing: 0.8, color: Colors.lime },
  impactValue: { fontSize: 27, lineHeight: 32, fontWeight: '900', color: Colors.white, letterSpacing: -0.6 },
  impactUnit: { fontSize: 14, fontWeight: '700', color: '#D7E5DE' },
  impactText: { fontSize: 11, lineHeight: 15, color: '#D7E5DE' },
  impactArrow: { width: 34, height: 34, borderRadius: 13, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center' },
  miniStatsRow: { flexDirection: 'row', gap: Spacing.sm },
  miniStat: { flex: 1, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: 12 },
  miniStatIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  miniStatCopy: { flex: 1 },
  miniStatValue: { ...Typography.h3, color: Colors.ink },
  miniStatLabel: { fontSize: 10, lineHeight: 14, color: Colors.muted, fontWeight: '600' },
  sectionGroup: { gap: Spacing.md },
  listGap: { gap: Spacing.sm },
  missionCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.amberSoft, borderColor: Colors.amber },
  missionIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  missionCopy: { flex: 1, gap: 5, minWidth: 0 },
  missionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  missionTitle: { ...Typography.bodyStrong, color: Colors.ink, flex: 1 },
  missionDescription: { ...Typography.small, color: Colors.muted },
  missionProgressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  missionProgressTrack: { flex: 1, minWidth: 0 },
  missionProgressLabel: { ...Typography.label, color: Colors.muted, minWidth: 34, textAlign: 'right' },
  rewardText: { ...Typography.h3, color: '#8B5A08' },
  rewardWrap: { alignItems: 'flex-end' },
  cashRewardText: { fontSize: 9, lineHeight: 12, fontWeight: '900', color: '#8B5A08' },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  chatBubble: { position: 'absolute', right: 18, bottom: 98, width: 62, height: 62, alignItems: 'center', justifyContent: 'center', borderRadius: 23, backgroundColor: Colors.navy, borderWidth: 4, borderColor: Colors.surface, ...Shadow },
  chatBubblePressed: { transform: [{ scale: 0.96 }], opacity: 0.94 },
  chatStatus: { position: 'absolute', top: 6, right: 6, width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.lime, borderWidth: 2, borderColor: Colors.navy },
  chatLeaf: { position: 'absolute', right: -2, bottom: -2, width: 21, height: 21, borderRadius: 8, backgroundColor: Colors.lime, borderWidth: 2, borderColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
});
