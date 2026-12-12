import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import type { RewardLocationMapProps } from '@/components/RewardLocationMap';
import { Colors, Radius, Shadow, Typography } from '@/constants/theme';

export function RewardLocationMap({ locations, selectedId, color, onSelect }: RewardLocationMapProps) {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      mapRef.current?.fitToCoordinates(
        locations.map((location) => ({ latitude: location.latitude, longitude: location.longitude })),
        { edgePadding: { top: 55, right: 55, bottom: 70, left: 55 }, animated: true },
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [locations]);

  const first = locations[0]!;
  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: first.latitude, longitude: first.longitude, latitudeDelta: 0.09, longitudeDelta: 0.11 }}
        loadingEnabled
        showsCompass={false}
        showsMyLocationButton={false}
        showsUserLocation
        toolbarEnabled={false}
      >
        {locations.map((location) => (
          <Marker
            key={location.id}
            accessibilityLabel={`${location.name} ödül noktası`}
            coordinate={{ latitude: location.latitude, longitude: location.longitude }}
            pinColor={location.id === selectedId ? color : Colors.navy}
            onPress={() => onSelect(location)}
            title={location.name}
            description={location.address}
          />
        ))}
      </MapView>
      <View style={styles.mapLabel}>
        <Ionicons name="gift-outline" size={15} color={color} />
        <Text style={styles.mapLabelText}>{locations.length} kullanım noktası</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapLabel: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.surface, ...Shadow },
  mapLabelText: { ...Typography.label, color: Colors.inkSoft },
});
