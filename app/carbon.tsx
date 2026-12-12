import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, Card, IconButton, Pill, ProgressBar, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { indicatorDisclaimer, wasteCatalog } from '@/data/wasteCatalog';
import type { WasteKey } from '@/types';

const calculatorKeys: WasteKey[] = ['plastic_bottle', 'aluminum_can', 'glass', 'paper', 'organic', 'battery'];

export default function CarbonScreen() {
  const { stats, trackedWaste } = useApp();
  const [counts, setCounts] = useState<Record<WasteKey, number>>({
    plastic_bottle: 0,
    aluminum_can: 0,
    glass: 0,
    paper: 0,
    organic: 0,
    battery: 0,
  });
  const pulse = useRef(new Animated.Value(1)).current;

  const estimatedKg = useMemo(
    () => calculatorKeys.reduce((sum, key) => sum + counts[key] * wasteCatalog[key].carbonKg, 0),
    [counts],
  );
  const selectedCount = useMemo(() => calculatorKeys.reduce((sum, key) => sum + counts[key], 0), [counts]);
  const totalDisplay = stats.carbonSavedKg + estimatedKg;
  const verifiedCarbon = trackedWaste.filter((item) => item.status === 'verified').reduce((sum, item) => sum + item.carbonKg, 0);

  const changeCount = (key: WasteKey, delta: number) => {
    setCounts((current) => ({ ...current, [key]: Math.max(0, current[key] + delta) }));
    if (delta > 0) {
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.055, duration: 100, useNativeDriver: true }),
        Animated.spring(pulse, { toValue: 1, friction: 5, useNativeDriver: true }),
      ]).start();
      if (Platform.OS !== 'web') void Haptics.selectionAsync();
    }
  };

  const reset = () => {
    setCounts({ plastic_bottle: 0, aluminum_can: 0, glass: 0, paper: 0, organic: 0, battery: 0 });
  };

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.header}>
        <IconButton icon="arrow-back" label="Ana sayfaya dön" onPress={() => router.back()} />
        <View style={styles.headerCopy}>
          <Text style={styles.headerEyebrow}>KİŞİSEL ETKİ MERKEZİ</Text>
          <Text style={styles.headerTitle}>Karbon kazanımın</Text>
        </View>
        <Pill label="Canlı hesap" icon="calculator-outline" color={Colors.greenDark} backgroundColor={Colors.greenSoft} />
      </View>

      <LinearGradient
        colors={['#12392C', '#1E694B', '#38A473']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroGlowOne} />
        <View style={styles.heroGlowTwo} />
        <View style={styles.heroTopRow}>
          <View>
            <Text style={styles.heroEyebrow}>TOPLAM GÖRÜNEN ETKİ</Text>
            <Text style={styles.heroValue}>{totalDisplay.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
            <Text style={styles.heroUnit}>kg CO₂e geri kazanım göstergesi</Text>
          </View>
          <Animated.View style={[styles.carbonOrb, { transform: [{ scale: pulse }] }]}>
            <View style={styles.orbRing}>
              <Ionicons name="leaf" size={38} color={Colors.navy} />
            </View>
            {selectedCount > 0 && <View style={styles.orbBadge}><Text style={styles.orbBadgeText}>+{selectedCount}</Text></View>}
          </Animated.View>
        </View>

        <View style={styles.heroProgress}>
          <View style={styles.progressCopy}>
            <Text style={styles.progressLabel}>Aylık 5 kg hedefi</Text>
            <Text style={styles.progressValue}>%{Math.round(Math.min(totalDisplay / 5, 1) * 100)}</Text>
          </View>
          <ProgressBar value={totalDisplay / 5} color={Colors.lime} trackColor="rgba(255,255,255,0.18)" height={9} />
        </View>

        <View style={styles.heroStats}>
          <HeroStat value={`${stats.carbonSavedKg.toLocaleString('tr-TR')} kg`} label="kayıtlı etki" />
          <View style={styles.heroDivider} />
          <HeroStat value={`+${estimatedKg.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg`} label="seçili tahmin" />
          <View style={styles.heroDivider} />
          <HeroStat value={`${selectedCount}`} label="seçili parça" />
        </View>
      </LinearGradient>

      <View style={styles.sectionGroup}>
        <View style={styles.calculatorHeading}>
          <View style={styles.headingCopy}>
            <SectionTitle title="Atık ekleyerek hesapla" />
            <Text style={styles.sectionSubtitle}>Geri dönüşüm ikonuna her dokunuşta tahmini katkı toplamına eklenir.</Text>
          </View>
          {selectedCount > 0 && (
            <Pressable accessibilityRole="button" onPress={reset} style={styles.resetButton}>
              <Ionicons name="refresh" size={15} color={Colors.muted} />
              <Text style={styles.resetText}>Sıfırla</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.materialGrid}>
          {calculatorKeys.map((key) => {
            const profile = wasteCatalog[key];
            const count = counts[key];
            return (
              <View key={key} style={[styles.materialCard, count > 0 && { borderColor: profile.color }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${profile.shortName} ekle`}
                  onPress={() => changeCount(key, 1)}
                  style={({ pressed }) => [styles.materialMain, pressed && styles.pressed]}
                >
                  <View style={[styles.materialIcon, { backgroundColor: profile.softColor }]}>
                    <Ionicons name={profile.icon as IconName} size={29} color={profile.color} />
                    <View style={[styles.recycleBadge, { backgroundColor: profile.color }]}>
                      <Ionicons name="sync" size={11} color={Colors.white} />
                    </View>
                  </View>
                  <Text style={styles.materialName}>{profile.shortName}</Text>
                  <Text style={styles.materialFactor}>+{profile.carbonKg.toLocaleString('tr-TR')} kg CO₂e</Text>
                  <Text style={styles.tapHint}>İkona dokun</Text>
                </Pressable>
                <View style={styles.counter}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${profile.shortName} azalt`} disabled={count === 0} onPress={() => changeCount(key, -1)} style={[styles.counterButton, count === 0 && styles.counterDisabled]}>
                    <Ionicons name="remove" size={17} color={Colors.inkSoft} />
                  </Pressable>
                  <Text style={[styles.counterValue, count > 0 && { color: profile.color }]}>{count}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${profile.shortName} artır`} onPress={() => changeCount(key, 1)} style={styles.counterButton}>
                    <Ionicons name="add" size={17} color={Colors.inkSoft} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionGroup}>
        <SectionTitle title="Etkinin karşılığı" />
        <View style={styles.equivalenceRow}>
          <Equivalence icon="car-outline" value={`${(estimatedKg / 0.192).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km`} label="otomobil emisyonuna eşdeğer önleme" color={Colors.blue} soft={Colors.blueSoft} />
          <Equivalence icon="flash-outline" value={`${(estimatedKg * 1.6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} kWh`} label="tahmini enerji karşılığı" color={Colors.amber} soft={Colors.amberSoft} />
        </View>
      </View>

      <Card style={styles.verifiedCard}>
        <View style={styles.verifiedIcon}>
          <Ionicons name="shield-checkmark" size={24} color={Colors.greenDark} />
        </View>
        <View style={styles.verifiedCopy}>
          <Text style={styles.verifiedTitle}>Doğrulanmış döngü etkisi</Text>
          <Text style={styles.verifiedText}>Takip sürecini tamamlayan kayıtların toplamı</Text>
        </View>
        <Text style={styles.verifiedValue}>{verifiedCarbon.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} kg</Text>
      </Card>

      <View style={styles.disclaimer}>
        <Ionicons name="information-circle-outline" size={20} color={Colors.blue} />
        <Text style={styles.disclaimerText}>{indicatorDisclaimer}</Text>
      </View>
    </AppScreen>
  );
}

function HeroStat({ value, label }: { value: string; label: string }) {
  return <View style={styles.heroStat}><Text style={styles.heroStatValue}>{value}</Text><Text style={styles.heroStatLabel}>{label}</Text></View>;
}

function Equivalence({ icon, value, label, color, soft }: { icon: IconName; value: string; label: string; color: string; soft: string }) {
  return (
    <Card style={styles.equivalenceCard}>
      <View style={[styles.equivalenceIcon, { backgroundColor: soft }]}><Ionicons name={icon} size={21} color={color} /></View>
      <Text style={styles.equivalenceValue}>{value}</Text>
      <Text style={styles.equivalenceLabel}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  headerCopy: { flex: 1, gap: 2 },
  headerEyebrow: { fontSize: 9, lineHeight: 12, color: Colors.greenDark, fontWeight: '800', letterSpacing: 1.05 },
  headerTitle: { ...Typography.h2, color: Colors.ink, letterSpacing: -0.4 },
  hero: { minHeight: 350, borderRadius: Radius.xl, overflow: 'hidden', padding: Spacing.xxl, gap: Spacing.xl, ...Shadow },
  heroGlowOne: { position: 'absolute', width: 230, height: 230, borderRadius: 115, right: -90, top: -90, backgroundColor: 'rgba(200,239,121,0.10)' },
  heroGlowTwo: { position: 'absolute', width: 150, height: 150, borderRadius: 75, left: -70, bottom: -80, backgroundColor: 'rgba(255,255,255,0.07)' },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md },
  heroEyebrow: { ...Typography.label, color: Colors.lime, letterSpacing: 1.05 },
  heroValue: { fontSize: 48, lineHeight: 55, fontWeight: '900', color: Colors.white, letterSpacing: -1.5, marginTop: 7 },
  heroUnit: { ...Typography.small, color: '#D4E4DC', maxWidth: 180 },
  carbonOrb: { width: 94, height: 94, borderRadius: 35, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  orbRing: { width: 68, height: 68, borderRadius: 27, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center' },
  orbBadge: { position: 'absolute', right: -5, top: -5, minWidth: 31, height: 28, borderRadius: 12, paddingHorizontal: 7, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center' },
  orbBadgeText: { ...Typography.label, color: Colors.greenDark },
  heroProgress: { gap: 8 },
  progressCopy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressLabel: { ...Typography.label, color: '#D4E4DC' },
  progressValue: { ...Typography.label, color: Colors.lime },
  heroStats: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: Radius.lg, backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' },
  heroStat: { flex: 1, alignItems: 'center', gap: 2 },
  heroStatValue: { fontSize: 14, lineHeight: 18, color: Colors.white, fontWeight: '800' },
  heroStatLabel: { fontSize: 9, lineHeight: 12, color: '#C8DBD1', fontWeight: '600', textAlign: 'center' },
  heroDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.17)' },
  sectionGroup: { gap: Spacing.md },
  calculatorHeading: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.md },
  headingCopy: { flex: 1, gap: 3 },
  sectionSubtitle: { ...Typography.small, color: Colors.muted },
  resetButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: Colors.surfaceMuted },
  resetText: { fontSize: 11, color: Colors.muted, fontWeight: '700' },
  materialGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  materialCard: { width: '48.6%', minHeight: 218, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, overflow: 'hidden', ...Shadow },
  materialMain: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingTop: 16, gap: 4 },
  materialIcon: { width: 64, height: 64, borderRadius: 23, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  recycleBadge: { position: 'absolute', right: -3, bottom: -3, width: 25, height: 25, borderRadius: 10, borderWidth: 3, borderColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  materialName: { ...Typography.bodyStrong, color: Colors.ink },
  materialFactor: { fontSize: 11, lineHeight: 15, color: Colors.greenDark, fontWeight: '800' },
  tapHint: { fontSize: 9, lineHeight: 12, color: Colors.muted, fontWeight: '600' },
  counter: { height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 15, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surfaceTint },
  counterButton: { width: 30, height: 30, borderRadius: 11, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  counterDisabled: { opacity: 0.35 },
  counterValue: { minWidth: 25, textAlign: 'center', fontSize: 18, fontWeight: '900', color: Colors.ink },
  equivalenceRow: { flexDirection: 'row', gap: Spacing.sm },
  equivalenceCard: { flex: 1, minHeight: 145, gap: 7, padding: 14 },
  equivalenceIcon: { width: 39, height: 39, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  equivalenceValue: { ...Typography.h2, color: Colors.ink },
  equivalenceLabel: { fontSize: 11, lineHeight: 16, color: Colors.muted },
  verifiedCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  verifiedIcon: { width: 48, height: 48, borderRadius: 17, backgroundColor: Colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  verifiedCopy: { flex: 1, gap: 2 },
  verifiedTitle: { ...Typography.bodyStrong, color: Colors.ink },
  verifiedText: { fontSize: 11, lineHeight: 15, color: Colors.muted },
  verifiedValue: { ...Typography.h3, color: Colors.greenDark },
  disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, padding: 14, borderRadius: Radius.md, backgroundColor: Colors.blueSoft },
  disclaimerText: { flex: 1, fontSize: 10, lineHeight: 15, color: Colors.inkSoft },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
