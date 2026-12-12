import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Share, StyleSheet, Text, View } from 'react-native';

import { ActionButton, AppScreen, Card, IconButton, Pill, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAdminWorkflow, type DailyOperationsReport } from '@/context/AdminWorkflowContext';
import { useApp } from '@/context/AppContext';

export default function DailyReportScreen() {
  const { bins } = useApp();
  const {
    verifications,
    maintenanceTickets,
    reports,
    modelFeedbackCount,
    createReport,
  } = useAdminWorkflow();
  const latestReport = reports[0];

  const buildSnapshot = () => ({
    activeBins: bins.length,
    averageFill: bins.length ? Math.round(bins.reduce((sum, bin) => sum + bin.fillPercent, 0) / bins.length) : 0,
    criticalBins: bins.filter((bin) => bin.fillPercent >= 75).length,
    reviewedPhotos: verifications.filter((item) => item.status !== 'pending').length,
    activeMaintenance: maintenanceTickets.filter((item) => item.status !== 'resolved').length,
    resolvedMaintenance: maintenanceTickets.filter((item) => item.status === 'resolved').length,
    modelFeedbackExamples: modelFeedbackCount,
  });

  const shareReport = async (report: DailyOperationsReport) => {
    const generated = new Date(report.generatedAt).toLocaleString('tr-TR');
    await Share.share({
      title: 'Devridaim gün sonu operasyon raporu',
      message: [
        'DEVRİDAİM - GÜN SONU OPERASYON RAPORU',
        `Oluşturulma: ${generated}`,
        `Aktif kutu: ${report.activeBins}`,
        `Ortalama doluluk: %${report.averageFill}`,
        `Kritik kutu: ${report.criticalBins}`,
        `İncelenen fotoğraf: ${report.reviewedPhotos}`,
        `Model geri bildirim örneği: ${report.modelFeedbackExamples}`,
        `Açık bakım: ${report.activeMaintenance}`,
        `Çözülen bakım: ${report.resolvedMaintenance}`,
        'Not: MVP içindeki operasyon ve simülasyon verilerinden üretilmiştir.',
      ].join('\n'),
    });
  };

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.navRow}>
        <IconButton icon="arrow-back" label="Operasyona dön" onPress={() => router.back()} />
        <Pill label="18.00 otomasyonu" icon="time-outline" color={Colors.blue} backgroundColor={Colors.blueSoft} />
      </View>

      <View style={styles.hero}>
        <View style={styles.heroIcon}><Ionicons name="document-text-outline" size={29} color={Colors.blue} /></View>
        <Text style={styles.heroEyebrow}>DENETLENEBİLİR ETKİ KAYDI</Text>
        <Text style={styles.heroTitle}>Gün sonu operasyon raporu</Text>
        <Text style={styles.heroText}>Doluluk, insan doğrulaması ve bakım kararlarını tek bir paylaşılabilir özette birleştirir. Böylece kurumun saha kararı yalnızca grafik değil, izlenebilir bir kayıt olur.</Text>
        <ActionButton label="Şimdi rapor oluştur" icon="sparkles" onPress={() => createReport(buildSnapshot())} />
      </View>

      {latestReport ? (
        <View style={styles.section}>
          <SectionTitle title="Son oluşturulan rapor" />
          <ReportCard report={latestReport} onShare={() => shareReport(latestReport)} />
        </View>
      ) : (
        <Card style={styles.emptyCard}>
          <Ionicons name="document-outline" size={46} color={Colors.muted} />
          <Text style={styles.emptyTitle}>Henüz rapor oluşturulmadı</Text>
          <Text style={styles.emptyText}>Saat 18.00 otomasyonu simüle edilmiştir; sunum sırasında yukarıdaki butonla anlık rapor üretebilirsin.</Text>
        </Card>
      )}

      {reports.length > 1 ? (
        <View style={styles.section}>
          <SectionTitle title="Rapor arşivi" />
          {reports.slice(1).map((report) => (
            <Card key={report.id} style={styles.archiveRow}>
              <View style={styles.archiveIcon}><Ionicons name="document-attach-outline" size={20} color={Colors.blue} /></View>
              <View style={styles.archiveCopy}><Text style={styles.archiveTitle}>{new Date(report.generatedAt).toLocaleDateString('tr-TR')} operasyon özeti</Text><Text style={styles.archiveMeta}>{new Date(report.generatedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} • {report.criticalBins} kritik nokta</Text></View>
              <IconButton icon="share-outline" label="Raporu paylaş" onPress={() => shareReport(report)} backgroundColor={Colors.blueSoft} color={Colors.blue} />
            </Card>
          ))}
        </View>
      ) : null}

      <Card style={styles.noteCard}>
        <Ionicons name="lock-closed-outline" size={22} color={Colors.greenDark} />
        <Text style={styles.noteText}>Üretim sürümünde rapor özetine veri kaynağı sürümü ve sunucu imzası eklenerek belediye ve paydaşlar için değiştirilemez etki makbuzu üretilebilir.</Text>
      </Card>
    </AppScreen>
  );
}

