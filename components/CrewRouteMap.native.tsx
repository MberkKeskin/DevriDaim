import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import type { CrewRouteMapProps } from '@/components/CrewRouteMap';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';

export function CrewRouteMap({
  crewName,
  vehicleIcon,
  vehiclePlate,
  origin,
  destination,
}: CrewRouteMapProps) {
  const mapRef = useRef<MapView>(null);
  const route = useMemo(
    () => [
      origin,
      {
        latitude: (origin.latitude + destination.latitude) / 2 + 0.003,
        longitude: (origin.longitude + destination.longitude) / 2 - 0.004,
      },
      destination,
    ],
    [destination, origin],
  );

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      mapRef.current?.fitToCoordinates(route, {
        edgePadding: { top: 70, right: 55, bottom: 80, left: 55 },
        animated: true,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [route]);

  return (
    <View style={styles.container} accessibilityLabel={`${crewName} için tahmini toplama rotası`}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: (origin.latitude + destination.latitude) / 2,
          longitude: (origin.longitude + destination.longitude) / 2,
          latitudeDelta: 0.08,
          longitudeDelta: 0.1,
        }}
        loadingEnabled
        showsCompass={false}
        showsMyLocationButton={false}
        showsPointsOfInterest={false}
        toolbarEnabled={false}
      >
        <Polyline coordinates={route} strokeColor={Colors.blue} strokeWidth={5} />
        <Marker coordinate={origin} title={crewName} description={vehiclePlate} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={[styles.marker, styles.vehicleMarker]}>
            <Ionicons name={vehicleIcon} size={19} color={Colors.white} />
          </View>
        </Marker>
        <Marker coordinate={destination} title={destination.name} description={destination.address} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={[styles.marker, styles.binMarker]}>
            <Ionicons name="trash-bin" size={19} color={Colors.white} />
          </View>
        </Marker>
      </MapView>
      <View style={styles.note}>
        <Ionicons name="radio-outline" size={14} color={Colors.blue} />
        <Text style={styles.noteText}>Simüle konum • tahmini rota</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 220, borderRadius: Radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surfaceMuted },
  marker: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: Colors.white, ...Shadow },
  vehicleMarker: { backgroundColor: Colors.blue },
  binMarker: { backgroundColor: Colors.greenDark },
  note: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: Radius.full, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: 'rgba(255,255,255,0.94)', ...Shadow },
  noteText: { ...Typography.label, fontSize: 9, lineHeight: 12, color: Colors.blue },
});
