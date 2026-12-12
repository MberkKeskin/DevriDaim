import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { IconName } from '@/components/ui';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';

export type RouteCoordinate = {
  latitude: number;
  longitude: number;
};

export type CrewRouteDestination = RouteCoordinate & {
  name: string;
  address: string;
};

export type CrewRouteMapProps = {
  crewName: string;
  vehicleIcon: IconName;
  vehiclePlate: string;
  origin: RouteCoordinate;
  destination: CrewRouteDestination;
};

type CanvasPoint = { x: number; y: number };

const positionFor = (
  origin: RouteCoordinate,
  destination: RouteCoordinate,
  coordinate: RouteCoordinate,
): CanvasPoint => {
  const latitudePadding = Math.max(0.012, Math.abs(origin.latitude - destination.latitude) * 0.35);
  const longitudePadding = Math.max(0.014, Math.abs(origin.longitude - destination.longitude) * 0.35);
  const minLatitude = Math.min(origin.latitude, destination.latitude) - latitudePadding;
  const maxLatitude = Math.max(origin.latitude, destination.latitude) + latitudePadding;
  const minLongitude = Math.min(origin.longitude, destination.longitude) - longitudePadding;
  const maxLongitude = Math.max(origin.longitude, destination.longitude) + longitudePadding;

  return {
    x: 10 + ((coordinate.longitude - minLongitude) / (maxLongitude - minLongitude)) * 80,
    y: 10 + (1 - (coordinate.latitude - minLatitude) / (maxLatitude - minLatitude)) * 68,
  };
};

function RouteSegment({ from, to }: { from: CanvasPoint; to: CanvasPoint }) {
  const deltaX = to.x - from.x;
  const deltaY = to.y - from.y;
  const length = Math.sqrt(deltaX ** 2 + deltaY ** 2);
  const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

  return (
    <View
      style={[
        styles.routeSegment,
        {
          left: `${(from.x + to.x) / 2 - length / 2}%`,
          top: `${(from.y + to.y) / 2}%`,
          width: `${length}%`,
          transform: [{ rotate: `${angle}deg` }],
        },
      ]}
    />
  );
}

/** Web fallback. Android ve iOS CrewRouteMap.native.tsx dosyasını kullanır. */
export function CrewRouteMap({
  crewName,
  vehicleIcon,
  vehiclePlate,
  origin,
  destination,
}: CrewRouteMapProps) {
  const start = positionFor(origin, destination, origin);
  const finish = positionFor(origin, destination, destination);
  const midpoint = {
    x: (start.x + finish.x) / 2 + (start.x < finish.x ? -7 : 7),
    y: (start.y + finish.y) / 2 - 12,
  };

  return (
    <View style={styles.container} accessibilityLabel={`${crewName} için tahmini toplama rotası`}>
      <View style={[styles.road, styles.roadHorizontal]} />
      <View style={[styles.road, styles.roadVertical]} />
      <View style={[styles.road, styles.roadDiagonal]} />
      <View style={styles.park}><Ionicons name="leaf" size={17} color={Colors.green} /></View>

      <RouteSegment from={start} to={midpoint} />
      <RouteSegment from={midpoint} to={finish} />

      <View style={[styles.marker, styles.vehicleMarker, { left: `${start.x}%`, top: `${start.y}%` }]}>
        <Ionicons name={vehicleIcon} size={18} color={Colors.white} />
      </View>
      <View style={[styles.markerLabel, { left: `${Math.max(2, start.x - 12)}%`, top: `${start.y + 10}%` }]}>
        <Text numberOfLines={1} style={styles.markerLabelText}>{vehiclePlate}</Text>
      </View>

      <View style={[styles.marker, styles.binMarker, { left: `${finish.x}%`, top: `${finish.y}%` }]}>
        <Ionicons name="trash-bin" size={18} color={Colors.white} />
      </View>
      <View style={[styles.markerLabel, { left: `${Math.max(2, finish.x - 15)}%`, top: `${finish.y + 10}%` }]}>
        <Text numberOfLines={1} style={styles.markerLabelText}>{destination.name}</Text>
      </View>

      <View style={styles.note}>
        <Ionicons name="radio-outline" size={14} color={Colors.blue} />
        <Text style={styles.noteText}>Simüle konum ve tahmini rota</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 220, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: '#EAF2EE', borderWidth: 1, borderColor: Colors.border, position: 'relative' },
  road: { position: 'absolute', backgroundColor: '#D6E0DB', borderWidth: 1, borderColor: '#C8D5CE' },
  roadHorizontal: { left: '-5%', right: '-5%', top: '45%', height: 24, transform: [{ rotate: '-7deg' }] },
  roadVertical: { top: '-10%', bottom: '-10%', left: '62%', width: 20, transform: [{ rotate: '12deg' }] },
  roadDiagonal: { left: '-12%', right: '-12%', top: '70%', height: 16, transform: [{ rotate: '18deg' }] },
  park: { position: 'absolute', right: '8%', top: '8%', width: 50, height: 42, borderRadius: 16, backgroundColor: Colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  routeSegment: { position: 'absolute', height: 5, borderRadius: 4, backgroundColor: Colors.blue, borderWidth: 1, borderColor: Colors.white },
  marker: { position: 'absolute', width: 38, height: 38, marginLeft: -19, marginTop: -19, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: Colors.white, ...Shadow },
  vehicleMarker: { backgroundColor: Colors.blue },
  binMarker: { backgroundColor: Colors.greenDark },
  markerLabel: { position: 'absolute', maxWidth: 120, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.94)', ...Shadow },
  markerLabelText: { fontSize: 9, lineHeight: 12, color: Colors.ink, fontWeight: '800' },
  note: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: 'rgba(255,255,255,0.92)' },
  noteText: { ...Typography.label, fontSize: 9, lineHeight: 12, color: Colors.blue },
});
