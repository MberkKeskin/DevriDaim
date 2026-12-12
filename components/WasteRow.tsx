import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Card, type IconName, Pill, ProgressBar } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { wasteCatalog } from '@/data/wasteCatalog';
import type { TrackedWaste, TrackingStatus } from '@/types';

const statusMeta: Record<
  TrackingStatus,
  { label: string; progress: number; color: string; softColor: string }
> = {
  identified: {
    label: 'Tanımlandı',
    progress: 0.25,
    color: Colors.blue,
    softColor: Colors.blueSoft,
  },
  prepared: {
    label: 'Hazırlandı',
    progress: 0.5,
    color: Colors.amber,
    softColor: Colors.amberSoft,
  },
  delivered: {
    label: 'Teslim edildi',
    progress: 0.75,
    color: Colors.purple,
    softColor: Colors.purpleSoft,
  },
  verified: {
    label: 'Doğrulandı',
    progress: 1,
    color: Colors.green,
    softColor: Colors.greenSoft,
  },
};

export function WasteRow({ item, onPress }: { item: TrackedWaste; onPress?: () => void }) {
  const profile = wasteCatalog[item.wasteKey];
  const status = statusMeta[item.status];

  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      <Card style={styles.card}>
        {item.imageUri ? (
          <Image source={{ uri: item.imageUri }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.iconFallback, { backgroundColor: profile.softColor }]}>
            <Ionicons name={profile.icon as IconName} size={26} color={profile.color} />
          </View>
        )}
        <View style={styles.copy}>
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text numberOfLines={1} style={styles.title}>
                {profile.shortName}
              </Text>
              <Text style={styles.date}>
                {new Date(item.createdAt).toLocaleDateString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                })}
              </Text>
            </View>
            <Pill
              label={status.label}
              color={status.color}
              backgroundColor={status.softColor}
            />
          </View>
          <ProgressBar value={status.progress} color={status.color} height={6} />
        </View>
        <Ionicons name="chevron-forward" size={19} color={Colors.muted} />
      </Card>
    </Pressable>
  );
}

export { statusMeta as trackingStatusMeta };

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  card: {
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  image: {
    width: 54,
    height: 54,
    borderRadius: Radius.md,
  },
  iconFallback: { alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: Spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  titleCopy: { flex: 1 },
  title: { ...Typography.bodyStrong, color: Colors.ink },
  date: { ...Typography.small, color: Colors.muted },
});
