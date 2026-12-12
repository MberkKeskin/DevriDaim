import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CrewRouteMap, type RouteCoordinate } from '@/components/CrewRouteMap';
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
import { useAdminWorkflow } from '@/context/AdminWorkflowContext';
import { useApp } from '@/context/AppContext';
import type { CollectionBin } from '@/types';

type CrewStatus = 'ready' | 'mission' | 'unavailable';

type FieldCrew = {
  id: string;
  name: string;
  plate: string;
  vehicleType: string;
  vehicleIcon: IconName;
  route: string;
  stops: number;
  status: CrewStatus;
  location: RouteCoordinate;
  locationLabel: string;
  assignedBinId?: string;
};

const initialCrews: FieldCrew[] = [
  {
    id: 'crew-a',
    name: 'Ekip A',
    plate: '06 ATK 101',
    vehicleType: 'Sıkıştırmalı toplama kamyonu',
    vehicleIcon: 'bus-outline',
    route: 'Çankaya doğu hattı',
    stops: 4,
    status: 'mission',
    location: { latitude: 39.9014, longitude: 32.8427 },
    locationLabel: 'Çankaya saha koridoru',
    assignedBinId: 'bin-cankaya-1',
  },
  {
    id: 'crew-b',
    name: 'Ekip B',
    plate: '06 ATK 204',
    vehicleType: 'Elektrikli hafif toplama aracı',
    vehicleIcon: 'car-sport-outline',
    route: 'ODTÜ • Bilkent hattı',
    stops: 3,
    status: 'ready',
    location: { latitude: 39.8952, longitude: 32.7837 },
    locationLabel: 'ODTÜ ana giriş çevresi',
  },
  {
    id: 'crew-c',
    name: 'Ekip C',
    plate: '06 ATK 318',
    vehicleType: 'Cam ve ambalaj toplama aracı',
    vehicleIcon: 'car-outline',
    route: 'Merkez transfer',
    stops: 5,
    status: 'unavailable',
    location: { latitude: 39.9276, longitude: 32.8214 },
    locationLabel: 'Beşevler bakım noktası',
  },
];

const crewPalette: Record<CrewStatus, { label: string; color: string; soft: string }> = {
  ready: { label: 'Hazır', color: Colors.green, soft: Colors.greenSoft },
  mission: { label: 'Görevde', color: Colors.amber, soft: Colors.amberSoft },
  unavailable: { label: 'Müsait değil', color: Colors.red, soft: Colors.redSoft },
};

