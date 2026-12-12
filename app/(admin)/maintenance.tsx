import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, AppScreen, Card, IconButton, Pill, ProgressBar, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAdminWorkflow, type MaintenanceStatus, type MaintenanceTicket } from '@/context/AdminWorkflowContext';

const statusMeta: Record<MaintenanceStatus, { label: string; color: string; soft: string; icon: IconName }> = {
  open: { label: 'Kontrol bekliyor', color: Colors.red, soft: Colors.redSoft, icon: 'alert-circle' },
  scheduled: { label: 'Saha ekibi planlandı', color: Colors.amber, soft: Colors.amberSoft, icon: 'calendar' },
  resolved: { label: 'Çözüldü', color: Colors.green, soft: Colors.greenSoft, icon: 'checkmark-circle' },
};

export default function MaintenanceScreen() {
  const { maintenanceTickets, openMaintenanceCount, scheduleMaintenance, resolveMaintenance } = useAdminWorkflow();
  const highestRisk = Math.max(0, ...maintenanceTickets.filter((item) => item.status !== 'resolved').map((item) => item.riskScore));

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.navRow}>
        <IconButton icon="arrow-back" label="Operasyona dön" onPress={() => router.back()} />
        <Pill label={`${openMaintenanceCount} açık kayıt`} icon="build-outline" color={Colors.amber} backgroundColor={Colors.amberSoft} />
      </View>

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}><Ionicons name="pulse" size={28} color={Colors.white} /></View>
          <Pill label="Simüle telemetri" icon="flask-outline" color={Colors.navy} backgroundColor={Colors.lime} />
        </View>
        <Text style={styles.heroEyebrow}>KESTİRİMCİ BAKIM</Text>
        <Text style={styles.heroTitle}>Arıza oluşmadan saha kontrolü planla</Text>
        <Text style={styles.heroText}>Sensör akışındaki kesinti, pil ve ölçüm sapmaları tek risk puanında birleştirilir. Donanım bağlandığında aynı ekran gerçek telemetriyi kullanacak.</Text>
        <View style={styles.riskRow}>
          <View><Text style={styles.riskLabel}>En yüksek aktif risk</Text><Text style={styles.riskValue}>%{highestRisk}</Text></View>
          <View style={styles.riskGauge}><ProgressBar value={highestRisk / 100} color={highestRisk >= 75 ? Colors.red : Colors.amber} trackColor="rgba(255,255,255,0.16)" height={10} /></View>
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle title="Bakım kayıtları" />
        {maintenanceTickets.length ? maintenanceTickets.map((ticket) => (
          <MaintenanceCard
            key={ticket.id}
            ticket={ticket}
            onSchedule={() => scheduleMaintenance(ticket.id)}
            onResolve={() => resolveMaintenance(ticket.id)}
          />
        )) : (
          <Card style={styles.emptyCard}>
            <Ionicons name="hardware-chip-outline" size={46} color={Colors.muted} />
            <Text style={styles.emptyTitle}>Bakım kaydı bulunmuyor</Text>
            <Text style={styles.emptyText}>Sensör veya saha personeli bir anomali bildirdiğinde burada görünecek.</Text>
          </Card>
        )}
      </View>

      <Card style={styles.noteCard}>
        <Ionicons name="information-circle-outline" size={22} color={Colors.blue} />
        <Text style={styles.noteText}>Bu prototipte risk sinyalleri senaryo verisidir. Üretim sürümünde cihaz kimliği, son kalibrasyon ve gerçek zaman serisiyle açıklanabilir risk skoru hesaplanır.</Text>
      </Card>
    </AppScreen>
  );
}

