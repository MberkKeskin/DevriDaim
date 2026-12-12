import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ActivityCalendarModal } from '@/components/ActivityCalendarModal';
import { AnimatedFlame } from '@/components/AnimatedFlame';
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
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { rewards } from '@/data/missions';
import type { Mission } from '@/types';

const weekDays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export default function MissionsScreen() {
  const { stats, missions, activityLog, redeemedRewards, claimMission, completeMissionDemo } = useApp();
  const [calendarVisible, setCalendarVisible] = useState(false);
  const visibleStreakDays = Math.min(stats.streak, weekDays.length);
  const week = weekDays.map((day, index) => ({ day, done: index < visibleStreakDays }));
  const streakTitle = stats.streak > 0 ? `${stats.streak} günlük serin devam ediyor` : 'İlk yeşil serini başlat';
  const streakSubtitle =
    stats.streak > 0
      ? 'Yarın bir adım daha at ve bonus puana yaklaş.'
      : 'İlk atığını kaydederek haftalık ilerlemeni başlat.';
  const dailyFireActive = Boolean(
    stats.lastDailyCompletionAt
      && new Date(stats.lastDailyCompletionAt).toDateString() === new Date().toDateString(),
  );

  return (
    <AppScreen>
      <AppHeader
        title="Görevler ve ödüller"
        subtitle="Süreklilik davranışa, davranış etkiye dönüşür"
        right={
          <Pill
            label={`${stats.points.toLocaleString('tr-TR')} puan`}
            icon="sparkles"
            color={Colors.navy}
            backgroundColor={Colors.limeSoft}
          />
        }
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${stats.streak} günlük serinin aylık aktivite takvimini aç`}
        onPress={() => setCalendarVisible(true)}
        style={({ pressed }) => [styles.streakCard, pressed && styles.streakCardPressed]}
      >
        <View style={styles.streakHeader}>
          <View style={styles.streakIcon}>
            <AnimatedFlame active={dailyFireActive} size={31} />
          </View>
          <View style={styles.streakCopy}>
            <Text style={styles.streakTitle}>{streakTitle}</Text>
            <Text style={styles.streakSubtitle}>{streakSubtitle}</Text>
          </View>
          <Text style={styles.streakRecord}>Rekor {stats.longestStreak}</Text>
        </View>
        <View style={styles.weekRow}>
          {week.map((item, index) => (
            <View key={item.day} style={styles.dayItem}>
              <View style={[styles.dayCircle, item.done && styles.dayCircleDone]}>
                {item.done ? (
                  <Ionicons name="checkmark" size={17} color={Colors.white} />
                ) : (
                  <Text style={styles.dayIndex}>{index + 1}</Text>
                )}
              </View>
              <Text style={[styles.dayLabel, item.done && styles.dayLabelDone]}>{item.day}</Text>
            </View>
          ))}
        </View>
        <View style={styles.calendarLink}>
          <Ionicons name="calendar-outline" size={17} color={Colors.lime} />
          <Text style={styles.calendarLinkText}>Aylık aktivite takvimini gör</Text>
          <Ionicons name="chevron-forward" size={17} color={Colors.lime} />
        </View>
      </Pressable>

      <View style={styles.sectionGroup}>
        <SectionTitle title="Bu haftanın görevleri" />
        {missions.map((mission) => (
          <MissionCard
            key={mission.id}
            mission={mission}
            onClaim={() => claimMission(mission.id)}
            onDemoComplete={() => completeMissionDemo(mission.id)}
          />
        ))}
      </View>

      <View style={styles.sectionGroup}>
        <SectionTitle title="Ödül kataloğu" />
        <Text style={styles.catalogCaption}>
          Partner ve indirimler pilot anlaşma öncesi örneklenmiştir; gerçek ödüller kurum onayıyla etkinleşir.
        </Text>
        {rewards.map((reward) => {
          const unlocked = stats.points >= reward.points;
          const redeemed = redeemedRewards.some((item) => item.rewardId === reward.id);
          return (
            <Pressable
              key={reward.id}
              accessibilityRole="button"
              accessibilityLabel={`${reward.title} ödülünün detaylarını ve kullanım noktalarını gör`}
              onPress={() => router.push({ pathname: '/reward/[id]', params: { id: reward.id } } as Href)}
              style={({ pressed }) => pressed && styles.rewardPressed}
            >
              <Card style={[styles.rewardCard, redeemed && styles.rewardCardRedeemed]}>
                <View style={[styles.rewardIcon, { backgroundColor: `${reward.color}1F` }]}>
                  <Ionicons name={reward.icon as IconName} size={27} color={reward.color} />
                </View>
                <View style={styles.rewardCopy}>
                  <Text style={styles.rewardTitle}>{reward.title}</Text>
                  <Text style={styles.rewardPartner}>{reward.partner}</Text>
                  <View style={styles.rewardDetailHint}>
                    <Text style={[styles.rewardDetailText, { color: redeemed ? Colors.greenDark : reward.color }]}>
                      {redeemed ? 'Kullanım kodunu gör' : 'Detayları ve noktaları gör'}
                    </Text>
                    <Ionicons name="chevron-forward" size={14} color={redeemed ? Colors.greenDark : reward.color} />
                  </View>
                </View>
                <View style={styles.rewardRight}>
                  <Text style={[styles.rewardPoints, unlocked && styles.rewardPointsUnlocked]}>
                    {reward.points.toLocaleString('tr-TR')}
                  </Text>
                  <Text style={styles.rewardPointsLabel}>puan</Text>
                  <Ionicons
                    name={redeemed ? 'checkmark-circle' : unlocked ? 'lock-open-outline' : 'lock-closed-outline'}
                    size={17}
                    color={redeemed || unlocked ? Colors.green : Colors.muted}
                  />
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>

      <ActivityCalendarModal
        visible={calendarVisible}
        onClose={() => setCalendarVisible(false)}
        activities={activityLog}
        streak={stats.streak}
      />
    </AppScreen>
  );
}

function MissionCard({
  mission,
  onClaim,
  onDemoComplete,
}: {
  mission: Mission;
  onClaim: () => void;
  onDemoComplete: () => void;
}) {
  const button = mission.claimed
    ? { label: 'Alındı', icon: 'checkmark-circle' as IconName, disabled: true, action: onClaim }
    : mission.completed
      ? { label: 'Ödülü al', icon: 'gift-outline' as IconName, disabled: false, action: onClaim }
      : { label: 'Görevi tamamla', icon: 'checkmark-circle-outline' as IconName, disabled: false, action: onDemoComplete };

  return (
    <Card style={styles.missionCard}>
      <View style={styles.missionTop}>
        <View style={[styles.missionIcon, { backgroundColor: mission.softColor }]}>
          <Ionicons name={mission.icon as IconName} size={26} color={mission.color} />
        </View>
        <View style={styles.missionCopy}>
          <Text style={styles.missionTitle}>{mission.title}</Text>
          <Text style={styles.missionDescription}>{mission.description}</Text>
        </View>
        <View style={styles.missionReward}>
          <Text style={styles.missionRewardValue}>+{mission.reward}</Text>
          <Text style={styles.missionRewardLabel}>PUAN</Text>
          {!!mission.cashReward && (
            <Text style={styles.missionCashReward}>+₺{mission.cashReward.toLocaleString('tr-TR')}</Text>
          )}
        </View>
      </View>
      <View style={styles.progressRow}>
        <View style={styles.progressTrackSlot}>
          <ProgressBar value={mission.current / mission.target} color={mission.color} />
        </View>
        <Text style={styles.progressLabel}>{mission.current}/{mission.target}</Text>
      </View>
      <ActionButton
        label={button.label}
        icon={button.icon}
        variant={mission.completed && !mission.claimed ? 'primary' : 'secondary'}
        disabled={button.disabled}
        onPress={button.action}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  streakCard: {
    borderRadius: Radius.xl,
    backgroundColor: Colors.navy,
    padding: Spacing.xl,
    gap: Spacing.xl,
  },
  streakCardPressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  streakHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  streakIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#3B4631',
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakCopy: { flex: 1, gap: 3 },
  streakTitle: { ...Typography.h3, color: Colors.white },
  streakSubtitle: { ...Typography.small, color: '#C6D5CD' },
  streakRecord: { ...Typography.label, color: Colors.lime },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayItem: { alignItems: 'center', gap: 6 },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#345044',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleDone: { backgroundColor: Colors.green },
  dayIndex: { ...Typography.label, color: '#AABBB2' },
  dayLabel: { fontSize: 10, color: '#92A69B', fontWeight: '700' },
  dayLabelDone: { color: Colors.white },
  calendarLink: {
    minHeight: 38,
    borderRadius: Radius.md,
    backgroundColor: '#24473A',
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  calendarLinkText: { ...Typography.label, color: Colors.lime, flex: 1 },
  sectionGroup: { gap: Spacing.md },
  missionCard: { gap: Spacing.md },
  missionTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  missionIcon: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  missionCopy: { flex: 1, minWidth: 0, gap: 3 },
  missionTitle: { ...Typography.bodyStrong, color: Colors.ink },
  missionDescription: { ...Typography.small, color: Colors.muted },
  missionReward: { alignItems: 'center' },
  missionRewardValue: { ...Typography.h3, color: Colors.greenDark },
  missionRewardLabel: { fontSize: 8, fontWeight: '800', color: Colors.muted },
  missionCashReward: { fontSize: 10, lineHeight: 13, fontWeight: '900', color: Colors.amber, marginTop: 2 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  progressTrackSlot: { flex: 1, minWidth: 0 },
  progressLabel: { ...Typography.label, color: Colors.muted, width: 34, textAlign: 'right' },
  catalogCaption: { ...Typography.small, color: Colors.muted, marginTop: -Spacing.sm },
  rewardCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  rewardCardRedeemed: { borderColor: Colors.green, backgroundColor: Colors.greenSoft },
  rewardPressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  rewardIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  rewardCopy: { flex: 1, gap: 2 },
  rewardTitle: { ...Typography.bodyStrong, color: Colors.ink },
  rewardPartner: { ...Typography.small, color: Colors.muted },
  rewardDetailHint: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 4 },
  rewardDetailText: { fontSize: 10, lineHeight: 13, fontWeight: '800' },
  rewardRight: { alignItems: 'center' },
  rewardPoints: { ...Typography.h3, color: Colors.muted },
  rewardPointsUnlocked: { color: Colors.greenDark },
  rewardPointsLabel: { fontSize: 10, color: Colors.muted },
});