const distanceKm = (from: RouteCoordinate, to: RouteCoordinate) => {
  const earthRadiusKm = 6371;
  const latitudeDelta = ((to.latitude - from.latitude) * Math.PI) / 180;
  const longitudeDelta = ((to.longitude - from.longitude) * Math.PI) / 180;
  const fromLatitude = (from.latitude * Math.PI) / 180;
  const toLatitude = (to.latitude * Math.PI) / 180;
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

const nearestBinFor = (crew: FieldCrew, bins: CollectionBin[]) =>
  bins.reduce<CollectionBin | undefined>((nearest, bin) => {
    if (!nearest) return bin;
    return distanceKm(crew.location, bin) < distanceKm(crew.location, nearest) ? bin : nearest;
  }, undefined);

export default function AdminOperationsScreen() {
  const { bins } = useApp();
  const {
    pendingVerificationCount,
    maintenanceTickets,
    openMaintenanceCount,
    reports,
  } = useAdminWorkflow();
  const [crews, setCrews] = useState<FieldCrew[]>(initialCrews);
  const [expandedCrewId, setExpandedCrewId] = useState<string | null>(null);
  const [lastDirectedCrewId, setLastDirectedCrewId] = useState<string | null>(null);
  const urgent = useMemo(
    () => [...bins].filter((bin) => bin.fillPercent >= 70).sort((a, b) => b.fillPercent - a.fillPercent),
    [bins],
  );
  const routeLoad = Math.min(1, urgent.length / 6);
  const activeRouteKm = crews.reduce((total, crew) => {
    if (crew.status !== 'mission') return total;
    const target = bins.find((bin) => bin.id === crew.assignedBinId) ?? nearestBinFor(crew, bins);
    return target ? total + distanceKm(crew.location, target) : total;
  }, 0);
  const remainingHours = Math.max(0.4, activeRouteKm / 18);

  const directCrew = (crewId: string, target: CollectionBin) => {
    setCrews((current) => current.map((crew) => (
      crew.id === crewId
        ? {
            ...crew,
            status: 'mission',
            assignedBinId: target.id,
            route: `${target.name} yönlendirmesi`,
            stops: Math.max(1, crew.stops),
          }
        : crew
    )));
    setLastDirectedCrewId(crewId);
  };

  return (
    <AppScreen>
      <AppHeader title="Saha operasyonu" subtitle="Toplama ekipleri, canlı rota ataması ve günlük plan" />

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.summaryEyebrow}>BUGÜNKÜ TOPLAMA PLANI</Text>
            <Text style={styles.summaryValue}>{urgent.length} öncelikli durak</Text>
          </View>
          <View style={styles.routeIcon}><Ionicons name="git-branch-outline" size={25} color={Colors.white} /></View>
        </View>
        <ProgressBar value={routeLoad} color={Colors.lime} trackColor="rgba(255,255,255,0.16)" height={9} />
        <View style={styles.summaryStats}>
          <SummaryMini value={`${crews.filter((crew) => crew.status === 'mission').length}`} label="görevdeki ekip" />
          <SummaryMini value={`${activeRouteKm.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km`} label="aktif rota" />
          <SummaryMini value={`${remainingHours.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sa`} label="tahmini süre" />
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle title="Ekip durumu" />
        <Text style={styles.sectionHint}>Araç kartındaki oka dokunarak ekibin konumunu, aracını ve en yakın noktaya tahmini rotasını aç.</Text>
        {crews.map((crew) => {
          const palette = crewPalette[crew.status];
          const expanded = crew.id === expandedCrewId;
          const assignedBin = bins.find((bin) => bin.id === crew.assignedBinId);
          const nearestBin = nearestBinFor(crew, bins);
          const target = assignedBin ?? nearestBin;
          const routeDistance = target ? distanceKm(crew.location, target) : 0;
          const estimatedMinutes = Math.max(4, Math.round((routeDistance / 25) * 60 + 4));

          return (
            <Card key={crew.id} style={[styles.crewCard, expanded && styles.crewCardExpanded]}>
              <View style={styles.crewMainRow}>
                <View style={[styles.crewIcon, { backgroundColor: palette.soft }]}>
                  <Ionicons name={crew.vehicleIcon} size={23} color={palette.color} />
                </View>
                <View style={styles.crewCopy}>
                  <View style={styles.crewTitleRow}>
                    <Text style={styles.crewTitle}>{crew.name}</Text>
                    <Pill label={palette.label} color={palette.color} backgroundColor={palette.soft} />
                  </View>
                  <Text style={styles.crewMeta}>{crew.plate} • {crew.route}</Text>
                  <Text style={styles.crewStops}>{crew.stops} planlı durak</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${crew.name} rota ayrıntılarını ${expanded ? 'kapat' : 'aç'}`}
                  onPress={() => setExpandedCrewId((current) => current === crew.id ? null : crew.id)}
                  style={[styles.advanceButton, expanded && styles.advanceButtonOpen]}
                >
                  <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={19} color={Colors.blue} />
                </Pressable>
              </View>

              {expanded ? (
                <View style={styles.crewDetails}>
                  <View style={styles.detailGrid}>
                    <DetailItem icon="location-outline" label="Ekip konumu" value={crew.locationLabel} />
                    <DetailItem icon={crew.vehicleIcon} label="Araç" value={crew.vehicleType} />
                    <DetailItem icon="card-outline" label="Plaka" value={crew.plate} />
                    <DetailItem icon="time-outline" label="Tahmini varış" value={target ? `${estimatedMinutes} dk` : 'Hesaplanamadı'} />
                  </View>

                  {target ? (
                    <>
                      <CrewRouteMap
                        crewName={crew.name}
                        vehicleIcon={crew.vehicleIcon}
                        vehiclePlate={crew.plate}
                        origin={crew.location}
                        destination={target}
                      />
                      <View style={styles.targetCard}>
                        <View style={styles.targetIcon}><Ionicons name="trash-bin-outline" size={20} color={Colors.greenDark} /></View>
                        <View style={styles.targetCopy}>
                          <Text style={styles.targetEyebrow}>{assignedBin ? 'ATANAN TOPLAMA NOKTASI' : 'EN YAKIN TOPLAMA NOKTASI'}</Text>
                          <Text style={styles.targetTitle}>{target.name}</Text>
                          <Text style={styles.targetMeta}>%{target.fillPercent} dolu • {routeDistance.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km</Text>
                        </View>
                      </View>
                      {lastDirectedCrewId === crew.id ? (
                        <View style={styles.successNotice}>
                          <Ionicons name="checkmark-circle" size={19} color={Colors.greenDark} />
                          <Text style={styles.successText}>{crew.name}, {target.name} noktasına yönlendirildi.</Text>
                        </View>
                      ) : null}
                      <ActionButton
                        label={crew.status === 'unavailable' ? 'Ekip müsait değil' : crew.status === 'mission' ? 'Rotayı güncelle' : 'Yönlendir'}
                        icon={crew.status === 'unavailable' ? 'ban-outline' : 'navigate'}
                        disabled={crew.status === 'unavailable'}
                        onPress={() => directCrew(crew.id, target)}
                      />
                    </>
                  ) : (
                    <View style={styles.noTarget}>
                      <Ionicons name="map-outline" size={21} color={Colors.muted} />
                      <Text style={styles.noTargetText}>Rota oluşturmak için önce bir toplama noktası eklenmeli.</Text>
                    </View>
                  )}
                </View>
              ) : null}
            </Card>
          );
        })}
      </View>

      <View style={styles.section}>
        <SectionTitle title="Doluluk uyarıları" />
        {urgent.length ? urgent.map((bin) => {
          const full = bin.fillPercent >= 90;
          return (
            <Card key={bin.id} style={styles.alertCard}>
              <View style={[styles.alertIcon, { backgroundColor: full ? Colors.redSoft : Colors.amberSoft }]}>
                <Ionicons name={full ? 'alert-circle' : 'time'} size={21} color={full ? Colors.red : Colors.amber} />
              </View>
              <View style={styles.alertCopy}>
                <Text style={styles.alertTitle}>{bin.name}</Text>
                <Text style={styles.alertText}>%{bin.fillPercent} dolu • {bin.address}</Text>
              </View>
              <View style={[styles.priorityBadge, { backgroundColor: full ? Colors.redSoft : Colors.amberSoft }]}>
                <Text style={[styles.priorityText, { color: full ? Colors.red : Colors.amber }]}>{full ? 'ACİL' : 'PLANLA'}</Text>
              </View>
            </Card>
          );
        }) : <Card><Text style={styles.emptyText}>Şu anda doluluk uyarısı bulunmuyor.</Text></Card>}
      </View>

      <View style={styles.section}>
        <SectionTitle title="Kontrol listesi" />
        <ChecklistRow
          icon="camera-outline"
          title="Saha fotoğraf doğrulaması"
          detail={pendingVerificationCount ? `${pendingVerificationCount} kayıt yönetici onayı bekliyor` : 'Tüm saha kayıtları incelendi'}
          color={Colors.purple}
          onPress={() => router.push('/(admin)/photo-verifications' as Href)}
        />
        <ChecklistRow
          icon="warning-outline"
          title="Bakım bildirimi"
          detail={openMaintenanceCount
            ? `${maintenanceTickets.find((item) => item.status !== 'resolved')?.binName ?? 'Saha noktası'} • ${openMaintenanceCount} açık kayıt`
            : 'Açık bakım kaydı bulunmuyor'}
          color={Colors.amber}
          onPress={() => router.push('/(admin)/maintenance' as Href)}
        />
        <ChecklistRow
          icon="document-text-outline"
          title="Gün sonu raporu"
          detail={reports[0]
            ? `Son rapor ${new Date(reports[0].generatedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} saatinde oluşturuldu`
            : "Saat 18.00'de otomatik oluşturulacak"}
          color={Colors.blue}
          onPress={() => router.push('/(admin)/daily-report' as Href)}
        />
      </View>
    </AppScreen>
  );
}

function SummaryMini({ value, label }: { value: string; label: string }) {
  return <View style={styles.summaryMini}><Text style={styles.summaryMiniValue}>{value}</Text><Text style={styles.summaryMiniLabel}>{label}</Text></View>;
}

function DetailItem({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.detailItem}>
      <View style={styles.detailIcon}><Ionicons name={icon} size={17} color={Colors.blue} /></View>
      <View style={styles.detailCopy}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View>
    </View>
  );
}

function ChecklistRow({ icon, title, detail, color, onPress }: { icon: IconName; title: string; detail: string; color: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}: ${detail}`} onPress={onPress} style={({ pressed }) => pressed && styles.checkPressed}>
      <Card style={styles.checkCard}><View style={[styles.checkIcon, { backgroundColor: `${color}18` }]}><Ionicons name={icon} size={20} color={color} /></View><View style={styles.checkCopy}><Text style={styles.checkTitle}>{title}</Text><Text style={styles.checkDetail}>{detail}</Text></View><Ionicons name="chevron-forward" size={19} color={Colors.muted} /></Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summaryCard: { borderRadius: Radius.xl, padding: Spacing.xl, gap: Spacing.lg, backgroundColor: '#153D52' },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryEyebrow: { ...Typography.label, color: '#A9C8D6', letterSpacing: 1 },
  summaryValue: { ...Typography.h1, color: Colors.white, marginTop: 4 },
  routeIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#28617A', alignItems: 'center', justifyContent: 'center' },
  summaryStats: { flexDirection: 'row' },
  summaryMini: { flex: 1, gap: 2 },
  summaryMiniValue: { ...Typography.bodyStrong, color: Colors.white },
  summaryMiniLabel: { fontSize: 10, lineHeight: 13, color: '#A9C8D6' },
  section: { gap: Spacing.sm },
  sectionHint: { ...Typography.small, color: Colors.muted, marginBottom: 2 },
  crewCard: { padding: Spacing.md, gap: 0 },
  crewCardExpanded: { borderColor: '#C7DCF2', backgroundColor: '#FBFDFF' },
  crewMainRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  crewIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  crewCopy: { flex: 1, minWidth: 0, gap: 3 },
  crewTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  crewTitle: { ...Typography.bodyStrong, color: Colors.ink },
  crewMeta: { ...Typography.small, color: Colors.muted },
  crewStops: { fontSize: 11, lineHeight: 15, color: Colors.blue, fontWeight: '700' },
  advanceButton: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.blueSoft },
  advanceButtonOpen: { backgroundColor: '#DCEBFA' },
  crewDetails: { marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border, gap: Spacing.md },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  detailItem: { width: '48%', flexGrow: 1, minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.sm, backgroundColor: Colors.surface },
  detailIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.blueSoft },
  detailCopy: { flex: 1, minWidth: 0 },
  detailLabel: { fontSize: 9, lineHeight: 12, color: Colors.muted, fontWeight: '700' },
  detailValue: { fontSize: 11, lineHeight: 15, color: Colors.ink, fontWeight: '800' },
  targetCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: Colors.greenSoft },
  targetIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  targetCopy: { flex: 1, gap: 1 },
  targetEyebrow: { fontSize: 9, lineHeight: 12, color: Colors.greenDark, fontWeight: '900', letterSpacing: 0.6 },
  targetTitle: { ...Typography.bodyStrong, color: Colors.ink },
  targetMeta: { ...Typography.small, color: Colors.inkSoft },
  successNotice: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.sm, backgroundColor: Colors.greenSoft },
  successText: { ...Typography.small, color: Colors.greenDark, flex: 1, fontWeight: '700' },
  noTarget: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: Colors.surfaceMuted },
  noTargetText: { ...Typography.small, color: Colors.muted, flex: 1 },
  alertCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  alertIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  alertCopy: { flex: 1, minWidth: 0, gap: 2 },
  alertTitle: { ...Typography.bodyStrong, color: Colors.ink },
  alertText: { ...Typography.small, color: Colors.muted },
  priorityBadge: { borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 5 },
  priorityText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.7 },
  emptyText: { ...Typography.body, color: Colors.muted, textAlign: 'center' },
  checkCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  checkIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  checkCopy: { flex: 1, gap: 2 },
  checkTitle: { ...Typography.bodyStrong, color: Colors.ink },
  checkDetail: { ...Typography.small, color: Colors.muted },
  checkPressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
});