function MaintenanceCard({ ticket, onSchedule, onResolve }: { ticket: MaintenanceTicket; onSchedule: () => void; onResolve: () => void }) {
  const meta = statusMeta[ticket.status];
  const riskColor = ticket.riskScore >= 75 ? Colors.red : Colors.amber;
  return (
    <Card style={styles.ticketCard}>
      <View style={styles.ticketHeader}>
        <View style={[styles.ticketIcon, { backgroundColor: meta.soft }]}><Ionicons name={meta.icon} size={22} color={meta.color} /></View>
        <View style={styles.ticketCopy}>
          <Text style={styles.ticketTitle}>{ticket.binName}</Text>
          <Text style={styles.ticketIssue}>{ticket.issue}</Text>
        </View>
        <Pill label={meta.label} color={meta.color} backgroundColor={meta.soft} />
      </View>
      <View style={styles.riskCard}>
        <View style={styles.riskCardTop}><Text style={styles.riskCardLabel}>Anomali risk puanı</Text><Text style={[styles.riskCardValue, { color: riskColor }]}>%{ticket.riskScore}</Text></View>
        <ProgressBar value={ticket.riskScore / 100} color={riskColor} height={8} />
      </View>
      <View style={styles.signals}>
        {ticket.signals.map((signal) => <View key={signal} style={styles.signalRow}><Ionicons name="radio-button-on" size={12} color={riskColor} /><Text style={styles.signalText}>{signal}</Text></View>)}
      </View>
      <View style={styles.ticketFoot}>
        <Text style={styles.reportedAt}>{ticket.reportedAt}</Text>
        {ticket.assignedCrew ? <Text style={styles.assignedCrew}>{ticket.assignedCrew} • yönlendirildi</Text> : null}
      </View>
      {ticket.status === 'open' ? <ActionButton label="Saha kontrolü planla" icon="calendar-outline" onPress={onSchedule} /> : null}
      {ticket.status === 'scheduled' ? <ActionButton label="Kontrolü tamamla" icon="checkmark-done" onPress={onResolve} /> : null}
      {ticket.status === 'resolved' ? <View style={styles.resolvedNotice}><Ionicons name="checkmark-circle" size={19} color={Colors.greenDark} /><Text style={styles.resolvedText}>Kayıt kapatıldı ve denetim günlüğüne işlendi.</Text></View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hero: { borderRadius: Radius.xl, padding: Spacing.xl, gap: Spacing.md, backgroundColor: '#153D52' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroIcon: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#28617A' },
  heroEyebrow: { ...Typography.label, color: '#A9C8D6', letterSpacing: 0.9 },
  heroTitle: { ...Typography.h1, color: Colors.white },
  heroText: { ...Typography.small, color: '#C7DCE5' },
  riskRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: 'rgba(255,255,255,0.08)' },
  riskLabel: { ...Typography.small, color: '#A9C8D6' },
  riskValue: { fontSize: 27, lineHeight: 32, fontWeight: '900', color: Colors.white },
  riskGauge: { flex: 1 },
  section: { gap: Spacing.md },
  ticketCard: { gap: Spacing.md, padding: Spacing.md },
  ticketHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  ticketIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  ticketCopy: { flex: 1, minWidth: 0 },
  ticketTitle: { ...Typography.bodyStrong, color: Colors.ink },
  ticketIssue: { ...Typography.small, color: Colors.muted },
  riskCard: { gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: Colors.surfaceMuted },
  riskCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  riskCardLabel: { ...Typography.label, color: Colors.inkSoft },
  riskCardValue: { ...Typography.bodyStrong },
  signals: { gap: 6 },
  signalRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  signalText: { ...Typography.small, color: Colors.inkSoft, flex: 1 },
  ticketFoot: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  reportedAt: { ...Typography.small, color: Colors.muted },
  assignedCrew: { ...Typography.small, color: Colors.blue, fontWeight: '700' },
  resolvedNotice: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: Colors.greenSoft },
  resolvedText: { ...Typography.small, color: Colors.greenDark, fontWeight: '700', flex: 1 },
  emptyCard: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl },
  emptyTitle: { ...Typography.h3, color: Colors.ink },
  emptyText: { ...Typography.small, color: Colors.muted, textAlign: 'center' },
  noteCard: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, backgroundColor: Colors.blueSoft },
  noteText: { ...Typography.small, color: Colors.inkSoft, flex: 1 },
});
