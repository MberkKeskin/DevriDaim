import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { PilotMap, type MapTarget } from '@/components/PilotMap';
import {
  ActionButton,
  AppHeader,
  AppScreen,
  Card,
  IconButton,
  Pill,
  type IconName,
} from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { statusLabels } from '@/data/bins';
import { wasteCatalog } from '@/data/wasteCatalog';
import type { BinStatus, CollectionBin } from '@/types';

type Filter = 'all' | BinStatus;

const statusColors: Record<BinStatus, { color: string; soft: string }> = {
  available: { color: Colors.green, soft: Colors.greenSoft },
  'near-full': { color: Colors.amber, soft: Colors.amberSoft },
  full: { color: Colors.red, soft: Colors.redSoft },
};

export default function PointsScreen() {
  const { bins } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedId, setSelectedId] = useState(bins[0]?.id ?? '');
  const [locating, setLocating] = useState(false);
  const [mapTarget, setMapTarget] = useState<MapTarget>();

  const selected = bins.find((bin) => bin.id === selectedId) ?? bins[0];

  useEffect(() => {
    if (selected && selected.id !== selectedId) setSelectedId(selected.id);
  }, [selected, selectedId]);

  const visibleBins = useMemo(
    () => (filter === 'all' ? bins : bins.filter((bin) => bin.status === filter)),
    [bins, filter],
  );

  const goToMyLocation = async () => {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Konum izni gerekli', 'Yakındaki noktaları sıralamak için konum izni vermelisin.');
        return;
      }
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setMapTarget({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        requestId: Date.now(),
      });
    } catch {
      Alert.alert('Konum alınamadı', 'GPS ayarını kontrol edip yeniden deneyebilirsin.');
    } finally {
      setLocating(false);
    }
  };

  const openDirections = (bin: CollectionBin) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${bin.latitude},${bin.longitude}`;
    void Linking.openURL(url);
  };

  return (
    <AppScreen>
      <AppHeader
        title="Toplama noktaları"
        subtitle="Pilot bölge • manuel konum ve doluluk verisi"
        right={
          <IconButton
            icon={locating ? 'hourglass-outline' : 'locate-outline'}
            label="Konumuma git"
            onPress={() => void goToMyLocation()}
          />
        }
      />

      <View style={styles.notice}>
        <Ionicons name="construct-outline" size={20} color={Colors.blue} />
        <Text style={styles.noticeText}>
          Noktalar yarışma demosu için sentetik pilot kayıtlardır; saha öncesi belediye verisiyle doğrulanacaktır.
        </Text>
      </View>

      <View style={styles.filters}>
        <FilterChip label="Tümü" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <FilterChip label="Uygun" selected={filter === 'available'} color={Colors.green} onPress={() => setFilter('available')} />
        <FilterChip label="Doluyor" selected={filter === 'near-full'} color={Colors.amber} onPress={() => setFilter('near-full')} />
        <FilterChip label="Dolu" selected={filter === 'full'} color={Colors.red} onPress={() => setFilter('full')} />
      </View>

      <View style={styles.mapCard}>
        <PilotMap
          bins={visibleBins}
          selectedId={selected?.id ?? ''}
          target={mapTarget}
          onSelect={(bin) => setSelectedId(bin.id)}
          onDirections={openDirections}
        />
        <View style={styles.mapLegend}>
          <LegendDot color={Colors.green} label="Uygun" />
          <LegendDot color={Colors.amber} label="Doluyor" />
          <LegendDot color={Colors.red} label="Dolu" />
        </View>
      </View>

      {selected ? <Card style={styles.selectedCard}>
        <View style={styles.selectedTop}>
          <View style={[styles.binIcon, { backgroundColor: statusColors[selected.status].soft }]}>
            <FontAwesome5 name="recycle" size={23} color={statusColors[selected.status].color} />
          </View>
          <View style={styles.selectedCopy}>
            <Text style={styles.selectedTitle}>{selected.name}</Text>
            <Text style={styles.selectedAddress}>{selected.address} • {selected.distanceKm.toLocaleString('tr-TR')} km</Text>
          </View>
          <Pill
            label={statusLabels[selected.status]}
            color={statusColors[selected.status].color}
            backgroundColor={statusColors[selected.status].soft}
          />
        </View>
        <View style={styles.fillRow}>
          <Text style={styles.fillLabel}>Doluluk</Text>
          <View style={styles.fillTrack}>
            <View
              style={[
                styles.fillBar,
                {
                  width: `${selected.fillPercent}%`,
                  backgroundColor: statusColors[selected.status].color,
                },
              ]}
            />
          </View>
          <Text style={styles.fillValue}>%{selected.fillPercent}</Text>
        </View>
        <Text style={styles.updated}>{selected.updatedLabel}</Text>
        <View style={styles.acceptedList}>
          {selected.accepted.map((key) => {
            const profile = wasteCatalog[key];
            return (
              <View key={key} style={[styles.acceptedChip, { backgroundColor: profile.softColor }]}>
                <Ionicons name={profile.icon as IconName} size={15} color={profile.color} />
                <Text style={[styles.acceptedText, { color: profile.color }]}>{profile.shortName}</Text>
              </View>
            );
          })}
        </View>
        <ActionButton
          label={selected.status === 'full' ? 'Alternatif noktayı seç' : 'Yol tarifi al'}
          icon={selected.status === 'full' ? 'swap-horizontal' : 'navigate'}
          variant={selected.status === 'full' ? 'secondary' : 'primary'}
          onPress={() =>
            selected.status === 'full'
              ? setSelectedId(bins.find((bin) => bin.status === 'available')?.id ?? selected.id)
              : openDirections(selected)
          }
        />
      </Card> : <Card><Text style={styles.emptyText}>Henüz toplama noktası bulunmuyor.</Text></Card>}

      <View style={styles.listGroup}>
        <Text style={styles.listTitle}>Yakındaki diğer noktalar</Text>
        {bins
          .filter((bin) => bin.id !== selected?.id)
          .slice(0, 3)
          .map((bin) => (
            <Pressable key={bin.id} onPress={() => setSelectedId(bin.id)}>
              <Card style={styles.binRow}>
                <View style={[styles.smallStatus, { backgroundColor: statusColors[bin.status].color }]} />
                <View style={styles.binRowCopy}>
                  <Text style={styles.binRowTitle}>{bin.name}</Text>
                  <Text style={styles.binRowSubtitle}>{bin.distanceKm.toLocaleString('tr-TR')} km • %{bin.fillPercent} dolu</Text>
                </View>
                <Ionicons name="chevron-forward" size={19} color={Colors.muted} />
              </Card>
            </Pressable>
          ))}
      </View>
    </AppScreen>
  );
}

function FilterChip({
  label,
  selected,
  color = Colors.navy,
  onPress,
}: {
  label: string;
  selected: boolean;
  color?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.filterChip, selected && { backgroundColor: color, borderColor: color }]}
    >
      <Text style={[styles.filterText, selected && { color: Colors.white }]}>{label}</Text>
    </Pressable>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: Colors.blueSoft,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  noticeText: { ...Typography.small, color: Colors.inkSoft, flex: 1 },
  filters: { flexDirection: 'row', gap: Spacing.sm },
  filterChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  filterText: { ...Typography.label, color: Colors.inkSoft },
  mapCard: {
    height: 390,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceMuted,
  },
  mapLegend: {
    position: 'absolute',
    left: 12,
    top: 12,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 5,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 10, color: Colors.inkSoft, fontWeight: '700' },
  selectedCard: { gap: Spacing.md },
  selectedTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  binIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  selectedCopy: { flex: 1, gap: 2 },
  selectedTitle: { ...Typography.bodyStrong, color: Colors.ink },
  selectedAddress: { ...Typography.small, color: Colors.muted },
  fillRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  fillLabel: { ...Typography.label, color: Colors.muted },
  fillTrack: { flex: 1, height: 8, borderRadius: Radius.full, backgroundColor: Colors.surfaceMuted, overflow: 'hidden' },
  fillBar: { height: 8, borderRadius: Radius.full },
  fillValue: { ...Typography.label, color: Colors.ink },
  updated: { ...Typography.small, color: Colors.muted },
  acceptedList: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  acceptedChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 6, borderRadius: Radius.full },
  acceptedText: { ...Typography.label },
  listGroup: { gap: Spacing.sm },
  listTitle: { ...Typography.h3, color: Colors.ink, marginBottom: Spacing.xs },
  binRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  smallStatus: { width: 10, height: 42, borderRadius: 5 },
  binRowCopy: { flex: 1, gap: 2 },
  binRowTitle: { ...Typography.bodyStrong, color: Colors.ink },
  binRowSubtitle: { ...Typography.small, color: Colors.muted },
  emptyText: { ...Typography.body, color: Colors.muted, textAlign: 'center' },
});
