import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { AppHeader, AppScreen, Card, ProgressBar, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { materialMetrics, materialColors } from '@/data/organization';
import { wasteCatalog } from '@/data/wasteCatalog';

export default function OrganizationMaterialsScreen() {
  const totalKg = materialMetrics.reduce((sum, item) => sum + item.collectedKg, 0);
  const totalEnergy = materialMetrics.reduce((sum, item) => sum + item.processingEnergyKwh, 0);

  return <AppScreen>
    <AppHeader title="Malzeme akışı" subtitle="İçerik, saflık, geri kazanım ve enerji ihtiyacı" />

    <View style={styles.summary}>
      <View style={styles.summaryIcon}><Ionicons name="pie-chart" size={26} color={Colors.white} /></View>
      <View style={styles.summaryCopy}><Text style={styles.summaryLabel}>TOPLAM AYLIK AKIŞ</Text><Text style={styles.summaryValue}>{(totalKg / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ton</Text><Text style={styles.summaryText}>{totalEnergy.toLocaleString('tr-TR')} kWh tahmini ayrıştırma ve işleme enerjisi</Text></View>
    </View>

    <Card style={styles.compositionCard}>
      <View><Text style={styles.cardTitle}>Malzeme dağılımı</Text><Text style={styles.cardSubtitle}>Toplanan ağırlık içindeki pay</Text></View>
      <View style={styles.stackBar}>{materialMetrics.map((item) => <View key={item.key} style={{ width: `${item.share}%`, backgroundColor: materialColors[item.key] }} />)}</View>
      <View style={styles.legendGrid}>{materialMetrics.map((item) => <View key={item.key} style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: materialColors[item.key] }]} /><Text style={styles.legendText}>{wasteCatalog[item.key].shortName}</Text><Text style={styles.legendValue}>%{item.share.toLocaleString('tr-TR')}</Text></View>)}</View>
    </Card>

    <View style={styles.section}>
      <SectionTitle title="Malzeme detayları" />
      {materialMetrics.map((item) => {
        const profile = wasteCatalog[item.key];
        const color = materialColors[item.key];
        return <Card key={item.key} style={styles.materialCard}>
          <View style={styles.materialHeader}><View style={[styles.materialIcon, { backgroundColor: profile.softColor }]}><Ionicons name={profile.icon as IconName} size={23} color={color} /></View><View style={styles.materialCopy}><Text style={styles.materialTitle}>{profile.shortName}</Text><Text style={styles.materialWeight}>{item.collectedKg.toLocaleString('tr-TR')} kg • toplamın %{item.share.toLocaleString('tr-TR')}</Text></View><View style={styles.trendBadge}><Ionicons name="trending-up" size={14} color={Colors.greenDark} /><Text style={styles.trendText}>%{item.trend.toLocaleString('tr-TR')}</Text></View></View>
          <View style={styles.metricRows}><MaterialMetric label="Geri kazanım verimi" value={`%${item.recoveryRate}`} progress={item.recoveryRate / 100} color={color} /><MaterialMetric label="Karışım / kirlilik" value={`%${item.contaminationRate.toLocaleString('tr-TR')}`} progress={item.contaminationRate / 20} color={item.contaminationRate > 10 ? Colors.red : Colors.amber} /></View>
          <View style={styles.energyRow}><View style={styles.energyIcon}><Ionicons name="flash-outline" size={18} color={Colors.amber} /></View><View style={styles.energyCopy}><Text style={styles.energyLabel}>Tahmini işlem enerjisi</Text><Text style={styles.energyHint}>Ayrıştırma + hazırlama varsayımı</Text></View><Text style={styles.energyValue}>{item.processingEnergyKwh.toLocaleString('tr-TR')} kWh</Text></View>
        </Card>;
      })}
    </View>

    <Card style={styles.qualityCard}><View style={styles.qualityHeader}><View><Text style={styles.cardTitle}>Kalite aksiyonları</Text><Text style={styles.cardSubtitle}>Verimi artıracak öncelikli iyileştirmeler</Text></View><Ionicons name="sparkles-outline" size={24} color={Colors.purple} /></View><QualityRow number="01" title="Organik akış etiketlerini yenile" detail="Kirlilik oranında tahmini 3,2 puan düşüş" /><QualityRow number="02" title="Plastik ön sıkıştırma pilotu" detail="Nakliye hacminde tahmini %18 iyileşme" /><QualityRow number="03" title="Cam kumbaralarında renk ayrımı" detail="Geri kazanım değerinde tahmini %7 artış" /></Card>

    <View style={styles.disclaimer}><Ionicons name="calculator-outline" size={18} color={Colors.muted} /><Text style={styles.disclaimerText}>Enerji değerleri malzeme ağırlığına uygulanan demo tesis katsayılarıdır; gerçek tesis ekipmanı, nem ve kirlenme oranıyla yeniden hesaplanmalıdır.</Text></View>
  </AppScreen>;
}

