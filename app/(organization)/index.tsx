import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionButton, AppHeader, AppScreen, Card, Pill, ProgressBar, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import {
  materialColors,
  regionMetrics,
  weeklyCollectionByRegion,
  type RegionId,
} from '@/data/organization';
import { wasteCatalog } from '@/data/wasteCatalog';
import type { WasteKey } from '@/types';

type RegionFilter = 'all' | RegionId;
type NudgeKey = 'social-proof' | 'right-time' | 'collective-reward';
type ActivePilot = { region: RegionFilter; nudge: NudgeKey; startedAt: string };

const nudgeStrategies: Record<NudgeKey, {
  title: string;
  shortTitle: string;
  message: string;
  icon: IconName;
  contaminationDrop: number;
  participationGain: number;
  impactMultiplier: number;
}> = {
  'social-proof': {
    title: 'Mahalle normu mesajı',
    shortTitle: 'Sosyal kanıt',
    message: '“Mahallendeki 10 haneden 7’si ambalajını doğru ayırdı.” Yerel ve olumlu norm görünür kılınır.',
    icon: 'people-outline',
    contaminationDrop: 1.6,
    participationGain: 11,
    impactMultiplier: 0.72,
  },
  'right-time': {
    title: 'Doğru an hatırlatması',
    shortTitle: 'Doğru zaman',
    message: 'Doluluk ve kullanım yoğunluğuna göre kullanıcıya en uygun teslim saati ve alternatif kutu bildirilir.',
    icon: 'time-outline',
    contaminationDrop: 1.1,
    participationGain: 15,
    impactMultiplier: 0.9,
  },
  'collective-reward': {
    title: 'Mahalle ortak hedefi',
    shortTitle: 'Ortak ödül',
    message: 'Bireysel puan yerine mahallenin kirlilik eşiğini birlikte düşürdüğü doğrulanınca ortak fayda açılır.',
    icon: 'trophy-outline',
    contaminationDrop: 2.3,
    participationGain: 9,
    impactMultiplier: 1.08,
  },
};

const chartMaterialKeys: WasteKey[] = [
  'paper',
  'plastic_bottle',
  'glass',
  'aluminum_can',
  'organic',
  'battery',
];

const emptyMaterials = (): Record<WasteKey, number> => ({
  paper: 0,
  plastic_bottle: 0,
  glass: 0,
  aluminum_can: 0,
  organic: 0,
  battery: 0,
});