function ReportCard({ report, onShare }: { report: DailyOperationsReport; onShare: () => void }) {
  return (
    <Card style={styles.reportCard}>
      <View style={styles.reportHeader}>
        <View><Text style={styles.reportDate}>{new Date(report.generatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text><Text style={styles.reportTime}>{new Date(report.generatedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} itibarıyla</Text></View>
        <Pill label="Oluşturuldu" icon="checkmark-circle" color={Colors.green} backgroundColor={Colors.greenSoft} />
      </View>
      <View style={styles.metricGrid}>
        <ReportMetric icon="location-outline" label="Aktif kutu" value={`${report.activeBins}`} color={Colors.blue} />
        <ReportMetric icon="speedometer-outline" label="Ort. doluluk" value={`%${report.averageFill}`} color={Colors.green} />
        <ReportMetric icon="alert-circle-outline" label="Kritik kutu" value={`${report.criticalBins}`} color={Colors.red} />
        <ReportMetric icon="camera-outline" label="Fotoğraf onayı" value={`${report.reviewedPhotos}`} color={Colors.purple} />
        <ReportMetric icon="git-merge-outline" label="Model örneği" value={`${report.modelFeedbackExamples}`} color={Colors.amber} />
        <ReportMetric icon="build-outline" label="Açık bakım" value={`${report.activeMaintenance}`} color={Colors.inkSoft} />
      </View>
      <View style={styles.reportInsight}><Ionicons name="bulb-outline" size={20} color={Colors.amber} /><Text style={styles.reportInsightText}>{report.criticalBins ? `${report.criticalBins} kritik kutu için saha planının önceliklendirilmesi önerilir.` : 'Kritik doluluk eşiğini aşan kutu bulunmuyor.'}</Text></View>
      <ActionButton label="Raporu paylaş" icon="share-outline" variant="secondary" onPress={onShare} />
    </Card>
  );
}

function ReportMetric({ icon, label, value, color }: { icon: IconName; label: string; value: string; color: string }) {
  return <View style={styles.metric}><Ionicons name={icon} size={18} color={color} /><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hero: { borderRadius: Radius.xl, padding: Spacing.xl, gap: Spacing.md, backgroundColor: '#E9F2FC', borderWidth: 1, borderColor: '#D4E5F6' },
  heroIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  heroEyebrow: { ...Typography.label, color: Colors.blue, letterSpacing: 0.9 },
  heroTitle: { ...Typography.h1, color: Colors.ink },
  heroText: { ...Typography.small, color: Colors.inkSoft },
  section: { gap: Spacing.md },
  reportCard: { gap: Spacing.md, padding: Spacing.md },
  reportHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  reportDate: { ...Typography.bodyStrong, color: Colors.ink },
  reportTime: { ...Typography.small, color: Colors.muted },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  metric: { width: '30%', flexGrow: 1, minHeight: 94, borderRadius: Radius.md, padding: Spacing.sm, gap: 3, backgroundColor: Colors.surfaceMuted },
  metricValue: { ...Typography.h2, color: Colors.ink },
  metricLabel: { fontSize: 10, lineHeight: 13, color: Colors.muted, fontWeight: '700' },
  reportInsight: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: Colors.amberSoft },
  reportInsightText: { ...Typography.small, color: Colors.inkSoft, flex: 1 },
  emptyCard: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl },
  emptyTitle: { ...Typography.h3, color: Colors.ink },
  emptyText: { ...Typography.small, color: Colors.muted, textAlign: 'center' },
  archiveRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md },
  archiveIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.blueSoft },
  archiveCopy: { flex: 1, minWidth: 0 },
  archiveTitle: { ...Typography.bodyStrong, color: Colors.ink },
  archiveMeta: { ...Typography.small, color: Colors.muted },
  noteCard: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, backgroundColor: Colors.greenSoft },
  noteText: { ...Typography.small, color: Colors.inkSoft, flex: 1 },
});
