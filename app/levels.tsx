import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppScreen, Card, IconButton, Pill, ProgressBar, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { getLevelProgress, levels } from '@/data/levels';

export default function LevelsScreen() {
  const { stats } = useApp();
  const progress = getLevelProgress(stats.experiencePoints);

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.header}>
        <IconButton icon="arrow-back" label="Profile dön" onPress={() => router.back()} />
        <View style={styles.headerCopy}>
          <Text style={styles.headerEyebrow}>DÖNGÜ YOLCULUĞU</Text>
          <Text style={styles.headerTitle}>Seviyeler ve ilerleme</Text>
        </View>
        <Pill label={`${stats.experiencePoints.toLocaleString('tr-TR')} XP`} icon="sparkles" color={Colors.navy} backgroundColor={Colors.limeSoft} />
      </View>

      <LinearGradient colors={['#12392C', '#1D6549', '#31936A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroGlow} />
        <View style={styles.levelIcon}><Ionicons name={progress.current.icon as IconName} size={36} color={Colors.navy} /></View>
        <Text style={styles.levelEyebrow}>ŞU ANKİ SEVİYEN</Text>
        <Text style={styles.levelNumber}>Seviye {progress.current.level}</Text>
        <Text style={styles.levelName}>{progress.current.name}</Text>
        <Text style={styles.levelBenefit}>{progress.current.benefit}</Text>

        <View style={styles.progressCard}>
          <View style={styles.progressCopy}>
            <View><Text style={styles.progressLabel}>{progress.next ? `Seviye ${progress.next.level}: ${progress.next.name}` : 'En yüksek seviye'}</Text><Text style={styles.progressMeta}>{progress.next ? `${progress.remaining.toLocaleString('tr-TR')} XP kaldı` : 'Tüm seviyeler tamamlandı'}</Text></View>
            <Text style={styles.progressPercent}>%{Math.round(progress.progress * 100)}</Text>
          </View>
          <ProgressBar value={progress.progress} color={Colors.lime} trackColor="rgba(255,255,255,0.18)" height={9} />
          <View style={styles.xpScale}><Text style={styles.xpScaleText}>{progress.current.minimumExperience.toLocaleString('tr-TR')} XP</Text><Text style={styles.xpScaleCurrent}>{stats.experiencePoints.toLocaleString('tr-TR')} XP</Text><Text style={styles.xpScaleText}>{progress.next?.minimumExperience.toLocaleString('tr-TR') ?? 'MAX'} XP</Text></View>
        </View>
      </LinearGradient>

      <View style={styles.balanceNote}>
        <Ionicons name="information-circle-outline" size={21} color={Colors.blue} />
        <Text style={styles.balanceNoteText}>Seviye, yaşam boyu kazandığın deneyim puanıyla ilerler. Ödül kullanırken harcadığın <Text style={styles.noteStrong}>bakiye puanı</Text> seviyeni düşürmez.</Text>
      </View>

      <View style={styles.sectionGroup}>
        <SectionTitle title="Tüm seviyeler" />
        <View style={styles.timeline}>
          {levels.map((level, index) => {
            const isCurrent = level.level === progress.current.level;
            const completed = level.level < progress.current.level;
            const future = level.level > progress.current.level;
            return (
              <View key={level.level} style={styles.levelRow}>
                <View style={styles.timelineRail}>
                  <View style={[styles.timelineDot, completed && styles.timelineDotComplete, isCurrent && styles.timelineDotCurrent]}>
                    {completed ? <Ionicons name="checkmark" size={16} color={Colors.white} /> : <Text style={[styles.timelineNumber, isCurrent && styles.timelineNumberCurrent]}>{level.level}</Text>}
                  </View>
                  {index < levels.length - 1 ? <View style={[styles.timelineLine, completed && styles.timelineLineComplete]} /> : null}
                </View>
                <Card style={[styles.levelCard, isCurrent && { borderColor: level.color, backgroundColor: level.softColor }, future && styles.futureCard]}>
                  <View style={[styles.listIcon, { backgroundColor: level.softColor }]}><Ionicons name={level.icon as IconName} size={23} color={level.color} /></View>
                  <View style={styles.listCopy}>
                    <View style={styles.listTitleRow}><Text style={styles.listLevel}>Seviye {level.level}</Text>{isCurrent ? <Pill label="Şu an" color={level.color} backgroundColor={Colors.surface} /> : completed ? <Text style={styles.completedLabel}>Tamamlandı</Text> : <Ionicons name="lock-closed-outline" size={15} color={Colors.muted} />}</View>
                    <Text style={styles.listName}>{level.name}</Text>
                    <Text style={styles.listBenefit}>{level.benefit}</Text>
                    <Text style={[styles.listRequirement, isCurrent && { color: level.color }]}>{level.minimumExperience.toLocaleString('tr-TR')} XP</Text>
                  </View>
                </Card>
              </View>
            );
          })}
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  headerCopy: { flex: 1, gap: 2 },
  headerEyebrow: { fontSize: 9, lineHeight: 12, fontWeight: '800', letterSpacing: 1.05, color: Colors.greenDark },
  headerTitle: { ...Typography.h2, color: Colors.ink },
  hero: { minHeight: 440, borderRadius: Radius.xl, overflow: 'hidden', padding: Spacing.xxl, alignItems: 'center', gap: 4, ...Shadow },
  heroGlow: { position: 'absolute', width: 260, height: 260, top: -120, right: -100, borderRadius: 130, backgroundColor: 'rgba(200,239,121,0.10)' },
  levelIcon: { width: 82, height: 82, borderRadius: 29, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center', marginBottom: 13 },
  levelEyebrow: { ...Typography.label, color: Colors.lime, letterSpacing: 1.1 },
  levelNumber: { color: Colors.white, fontSize: 32, lineHeight: 38, fontWeight: '900', letterSpacing: -0.6 },
  levelName: { ...Typography.h2, color: Colors.white },
  levelBenefit: { ...Typography.small, color: '#D2E2DA', textAlign: 'center', maxWidth: 290 },
  progressCard: { width: '100%', marginTop: Spacing.xl, padding: 15, borderRadius: Radius.lg, backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.11)', gap: 10 },
  progressCopy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  progressLabel: { ...Typography.label, color: Colors.white },
  progressMeta: { fontSize: 10, lineHeight: 13, color: '#BCD1C6', marginTop: 2 },
  progressPercent: { ...Typography.h3, color: Colors.lime },
  xpScale: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  xpScaleText: { fontSize: 9, lineHeight: 12, color: '#AFC6BA', fontWeight: '600' },
  xpScaleCurrent: { fontSize: 10, lineHeight: 13, color: Colors.lime, fontWeight: '800' },
  balanceNote: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, padding: 14, borderRadius: Radius.lg, backgroundColor: Colors.blueSoft },
  balanceNoteText: { flex: 1, ...Typography.small, color: Colors.inkSoft },
  noteStrong: { fontWeight: '800', color: Colors.ink },
  sectionGroup: { gap: Spacing.md },
  timeline: { gap: 0 },
  levelRow: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.sm },
  timelineRail: { width: 34, alignItems: 'center' },
  timelineDot: { width: 30, height: 30, borderRadius: 12, backgroundColor: Colors.surfaceMuted, borderWidth: 2, borderColor: Colors.borderStrong, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  timelineDotComplete: { backgroundColor: Colors.green, borderColor: Colors.green },
  timelineDotCurrent: { backgroundColor: Colors.lime, borderColor: Colors.greenDark, transform: [{ scale: 1.08 }] },
  timelineNumber: { ...Typography.label, color: Colors.muted },
  timelineNumberCurrent: { color: Colors.navy },
  timelineLine: { flex: 1, width: 3, minHeight: 94, marginVertical: -2, backgroundColor: Colors.border },
  timelineLineComplete: { backgroundColor: Colors.greenSoft },
  levelCard: { flex: 1, minHeight: 118, marginBottom: Spacing.sm, flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, padding: 14, shadowOpacity: 0, elevation: 0 },
  futureCard: { opacity: 0.72 },
  listIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  listCopy: { flex: 1, gap: 2 },
  listTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  listLevel: { fontSize: 10, lineHeight: 13, fontWeight: '800', letterSpacing: 0.7, color: Colors.muted },
  completedLabel: { fontSize: 10, lineHeight: 13, fontWeight: '700', color: Colors.greenDark },
  listName: { ...Typography.h3, color: Colors.ink },
  listBenefit: { fontSize: 11, lineHeight: 15, color: Colors.muted },
  listRequirement: { fontSize: 10, lineHeight: 13, color: Colors.muted, fontWeight: '800', marginTop: 3 },
});