export default function OrganizationDashboardScreen() {
  const { authUser, bins } = useApp();
  const [region, setRegion] = useState<RegionFilter>('all');
  const [selectedNudge, setSelectedNudge] = useState<NudgeKey>('social-proof');
  const [activePilot, setActivePilot] = useState<ActivePilot | null>(null);
  const selectedRegions = region === 'all' ? regionMetrics : regionMetrics.filter((item) => item.id === region);
  const metrics = useMemo(() => ({
    collectedKg: selectedRegions.reduce((sum, item) => sum + item.collectedKg, 0),
    energyKwh: selectedRegions.reduce((sum, item) => sum + item.processingEnergyKwh, 0),
    carbonSavedKg: selectedRegions.reduce((sum, item) => sum + item.carbonSavedKg, 0),
    recyclingRate: Math.round(selectedRegions.reduce((sum, item) => sum + item.recyclingRate, 0) / Math.max(1, selectedRegions.length)),
    contaminationRate: selectedRegions.reduce((sum, item) => sum + item.contaminationRate, 0) / Math.max(1, selectedRegions.length),
  }), [selectedRegions]);
  const averageFill = bins.length ? Math.round(bins.reduce((sum, bin) => sum + bin.fillPercent, 0) / bins.length) : 0;
  const weeklyCollection = useMemo(() => {
    const selectedIds: RegionId[] = region === 'all'
      ? regionMetrics.map((item) => item.id)
      : [region];

    return weeklyCollectionByRegion.cankaya.map((template, index) => {
      const materials = emptyMaterials();
      chartMaterialKeys.forEach((key) => {
        materials[key] = selectedIds.reduce(
          (sum, regionId) => sum + (weeklyCollectionByRegion[regionId][index]?.materials[key] ?? 0),
          0,
        );
      });
      return {
        day: template.day,
        materials,
        totalKg: chartMaterialKeys.reduce((sum, key) => sum + materials[key], 0),
      };
    });
  }, [region]);
  const maxWeekly = Math.max(1, ...weeklyCollection.map((item) => item.totalKg));
  const weeklyTotalKg = weeklyCollection.reduce((sum, item) => sum + item.totalKg, 0);
  const dailyAverageKg = weeklyTotalKg / Math.max(1, weeklyCollection.length);
  const materialTotals = chartMaterialKeys.reduce<Record<WasteKey, number>>((totals, key) => {
    totals[key] = weeklyCollection.reduce((sum, item) => sum + item.materials[key], 0);
    return totals;
  }, emptyMaterials());
  const dominantMaterial = chartMaterialKeys.reduce((dominant, key) =>
    materialTotals[key] > materialTotals[dominant] ? key : dominant,
  chartMaterialKeys[0]!);
  const firstWorkdays = weeklyCollection.slice(0, 3).reduce((sum, item) => sum + item.totalKg, 0) / 3;
  const laterWorkdays = weeklyCollection.slice(3, 6).reduce((sum, item) => sum + item.totalKg, 0) / 3;
  const weeklyTrend = firstWorkdays
    ? ((laterWorkdays - firstWorkdays) / firstWorkdays) * 100
    : 0;
  const selectedRegionLabel = region === 'all'
    ? 'Tüm bölgeler'
    : regionMetrics.find((item) => item.id === region)?.name ?? 'Seçili bölge';
  const nudge = nudgeStrategies[selectedNudge];
  const predictedContamination = Math.max(0, metrics.contaminationRate - nudge.contaminationDrop);
  const predictedCarbonKg = Math.round((weeklyTotalKg / 1000) * 4 * 18 * nudge.impactMultiplier);
  const currentPilotActive = activePilot?.region === region && activePilot.nudge === selectedNudge;

  useEffect(() => {
    let mounted = true;
    if (!authUser?.id) return () => { mounted = false; };
    AsyncStorage.getItem(`devridaim-behavior-pilot-v1:${authUser.id}`)
      .then((stored) => {
        if (!mounted || !stored) return;
        try {
          setActivePilot(JSON.parse(stored) as ActivePilot);
        } catch {
          setActivePilot(null);
        }
      })
      .catch(() => undefined);
    return () => { mounted = false; };
  }, [authUser?.id]);

  const activatePilot = () => {
    if (!authUser?.id) return;
    const pilot: ActivePilot = { region, nudge: selectedNudge, startedAt: new Date().toISOString() };
    setActivePilot(pilot);
    AsyncStorage.setItem(`devridaim-behavior-pilot-v1:${authUser.id}`, JSON.stringify(pilot)).catch(() => undefined);
  };

  return <AppScreen>
    <AppHeader title="Bölgesel döngü paneli" subtitle={`${authUser?.organization} • operasyon karar desteği`} right={<View style={styles.liveBadge}><View style={styles.liveDot} /><Text style={styles.liveText}>Güncel</Text></View>} />

    <View style={styles.filters}>
      <RegionChip label="Tüm bölgeler" selected={region === 'all'} onPress={() => setRegion('all')} />
      {regionMetrics.map((item) => <RegionChip key={item.id} label={item.name} selected={region === item.id} onPress={() => setRegion(item.id)} />)}
    </View>

    <View style={styles.hero}>
      <View style={styles.heroTop}><View><Text style={styles.heroEyebrow}>BU AY TOPLANAN</Text><Text style={styles.heroValue}>{(metrics.collectedKg / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ton</Text></View><View style={styles.heroIcon}><Ionicons name="leaf" size={26} color={Colors.white} /></View></View>
      <View style={styles.rateRow}><Text style={styles.rateLabel}>Geri kazanım oranı</Text><Text style={styles.rateValue}>%{metrics.recyclingRate}</Text></View>
      <ProgressBar value={metrics.recyclingRate / 100} color={Colors.lime} trackColor="rgba(255,255,255,0.16)" height={10} />
      <Text style={styles.heroFootnote}>Hedefe kalan: %{Math.max(0, 75 - metrics.recyclingRate)} • önceki aya göre +%6,4</Text>
    </View>

    <View style={styles.kpiGrid}>
      <KpiCard icon="flash-outline" value={`${(metrics.energyKwh / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} MWh`} label="Tahmini işlem enerjisi" color={Colors.amber} soft={Colors.amberSoft} />
      <KpiCard icon="cloud-done-outline" value={`${(metrics.carbonSavedKg / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ton`} label="Önlenen CO₂e" color={Colors.green} soft={Colors.greenSoft} />
      <KpiCard icon="trash-bin-outline" value={`%${averageFill}`} label="Kutu doluluk ort." color={Colors.blue} soft={Colors.blueSoft} />
      <KpiCard icon="warning-outline" value={`%${metrics.contaminationRate.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`} label="Karışım / kirlilik" color={Colors.red} soft={Colors.redSoft} />
    </View>

    <Card style={styles.chartCard}>
      <View style={styles.chartHeader}>
        <View style={styles.chartHeadingCopy}>
          <Text style={styles.chartTitle}>Haftalık toplama akışı</Text>
          <Text style={styles.chartSubtitle}>{selectedRegionLabel} • günlük malzeme kırılımı • kg</Text>
        </View>
        <View style={styles.trendBadge}>
          <Ionicons name={weeklyTrend >= 0 ? 'trending-up' : 'trending-down'} size={15} color={weeklyTrend >= 0 ? Colors.greenDark : Colors.red} />
          <Text style={[styles.trendText, weeklyTrend < 0 && styles.trendTextDown]}>{weeklyTrend >= 0 ? '+' : ''}%{weeklyTrend.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}</Text>
        </View>
      </View>
      <View style={styles.chartSummary}>
        <ChartSummaryItem label="Haftalık toplam" value={`${(weeklyTotalKg / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ton`} />
        <View style={styles.chartSummaryDivider} />
        <ChartSummaryItem label="Günlük ortalama" value={`${Math.round(dailyAverageKg).toLocaleString('tr-TR')} kg`} />
        <View style={styles.chartSummaryDivider} />
        <ChartSummaryItem label="En yüksek pay" value={wasteCatalog[dominantMaterial].shortName} color={materialColors[dominantMaterial]} />
      </View>
      <View style={styles.legend}>
        {chartMaterialKeys.map((key) => (
          <View key={key} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: materialColors[key] }]} />
            <Text style={styles.legendText}>{wasteCatalog[key].shortName}</Text>
          </View>
        ))}
      </View>
      <View style={styles.chart}>
        {weeklyCollection.map((item) => (
          <View key={item.day} style={styles.barColumn}>
            <Text style={styles.barValue}>{item.totalKg >= 1000 ? `${(item.totalKg / 1000).toFixed(1)}t` : Math.round(item.totalKg)}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barStack, { height: `${Math.max(12, (item.totalKg / maxWeekly) * 100)}%` }]}>
                {chartMaterialKeys.map((key) => (
                  <View
                    key={key}
                    style={{
                      height: `${item.totalKg ? (item.materials[key] / item.totalKg) * 100 : 0}%`,
                      backgroundColor: materialColors[key],
                    }}
                  />
                ))}
              </View>
            </View>
            <Text style={styles.barLabel}>{item.day}</Text>
          </View>
        ))}
      </View>
    </Card>

    <View style={styles.section}>
      <SectionTitle title="Davranış dönüşümü laboratuvarı" />
      <Card style={styles.behaviorCard}>
        <View style={styles.behaviorHeader}>
          <View style={styles.behaviorHeading}>
            <View style={styles.behaviorIcon}><Ionicons name="flask-outline" size={23} color={Colors.purple} /></View>
            <View style={styles.behaviorCopy}>
              <Text style={styles.behaviorEyebrow}>4 HAFTALIK A/B PİLOT SİMÜLASYONU</Text>
              <Text style={styles.behaviorTitle}>{selectedRegionLabel} için müdahale tasarla</Text>
            </View>
          </View>
          <Pill label="Ölçülebilir pilot" icon="analytics-outline" color={Colors.purple} backgroundColor={Colors.purpleSoft} />
        </View>

        <Text style={styles.behaviorText}>Aynı bölgedeki benzer kullanıcı gruplarından A grubu standart mesajı, B grubu seçilen davranış müdahalesini alır. Başarı; katılım, kirlilik ve doğrulanmış teslimle ölçülür.</Text>

        <View style={styles.nudgeSelector}>
          {(Object.keys(nudgeStrategies) as NudgeKey[]).map((key) => {
            const item = nudgeStrategies[key];
            const selected = key === selectedNudge;
            return (
              <Pressable key={key} onPress={() => setSelectedNudge(key)} style={[styles.nudgeChip, selected && styles.nudgeChipSelected]}>
                <Ionicons name={item.icon} size={17} color={selected ? Colors.white : Colors.purple} />
                <Text style={[styles.nudgeChipText, selected && styles.nudgeChipTextSelected]}>{item.shortTitle}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.nudgeMessage}>
          <View style={styles.nudgeMessageIcon}><Ionicons name={nudge.icon} size={22} color={Colors.purple} /></View>
          <View style={styles.nudgeMessageCopy}><Text style={styles.nudgeMessageTitle}>{nudge.title}</Text><Text style={styles.nudgeMessageText}>{nudge.message}</Text></View>
        </View>

        <View style={styles.experimentRow}>
          <View style={styles.experimentGroup}><Text style={styles.groupLetter}>A</Text><View><Text style={styles.groupTitle}>Kontrol grubu</Text><Text style={styles.groupText}>Standart hatırlatma</Text></View></View>
          <Ionicons name="git-compare-outline" size={20} color={Colors.muted} />
          <View style={[styles.experimentGroup, styles.experimentGroupActive]}><Text style={[styles.groupLetter, styles.groupLetterActive]}>B</Text><View><Text style={styles.groupTitle}>Müdahale grubu</Text><Text style={styles.groupText}>{nudge.shortTitle}</Text></View></View>
        </View>

        <View style={styles.predictionGrid}>
          <Prediction label="Tahmini kirlilik" value={`%${predictedContamination.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`} caption={`-%${nudge.contaminationDrop.toLocaleString('tr-TR')}`} color={Colors.green} />
          <Prediction label="Katılım değişimi" value={`+%${nudge.participationGain}`} caption="4 hafta" color={Colors.blue} />
          <Prediction label="Ek CO₂e önleme" value={`${predictedCarbonKg} kg`} caption="tahmini" color={Colors.purple} />
        </View>

        {currentPilotActive ? (
          <View style={styles.pilotActive}><Ionicons name="checkmark-circle" size={20} color={Colors.greenDark} /><View style={styles.pilotActiveCopy}><Text style={styles.pilotActiveTitle}>Pilot aktif</Text><Text style={styles.pilotActiveText}>{nudge.shortTitle} müdahalesi {selectedRegionLabel.toLocaleLowerCase('tr-TR')} için izleniyor.</Text></View></View>
        ) : null}
        <ActionButton label={currentPilotActive ? 'Pilot izleniyor' : '4 haftalık pilotu başlat'} icon={currentPilotActive ? 'pulse' : 'play'} disabled={currentPilotActive} onPress={activatePilot} />
      </Card>
    </View>

    <View style={styles.section}>
      <SectionTitle title="Bölge performansı" />
      {selectedRegions.map((item) => <Card key={item.id} style={styles.regionCard}><View style={styles.regionTop}><View style={styles.regionIcon}><Ionicons name="location-outline" size={20} color={Colors.purple} /></View><View style={styles.regionCopy}><Text style={styles.regionName}>{item.name}</Text><Text style={styles.regionMeta}>{item.activeBins} aktif kutu • {(item.collectedKg / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ton</Text></View><Text style={styles.regionRate}>%{item.recyclingRate}</Text></View><ProgressBar value={item.recyclingRate / item.targetRate} color={item.recyclingRate >= item.targetRate ? Colors.green : Colors.purple} height={8} /><View style={styles.regionFoot}><Text style={styles.regionFootText}>Hedef %{item.targetRate}</Text><Text style={styles.regionFootText}>Kirlilik %{item.contaminationRate.toLocaleString('tr-TR')}</Text><Text style={styles.regionFootText}>{item.processingEnergyKwh.toLocaleString('tr-TR')} kWh</Text></View></Card>)}
    </View>

    <View style={styles.insightCard}><View style={styles.insightIcon}><Ionicons name="bulb-outline" size={23} color={Colors.purple} /></View><View style={styles.insightCopy}><Text style={styles.insightTitle}>Karar destek önerisi</Text><Text style={styles.insightText}>Organik ve plastik akışında karışım oranı yüksek. İki bölgede etiketleme iyileştirmesi ve yoğun saat öncesi toplama, tahmini 420 kWh gereksiz işlem enerjisini önleyebilir.</Text></View></View>
    <View style={styles.disclaimer}><Ionicons name="information-circle-outline" size={18} color={Colors.muted} /><Text style={styles.disclaimerText}>Panel değerleri yarışma demosu için sentetik tahminlerdir. Gerçek kullanımda kantar, sensör, rota ve tesis sayaç verileriyle doğrulanacaktır.</Text></View>
  </AppScreen>;
}

function RegionChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) { return <Pressable onPress={onPress} style={[styles.filterChip, selected && styles.filterChipSelected]}><Text style={[styles.filterText, selected && styles.filterTextSelected]}>{label}</Text></Pressable>; }
function KpiCard({ icon, value, label, color, soft }: { icon: IconName; value: string; label: string; color: string; soft: string }) { return <Card style={styles.kpiCard}><View style={[styles.kpiIcon, { backgroundColor: soft }]}><Ionicons name={icon} size={19} color={color} /></View><Text style={styles.kpiValue}>{value}</Text><Text style={styles.kpiLabel}>{label}</Text></Card>; }
function ChartSummaryItem({ label, value, color = Colors.ink }: { label: string; value: string; color?: string }) { return <View style={styles.chartSummaryItem}><Text style={styles.chartSummaryLabel}>{label}</Text><Text numberOfLines={1} style={[styles.chartSummaryValue, { color }]}>{value}</Text></View>; }
function Prediction({ label, value, caption, color }: { label: string; value: string; caption: string; color: string }) { return <View style={styles.prediction}><Text style={styles.predictionLabel}>{label}</Text><Text style={[styles.predictionValue, { color }]}>{value}</Text><Text style={styles.predictionCaption}>{caption}</Text></View>; }

const styles = StyleSheet.create({
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: Radius.full, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: Colors.greenSoft }, liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.green }, liveText: { ...Typography.label, color: Colors.greenDark },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }, filterChip: { borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: Colors.surface }, filterChipSelected: { backgroundColor: Colors.purple, borderColor: Colors.purple }, filterText: { ...Typography.label, color: Colors.inkSoft }, filterTextSelected: { color: Colors.white },
  hero: { borderRadius: Radius.xl, backgroundColor: '#332E59', padding: Spacing.xl, gap: Spacing.md }, heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, heroEyebrow: { ...Typography.label, color: '#C6C0EA', letterSpacing: 1 }, heroValue: { fontSize: 34, lineHeight: 40, fontWeight: '900', color: Colors.white }, heroIcon: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#51497E' }, rateRow: { flexDirection: 'row', justifyContent: 'space-between' }, rateLabel: { ...Typography.small, color: '#C6C0EA' }, rateValue: { ...Typography.bodyStrong, color: Colors.white }, heroFootnote: { ...Typography.small, color: '#C6C0EA' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }, kpiCard: { width: '48%', flexGrow: 1, minHeight: 132, padding: Spacing.md, gap: 6 }, kpiIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, kpiValue: { ...Typography.h2, color: Colors.ink }, kpiLabel: { ...Typography.small, color: Colors.muted },
  chartCard: { gap: Spacing.lg }, chartHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.sm }, chartHeadingCopy: { flex: 1, gap: 2 }, chartTitle: { ...Typography.h3, color: Colors.ink }, chartSubtitle: { ...Typography.small, color: Colors.muted }, trendBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: Colors.greenSoft }, trendText: { ...Typography.label, color: Colors.greenDark }, trendTextDown: { color: Colors.red },
  chartSummary: { flexDirection: 'row', alignItems: 'stretch', borderRadius: Radius.md, padding: Spacing.sm, backgroundColor: Colors.surfaceMuted }, chartSummaryItem: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 4 }, chartSummaryLabel: { fontSize: 8, lineHeight: 11, color: Colors.muted, fontWeight: '700', textAlign: 'center' }, chartSummaryValue: { fontSize: 11, lineHeight: 15, fontWeight: '900', textAlign: 'center' }, chartSummaryDivider: { width: 1, backgroundColor: Colors.borderStrong },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 }, legendDot: { width: 8, height: 8, borderRadius: 4 }, legendText: { fontSize: 9, lineHeight: 12, color: Colors.inkSoft, fontWeight: '700' },
  chart: { height: 205, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }, barColumn: { flex: 1, alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end' }, barValue: { fontSize: 9, color: Colors.inkSoft, fontWeight: '800' }, barTrack: { width: '78%', height: 145, borderRadius: 8, backgroundColor: Colors.surfaceMuted, overflow: 'hidden', justifyContent: 'flex-end' }, barStack: { width: '100%', borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end' }, barLabel: { fontSize: 10, color: Colors.muted, fontWeight: '700' },
  behaviorCard: { gap: Spacing.md, padding: Spacing.md, borderColor: '#DCD6F6', backgroundColor: '#FBFAFF' },
  behaviorHeader: { gap: Spacing.sm }, behaviorHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }, behaviorIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.purpleSoft }, behaviorCopy: { flex: 1, gap: 2 }, behaviorEyebrow: { fontSize: 9, lineHeight: 12, fontWeight: '900', color: Colors.purple, letterSpacing: 0.7 }, behaviorTitle: { ...Typography.h3, color: Colors.ink }, behaviorText: { ...Typography.small, color: Colors.inkSoft },
  nudgeSelector: { flexDirection: 'row', gap: 6 }, nudgeChip: { flex: 1, minHeight: 50, borderRadius: Radius.md, borderWidth: 1, borderColor: '#DCD6F6', alignItems: 'center', justifyContent: 'center', gap: 3, padding: 5, backgroundColor: Colors.surface }, nudgeChipSelected: { backgroundColor: Colors.purple, borderColor: Colors.purple }, nudgeChipText: { fontSize: 9, lineHeight: 12, color: Colors.purple, fontWeight: '800', textAlign: 'center' }, nudgeChipTextSelected: { color: Colors.white },
  nudgeMessage: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: Colors.purpleSoft }, nudgeMessageIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface }, nudgeMessageCopy: { flex: 1, gap: 2 }, nudgeMessageTitle: { ...Typography.bodyStrong, color: Colors.ink }, nudgeMessageText: { ...Typography.small, color: Colors.inkSoft },
  experimentRow: { flexDirection: 'row', alignItems: 'center', gap: 6 }, experimentGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing.sm, backgroundColor: Colors.surface }, experimentGroupActive: { borderColor: '#CFC8F2', backgroundColor: Colors.purpleSoft }, groupLetter: { width: 27, height: 27, borderRadius: 9, textAlign: 'center', textAlignVertical: 'center', fontWeight: '900', color: Colors.inkSoft, backgroundColor: Colors.surfaceMuted }, groupLetterActive: { color: Colors.white, backgroundColor: Colors.purple }, groupTitle: { fontSize: 9, lineHeight: 12, color: Colors.ink, fontWeight: '800' }, groupText: { fontSize: 8, lineHeight: 11, color: Colors.muted },
  predictionGrid: { flexDirection: 'row', gap: 6 }, prediction: { flex: 1, minWidth: 0, borderRadius: Radius.md, padding: Spacing.sm, backgroundColor: Colors.surfaceMuted }, predictionLabel: { fontSize: 8, lineHeight: 11, color: Colors.muted, fontWeight: '700' }, predictionValue: { fontSize: 15, lineHeight: 20, fontWeight: '900' }, predictionCaption: { fontSize: 8, lineHeight: 11, color: Colors.muted },
  pilotActive: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: Colors.greenSoft }, pilotActiveCopy: { flex: 1 }, pilotActiveTitle: { ...Typography.label, color: Colors.greenDark }, pilotActiveText: { ...Typography.small, color: Colors.inkSoft },
  section: { gap: Spacing.sm }, regionCard: { gap: Spacing.md, padding: Spacing.md }, regionTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }, regionIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: Colors.purpleSoft, alignItems: 'center', justifyContent: 'center' }, regionCopy: { flex: 1, gap: 2 }, regionName: { ...Typography.bodyStrong, color: Colors.ink }, regionMeta: { ...Typography.small, color: Colors.muted }, regionRate: { ...Typography.h2, color: Colors.purple }, regionFoot: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm }, regionFootText: { fontSize: 10, lineHeight: 14, color: Colors.muted, fontWeight: '700' },
  insightCard: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, borderRadius: Radius.lg, padding: Spacing.lg, backgroundColor: Colors.purpleSoft, borderWidth: 1, borderColor: '#DCD6F6' }, insightIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' }, insightCopy: { flex: 1, gap: 4 }, insightTitle: { ...Typography.bodyStrong, color: Colors.ink }, insightText: { ...Typography.small, color: Colors.inkSoft }, disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm }, disclaimerText: { ...Typography.small, color: Colors.muted, flex: 1 },
});