function MaterialMetric({ label, value, progress, color }: { label: string; value: string; progress: number; color: string }) { return <View style={styles.metricBlock}><View style={styles.metricHeading}><Text style={styles.metricLabel}>{label}</Text><Text style={[styles.metricValue, { color }]}>{value}</Text></View><ProgressBar value={progress} color={color} height={7} /></View>; }
function QualityRow({ number, title, detail }: { number: string; title: string; detail: string }) { return <View style={styles.qualityRow}><View style={styles.qualityNumber}><Text style={styles.qualityNumberText}>{number}</Text></View><View style={styles.qualityCopy}><Text style={styles.qualityTitle}>{title}</Text><Text style={styles.qualityDetail}>{detail}</Text></View></View>; }

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, borderRadius: Radius.xl, backgroundColor: '#332E59', padding: Spacing.xl }, summaryIcon: { width: 58, height: 58, borderRadius: 19, backgroundColor: '#51497E', alignItems: 'center', justifyContent: 'center' }, summaryCopy: { flex: 1, gap: 3 }, summaryLabel: { ...Typography.label, color: '#C6C0EA', letterSpacing: 1 }, summaryValue: { ...Typography.h1, color: Colors.white }, summaryText: { ...Typography.small, color: '#C6C0EA' },
  compositionCard: { gap: Spacing.lg }, cardTitle: { ...Typography.h3, color: Colors.ink }, cardSubtitle: { ...Typography.small, color: Colors.muted }, stackBar: { height: 18, borderRadius: Radius.full, overflow: 'hidden', flexDirection: 'row' }, legendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }, legendItem: { width: '31%', minWidth: 88, flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 5 }, legendDot: { width: 8, height: 8, borderRadius: 4 }, legendText: { fontSize: 10, color: Colors.muted, flex: 1 }, legendValue: { fontSize: 10, fontWeight: '800', color: Colors.ink },
  section: { gap: Spacing.md }, materialCard: { gap: Spacing.lg }, materialHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md }, materialIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, materialCopy: { flex: 1, gap: 2 }, materialTitle: { ...Typography.bodyStrong, color: Colors.ink }, materialWeight: { ...Typography.small, color: Colors.muted }, trendBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.greenSoft, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 5 }, trendText: { ...Typography.label, color: Colors.greenDark }, metricRows: { gap: Spacing.md }, metricBlock: { gap: 6 }, metricHeading: { flexDirection: 'row', justifyContent: 'space-between' }, metricLabel: { ...Typography.small, color: Colors.muted }, metricValue: { ...Typography.label }, energyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.amberSoft, padding: Spacing.md }, energyIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' }, energyCopy: { flex: 1 }, energyLabel: { ...Typography.label, color: Colors.ink }, energyHint: { fontSize: 10, color: Colors.muted }, energyValue: { ...Typography.bodyStrong, color: Colors.amber },
  qualityCard: { gap: Spacing.md }, qualityHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, qualityRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border }, qualityNumber: { width: 38, height: 38, borderRadius: 13, backgroundColor: Colors.purpleSoft, alignItems: 'center', justifyContent: 'center' }, qualityNumberText: { ...Typography.label, color: Colors.purple }, qualityCopy: { flex: 1, gap: 2 }, qualityTitle: { ...Typography.bodyStrong, color: Colors.ink }, qualityDetail: { ...Typography.small, color: Colors.muted }, disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm }, disclaimerText: { ...Typography.small, color: Colors.muted, flex: 1 },
});
