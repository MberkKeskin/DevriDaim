import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Colors, Radius, Typography } from '@/constants/theme';
import type { BinStatus, CollectionBin } from '@/types';

export type MapTarget = {
  latitude: number;
  longitude: number;
  requestId: number;
};

export type PilotMapProps = {
  bins: CollectionBin[];
  selectedId: string;
  target?: MapTarget;
  onSelect: (bin: CollectionBin) => void;
  onDirections?: (bin: CollectionBin) => void;
  onLongPress?: (coordinate: { latitude: number; longitude: number }) => void;
};

const statusColors: Record<BinStatus, string> = {
  available: Colors.green,
  'near-full': Colors.amber,
  full: Colors.red,
};

const bounds = {
  minLatitude: 39.84,
  maxLatitude: 39.95,
  minLongitude: 32.72,
  maxLongitude: 32.88,
};

function positionFor(latitude: number, longitude: number) {
  const left = ((longitude - bounds.minLongitude) / (bounds.maxLongitude - bounds.minLongitude)) * 82 + 9;
  const top = (1 - (latitude - bounds.minLatitude) / (bounds.maxLatitude - bounds.minLatitude)) * 76 + 12;

  return {
    left: `${Math.max(5, Math.min(93, left))}%` as `${number}%`,
    top: `${Math.max(7, Math.min(89, top))}%` as `${number}%`,
  };
}

/** Web fallback. Native platforms automatically resolve PilotMap.native.tsx. */
export function PilotMap({ bins, selectedId, target, onSelect }: PilotMapProps) {
  return (
    <View style={styles.canvas} accessibilityLabel="Pilot bölgedeki atık toplama noktaları">
      <View style={[styles.road, styles.roadHorizontal]} />
      <View style={[styles.road, styles.roadVertical]} />
      <View style={[styles.road, styles.roadDiagonal]} />
      <View style={styles.park}>
        <Ionicons name="leaf" size={20} color={Colors.green} />
        <Text style={styles.parkText}>Pilot bölge</Text>
      </View>

      {target ? (
        <View style={[styles.userLocation, positionFor(target.latitude, target.longitude)]}>
          <View style={styles.userLocationCore} />
        </View>
      ) : null}

      {bins.map((bin) => {
        const selected = bin.id === selectedId;
        return (
          <Pressable
            key={bin.id}
            accessibilityRole="button"
            accessibilityLabel={`${bin.name}, yüzde ${bin.fillPercent} dolu`}
            onPress={() => onSelect(bin)}
            style={[
              styles.marker,
              positionFor(bin.latitude, bin.longitude),
              { backgroundColor: statusColors[bin.status] },
              selected && styles.selectedMarker,
            ]}
          >
            <FontAwesome5 name="recycle" size={15} color={Colors.white} />
            <Text style={styles.markerText}>%{bin.fillPercent}</Text>
          </Pressable>
        );
      })}

      <View style={styles.webNote}>
        <Ionicons name="map-outline" size={14} color={Colors.blue} />
        <Text style={styles.webNoteText}>Web pilot görünümü</Text>
      </View>
    </View>
  );
}

// The web fallback supports CSS grid backgrounds beyond native ViewStyle.
type WebMapStyle = ViewStyle & { backgroundImage: string; backgroundSize: string };

const webMapCanvas = {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    backgroundColor: '#E8EFEA',
    backgroundImage:
      'linear-gradient(rgba(23,52,42,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(23,52,42,0.04) 1px, transparent 1px)',
    backgroundSize: '28px 28px',
  } satisfies WebMapStyle;

const styles = StyleSheet.create({
  canvas: webMapCanvas,
  road: { position: 'absolute', backgroundColor: Colors.white, borderColor: '#D5DFD8', borderWidth: 1 },
  roadHorizontal: { height: 48, left: -20, right: -20, top: '54%', transform: [{ rotate: '-4deg' }] },
  roadVertical: { width: 54, top: -20, bottom: -20, left: '62%', transform: [{ rotate: '5deg' }] },
  roadDiagonal: { height: 34, left: -60, right: -60, top: '24%', transform: [{ rotate: '23deg' }] },
  park: {
    position: 'absolute',
    right: '8%',
    top: '13%',
    width: 112,
    height: 76,
    borderRadius: Radius.lg,
    backgroundColor: Colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  parkText: { ...Typography.label, color: Colors.greenDark },
  marker: {
    position: 'absolute',
    minWidth: 58,
    height: 40,
    paddingHorizontal: 8,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    transform: [{ translateX: -29 }, { translateY: -20 }],
    boxShadow: '0 5px 12px rgba(23,52,42,0.18)',
  },
  selectedMarker: { borderColor: Colors.navy, transform: [{ translateX: -29 }, { translateY: -20 }, { scale: 1.12 }] },
  markerText: { color: Colors.white, fontSize: 11, fontWeight: '800' },
  userLocation: {
    position: 'absolute',
    width: 28,
    height: 28,
    marginLeft: -14,
    marginTop: -14,
    borderRadius: 14,
    backgroundColor: 'rgba(61,130,214,0.23)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userLocationCore: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.blue, borderWidth: 2, borderColor: Colors.white },
  webNote: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  webNoteText: { ...Typography.label, color: Colors.inkSoft },
});
