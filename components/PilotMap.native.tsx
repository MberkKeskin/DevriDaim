import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import type { PilotMapProps } from '@/components/PilotMap';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { statusLabels } from '@/data/bins';
import type { BinStatus } from '@/types';

const statusPalette: Record<BinStatus, { color: string; softColor: string }> = {
  available: { color: Colors.green, softColor: Colors.greenSoft },
  'near-full': { color: Colors.amber, softColor: Colors.amberSoft },
  full: { color: Colors.red, softColor: Colors.redSoft },
};

const markerImages = {
  available: require('../assets/map/recycle-pin-available.png'),
  'near-full': require('../assets/map/recycle-pin-near-full.png'),
  full: require('../assets/map/recycle-pin-full.png'),
} as const;

export function PilotMap({
  bins,
  selectedId,
  target,
  onSelect,
  onDirections,
  onLongPress,
}: PilotMapProps) {
  const mapRef = useRef<MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const [layoutReady, setLayoutReady] = useState(false);
  const [popupBinId, setPopupBinId] = useState<string | null>(null);
  const popupBin = bins.find((bin) => bin.id === popupBinId);

  useEffect(() => {
    if (popupBinId && !bins.some((bin) => bin.id === popupBinId)) {
      setPopupBinId(null);
    }
  }, [bins, popupBinId]);

  useEffect(() => {
    if (!mapReady || !layoutReady || bins.length === 0) return;

    const frame = requestAnimationFrame(() => {
      if (bins.length === 1) {
        const bin = bins[0]!;
        mapRef.current?.animateToRegion(
          {
            latitude: bin.latitude,
            longitude: bin.longitude,
            latitudeDelta: 0.035,
            longitudeDelta: 0.035,
          },
          450,
        );
        return;
      }

      mapRef.current?.fitToCoordinates(
        bins.map((bin) => ({ latitude: bin.latitude, longitude: bin.longitude })),
        {
          edgePadding: { top: 82, right: 52, bottom: 110, left: 52 },
          animated: true,
        },
      );
    });

    return () => cancelAnimationFrame(frame);
  }, [bins, layoutReady, mapReady]);

  useEffect(() => {
    if (!target) return;
    mapRef.current?.animateToRegion(
      {
        latitude: target.latitude,
        longitude: target.longitude,
        latitudeDelta: 0.035,
        longitudeDelta: 0.035,
      },
      650,
    );
  }, [target]);

  const selectBin = (bin: PilotMapProps['bins'][number]) => {
    setPopupBinId(bin.id);
    onSelect(bin);
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: 39.8996,
          longitude: 32.8019,
          latitudeDelta: 0.095,
          longitudeDelta: 0.15,
        }}
        loadingEnabled
        onLayout={() => setLayoutReady(true)}
        onMapReady={() => setMapReady(true)}
        onPress={() => setPopupBinId(null)}
        onLongPress={(event) => onLongPress?.(event.nativeEvent.coordinate)}
        showsCompass={false}
        showsMyLocationButton={false}
        showsPointsOfInterest={false}
        showsUserLocation
        toolbarEnabled={false}
      >
        {bins.map((bin) => {
          return (
            <Marker
              key={bin.id}
              accessibilityLabel={`${bin.name}, yüzde ${bin.fillPercent} dolu`}
              anchor={{ x: 0.5, y: 1 }}
              coordinate={{ latitude: bin.latitude, longitude: bin.longitude }}
              image={markerImages[bin.status]}
              zIndex={bin.id === selectedId ? 10 : 1}
              onPress={(event) => {
                event.stopPropagation();
                selectBin(bin);
              }}
            />
          );
        })}
      </MapView>

      {popupBin ? (
        <BinPopup
          bin={popupBin}
          onClose={() => setPopupBinId(null)}
          onDirections={onDirections ? () => onDirections(popupBin) : undefined}
        />
      ) : null}
    </View>
  );
}

function BinPopup({
  bin,
  onClose,
  onDirections,
}: {
  bin: PilotMapProps['bins'][number];
  onClose: () => void;
  onDirections?: () => void;
}) {
  const palette = statusPalette[bin.status];
  return (
    <View style={styles.popup}>
      <View style={styles.popupHeader}>
        <View style={[styles.popupIcon, { backgroundColor: palette.softColor }]}>
          <FontAwesome5 name="recycle" size={19} color={palette.color} />
        </View>
        <View style={styles.popupCopy}>
          <Text numberOfLines={1} style={styles.popupTitle}>{bin.name}</Text>
          <View style={styles.popupMetaRow}>
            <View style={[styles.statusBadge, { backgroundColor: palette.softColor }]}>
              <View style={[styles.statusDot, { backgroundColor: palette.color }]} />
              <Text style={[styles.statusText, { color: palette.color }]}>
                {statusLabels[bin.status]}
              </Text>
            </View>
            <Text style={styles.fillText}>%{bin.fillPercent} dolu</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nokta bilgisini kapat"
          hitSlop={8}
          onPress={onClose}
          style={styles.closeButton}
        >
          <Ionicons name="close" size={18} color={Colors.muted} />
        </Pressable>
      </View>

      <View style={styles.addressRow}>
        <Ionicons name="location-outline" size={16} color={Colors.muted} />
        <Text numberOfLines={2} style={styles.addressText}>{bin.address}</Text>
      </View>

      {onDirections ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${bin.name} için yol tarifi al`}
          onPress={onDirections}
          style={({ pressed }) => [styles.directionsButton, pressed && styles.directionsButtonPressed]}
        >
          <Ionicons name="navigate" size={18} color={Colors.white} />
          <Text style={styles.directionsText}>Yol tarifi al</Text>
          <Ionicons name="arrow-forward" size={17} color={Colors.white} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject },
  popup: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    bottom: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadow,
  },
  popupHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  popupIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  popupCopy: { flex: 1, minWidth: 0, gap: 4 },
  popupTitle: { ...Typography.bodyStrong, color: Colors.ink },
  popupMetaRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 4 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 10, lineHeight: 13, fontWeight: '800' },
  fillText: { fontSize: 11, lineHeight: 14, color: Colors.muted, fontWeight: '700' },
  closeButton: { width: 30, height: 30, borderRadius: 10, backgroundColor: Colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  addressText: { ...Typography.small, color: Colors.inkSoft, flex: 1 },
  directionsButton: { minHeight: 42, borderRadius: Radius.md, backgroundColor: Colors.navy, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md },
  directionsButtonPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  directionsText: { ...Typography.bodyStrong, color: Colors.white, flex: 1, textAlign: 'center' },
});
