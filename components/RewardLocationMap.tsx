import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Colors, Radius, Shadow, Typography } from '@/constants/theme';
import type { RewardLocation } from '@/types';

export type RewardLocationMapProps = {
  locations: RewardLocation[];
  selectedId: string;
  color: string;
  onSelect: (location: RewardLocation) => void;
};

const positionFor = (locations: RewardLocation[], latitude: number, longitude: number) => {
  const latitudes = locations.map((item) => item.latitude);
  const longitudes = locations.map((item) => item.longitude);
  const minLatitude = Math.min(...latitudes) - 0.01;
  const maxLatitude = Math.max(...latitudes) + 0.01;
  const minLongitude = Math.min(...longitudes) - 0.01;
  const maxLongitude = Math.max(...longitudes) + 0.01;
  const left = ((longitude - minLongitude) / Math.max(0.001, maxLongitude - minLongitude)) * 74 + 13;
  const top = (1 - (latitude - minLatitude) / Math.max(0.001, maxLatitude - minLatitude)) * 68 + 16;
  return { left: `${left}%` as `${number}%`, top: `${top}%` as `${number}%` };
};

/** Web fallback. Android ve iOS RewardLocationMap.native.tsx dosyasını kullanır. */
export function RewardLocationMap({ locations, selectedId, color, onSelect }: RewardLocationMapProps) {
  return (
    <View style={styles.canvas} accessibilityLabel="Ödülün kullanılabildiği noktalar haritası">
      <View style={[styles.road, styles.roadOne]} />
      <View style={[styles.road, styles.roadTwo]} />
      <View style={[styles.road, styles.roadThree]} />
      <View style={styles.park}><Ionicons name="leaf" size={18} color={Colors.green} /></View>

      {locations.map((location, index) => {
        const selected = location.id === selectedId;
        return (
          <Pressable
            key={location.id}
            accessibilityRole="button"
            accessibilityLabel={`${location.name} ödül noktası`}
            onPress={() => onSelect(location)}
            style={[
              styles.marker,
              positionFor(locations, location.latitude, location.longitude),
              { backgroundColor: selected ? color : Colors.navy },
              selected && styles.markerSelected,
            ]}
          >
            <Ionicons name="gift" size={15} color={Colors.white} />
            <Text style={styles.markerIndex}>{index + 1}</Text>
          </Pressable>
        );
      })}

      <View style={styles.mapLabel}>
        <Ionicons name="map-outline" size={15} color={Colors.blue} />
        <Text style={styles.mapLabelText}>{locations.length} kullanım noktası</Text>
      </View>
    </View>
  );
}

// The web fallback supports CSS grid backgrounds beyond native ViewStyle.
type WebMapStyle = ViewStyle & { backgroundImage: string; backgroundSize: string };

const webMapCanvas = { ...StyleSheet.absoluteFillObject, overflow: 'hidden', backgroundColor: '#EAF0EC', backgroundImage: 'linear-gradient(rgba(20,35,27,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(20,35,27,0.04) 1px, transparent 1px)', backgroundSize: '30px 30px' } satisfies WebMapStyle;

const styles = StyleSheet.create({
  canvas: webMapCanvas,
  road: { position: 'absolute', backgroundColor: Colors.white, borderWidth: 1, borderColor: '#D8E1DB' },
  roadOne: { height: 44, left: -35, right: -35, top: '48%', transform: [{ rotate: '-7deg' }] },
  roadTwo: { width: 49, top: -30, bottom: -30, left: '58%', transform: [{ rotate: '9deg' }] },
  roadThree: { height: 30, left: -30, right: -30, top: '20%', transform: [{ rotate: '20deg' }] },
  park: { position: 'absolute', left: 18, bottom: 20, width: 78, height: 58, borderRadius: Radius.lg, backgroundColor: Colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  marker: { position: 'absolute', width: 48, height: 40, marginLeft: -24, marginTop: -34, borderRadius: 16, borderBottomLeftRadius: 5, borderWidth: 3, borderColor: Colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, transform: [{ rotate: '-6deg' }], ...Shadow },
  markerSelected: { transform: [{ rotate: '-6deg' }, { scale: 1.16 }] },
  markerIndex: { color: Colors.white, fontSize: 11, lineHeight: 14, fontWeight: '900' },
  mapLabel: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.95)', ...Shadow },
  mapLabelText: { ...Typography.label, color: Colors.inkSoft },
});
