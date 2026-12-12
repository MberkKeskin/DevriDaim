import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppHeader, AppScreen, Card, ProgressBar, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

export default function AdminDashboardScreen() {
  const { authUser, bins } = useApp();
  const fullCount = bins.filter((bin) => bin.status === 'full').length;
  const nearFullCount = bins.filter((bin) => bin.status === 'near-full').length;
  const averageFill = bins.length
    ? Math.round(bins.reduce((total, bin) => total + bin.fillPercent, 0) / bins.length)
    : 0;
  const priorityBins = [...bins].sort((a, b) => b.fillPercent - a.fillPercent).slice(0, 4);

  return (
    <AppScreen>
      <AppHeader
        title="Admin kontrol merkezi"
        subtitle={`${authUser?.region ?? 'Pilot bölge'} • canlı demo operasyonu`}
        right={<View style={styles.roleBadge}><Ionicons name="shield-checkmark" size={17} color={Colors.blue} /><Text style={styles.roleText}>ADMIN</Text></View>}
      />

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}><Ionicons name="pulse" size={26} color={Colors.white} /></View>
          <View style={styles.liveBadge}><View style={styles.liveDot} /><Text style={styles.liveText}>Sistem aktif</Text></View>
        </View>
        <Text style={styles.heroTitle}>Saha görünümü kontrol altında</Text>
        <Text style={styles.heroSubtitle}>
          {fullCount + nearFullCount} nokta toplama veya kontrol için öncelikli. Doluluk ortalaması %{averageFill}.
        </Text>
        <Pressable onPress={() => router.push('/(admin)/bins')} style={styles.heroButton}>
          <Text style={styles.heroButtonText}>Haritada yönet</Text>
          <Ionicons name="arrow-forward" size={18} color={Colors.navy} />
        </Pressable>
      </View>

      <View style={styles.metricsGrid}>
        <MetricCard icon="location" value={`${bins.length}`} label="Aktif nokta" color={Colors.blue} soft={Colors.blueSoft} />
        <MetricCard icon="alert-circle" value={`${fullCount}`} label="Dolu kutu" color={Colors.red} soft={Colors.redSoft} />
        <MetricCard icon="time" value={`${nearFullCount}`} label="Yaklaşan" color={Colors.amber} soft={Colors.amberSoft} />
        <MetricCard icon="speedometer" value={`%${averageFill}`} label="Ort. doluluk" color={Colors.green} soft={Colors.greenSoft} />
      </View>

      <View style={styles.section}>
        <SectionTitle title="Öncelikli noktalar" action="Tümünü yönet" onAction={() => router.push('/(admin)/bins')} />
        {priorityBins.map((bin, index) => {
          const color = bin.status === 'full' ? Colors.red : bin.status === 'near-full' ? Colors.amber : Colors.green;
          return (
            <Card key={bin.id} style={styles.priorityCard}>
              <View style={[styles.rank, { backgroundColor: `${color}18` }]}><Text style={[styles.rankText, { color }]}>{index + 1}</Text></View>
              <View style={styles.priorityCopy}>
                <View style={styles.priorityTitleRow}>
                  <Text numberOfLines={1} style={styles.priorityTitle}>{bin.name}</Text>
                  <Text style={[styles.priorityPercent, { color }]}>%{bin.fillPercent}</Text>
                </View>
                <Text numberOfLines={1} style={styles.priorityAddress}>{bin.address}</Text>
                <ProgressBar value={bin.fillPercent / 100} color={color} height={7} />
              </View>
            </Card>
          );
        })}
      </View>

      <View style={styles.section}>
        <SectionTitle title="Hızlı işlemler" />
        <View style={styles.quickGrid}>
          <QuickAction icon="add-circle-outline" title="Yeni kutu ekle" caption="Haritadan konum seç" onPress={() => router.push('/(admin)/bins')} />
          <QuickAction icon="build-outline" title="Toplama planı" caption="Ekip ve rota yönet" onPress={() => router.push('/(admin)/operations')} />
          <QuickAction icon="notifications-outline" title="Uyarılar" caption={`${fullCount + nearFullCount} açık bildirim`} onPress={() => router.push('/(admin)/operations')} />
          <QuickAction icon="document-text-outline" title="Saha özeti" caption="Günlük kayıtları incele" onPress={() => router.push('/(admin)/operations')} />
        </View>
      </View>
    </AppScreen>
  );
}

function MetricCard({ icon, value, label, color, soft }: { icon: IconName; value: string; label: string; color: string; soft: string }) {
  return <Card style={styles.metricCard}><View style={[styles.metricIcon, { backgroundColor: soft }]}><Ionicons name={icon} size={19} color={color} /></View><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></Card>;
}

function QuickAction({ icon, title, caption, onPress }: { icon: IconName; title: string; caption: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}><View style={styles.quickIcon}><Ionicons name={icon} size={21} color={Colors.blue} /></View><Text style={styles.quickTitle}>{title}</Text><Text style={styles.quickCaption}>{caption}</Text></Pressable>;
}

const styles = StyleSheet.create({
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.blueSoft },
  roleText: { fontSize: 10, fontWeight: '900', color: Colors.blue, letterSpacing: 0.8 },
  hero: { borderRadius: Radius.xl, backgroundColor: '#153D52', padding: Spacing.xl, gap: Spacing.md, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#28617A' },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: Radius.full, paddingHorizontal: 9, paddingVertical: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.lime },
  liveText: { ...Typography.label, color: Colors.white },
  heroTitle: { ...Typography.h1, color: Colors.white },
  heroSubtitle: { ...Typography.body, color: '#C7DCE5' },
  heroButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.lime, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, minHeight: 46 },
  heroButtonText: { ...Typography.bodyStrong, color: Colors.navy },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  metricCard: { width: '48%', flexGrow: 1, minHeight: 126, padding: Spacing.md, gap: 6 },
  metricIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  metricValue: { ...Typography.h2, color: Colors.ink },
  metricLabel: { ...Typography.small, color: Colors.muted },
  section: { gap: Spacing.md },
  priorityCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  rank: { width: 36, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rankText: { ...Typography.h3 },
  priorityCopy: { flex: 1, minWidth: 0, gap: 6 },
  priorityTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  priorityTitle: { ...Typography.bodyStrong, color: Colors.ink, flex: 1 },
  priorityPercent: { ...Typography.bodyStrong },
  priorityAddress: { ...Typography.small, color: Colors.muted },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  quickCard: { width: '48%', flexGrow: 1, minHeight: 136, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, gap: 7 },
  quickIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: Colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  quickTitle: { ...Typography.bodyStrong, color: Colors.ink },
  quickCaption: { ...Typography.small, color: Colors.muted },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
});
