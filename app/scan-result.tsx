import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  ActionButton,
  AppScreen,
  Card,
  IconButton,
  Pill,
  type IconName,
} from '@/components/ui';
import { DetectionOverlay } from '@/components/DetectionOverlay';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { indicatorDisclaimer, wasteCatalog, wasteKeys } from '@/data/wasteCatalog';
import type { WasteKey } from '@/types';

export default function ScanResultScreen() {
  const { draftScan, addDraftToTracking } = useApp();
  const [selectedKey, setSelectedKey] = useState<WasteKey>('plastic_bottle');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (draftScan) setSelectedKey(draftScan.analysis.wasteKey);
  }, [draftScan]);

  if (!draftScan) {
    return (
      <AppScreen contentStyle={styles.missingState}>
        <Ionicons name="images-outline" size={58} color={Colors.muted} />
        <Text style={styles.missingTitle}>Henüz analiz edilen fotoğraf yok</Text>
        <Text style={styles.missingText}>Önce bir atık fotoğrafı çekerek analiz akışını başlat.</Text>
        <ActionButton label="Fotoğraf çek" icon="camera" onPress={() => router.replace('/(tabs)/scan')} />
      </AppScreen>
    );
  }

  const profile = wasteCatalog[selectedKey];
  const modeMeta = {
    'remote-ai': {
      label: 'Gerçek AI analizi',
      icon: 'sparkles' as IconName,
      color: Colors.purple,
      background: Colors.purpleSoft,
    },
    demo: {
      label: 'Sunum modu',
      icon: 'flask-outline' as IconName,
      color: Colors.blue,
      background: Colors.blueSoft,
    },
    'offline-fallback': {
      label: 'Çevrimdışı tahmin',
      icon: 'cloud-offline-outline' as IconName,
      color: Colors.amber,
      background: Colors.amberSoft,
    },
  }[draftScan.analysis.serviceMode];

  const startTracking = () => {
    const id = addDraftToTracking(selectedKey);
    if (id) router.replace(`/tracking/${id}`);
  };

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.navRow}>
        <IconButton icon="arrow-back" label="Geri" onPress={() => router.back()} />
        <Text style={styles.navTitle}>Analiz sonucu</Text>
        <IconButton
          icon="refresh-outline"
          label="Yeniden çek"
          onPress={() => router.replace('/(tabs)/scan')}
        />
      </View>

      <View style={styles.imageCard}>
        <Image source={{ uri: draftScan.imageUri }} style={styles.image} resizeMode="contain" />
        {Boolean(
          draftScan.analysis.detections?.length &&
            draftScan.imageWidth &&
            draftScan.imageHeight,
        ) && (
          <DetectionOverlay
            detections={draftScan.analysis.detections ?? []}
            imageWidth={draftScan.imageWidth ?? 1}
            imageHeight={draftScan.imageHeight ?? 1}
          />
        )}
        <View style={styles.imageBadge}>
          <Pill
            label={`%${Math.round(draftScan.analysis.confidence * 100)} güven`}
            icon="checkmark-circle"
            color={Colors.greenDark}
            backgroundColor={Colors.white}
          />
        </View>
      </View>

      {Boolean(draftScan.analysis.detections?.length) && (
        <Card style={styles.detectionCard}>
          <View style={styles.detectionTitleRow}>
            <View style={styles.detectionIcon}>
              <Ionicons name="scan" size={21} color={Colors.purple} />
            </View>
            <View style={styles.detectionCopy}>
              <Text style={styles.detectionTitle}>
                {draftScan.analysis.detections?.length} nesne konumlandırıldı
              </Text>
              <Text style={styles.detectionMeta}>
                {draftScan.analysis.model?.name ?? 'Nesne tespit modeli'}
                {draftScan.analysis.latencyMs != null
                  ? ` • ${draftScan.analysis.latencyMs} ms`
                  : ''}
              </Text>
            </View>
          </View>
          <View style={styles.detectionChips}>
            {draftScan.analysis.detections?.map((item, index) => {
              const detectedProfile = wasteCatalog[item.wasteKey];
              return (
                <View
                  key={`${item.wasteKey}-${index}`}
                  style={[
                    styles.detectionChip,
                    { backgroundColor: detectedProfile.softColor },
                  ]}
                >
                  <View
                    style={[styles.detectionDot, { backgroundColor: detectedProfile.color }]}
                  />
                  <Text style={[styles.detectionChipText, { color: detectedProfile.color }]}>
                    {detectedProfile.shortName} %{Math.round(item.confidence * 100)}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>
      )}

      <View style={styles.resultHeader}>
        <View style={[styles.wasteIcon, { backgroundColor: profile.softColor }]}>
          <Ionicons name={profile.icon as IconName} size={34} color={profile.color} />
        </View>
        <View style={styles.resultCopy}>
          <Pill
            label={modeMeta.label}
            icon={modeMeta.icon}
            color={modeMeta.color}
            backgroundColor={modeMeta.background}
          />
          <Text style={styles.resultTitle}>{profile.name}</Text>
          <Text style={styles.category}>{profile.category}</Text>
        </View>
      </View>

      <Card style={styles.explanationCard}>
        <Ionicons name="information-circle-outline" size={23} color={Colors.blue} />
        <View style={styles.explanationCopy}>
          <Text style={styles.explanationTitle}>Neden bu sonuç?</Text>
          <Text style={styles.explanationText}>{draftScan.analysis.explanation}</Text>
        </View>
      </Card>

      <View style={styles.confirmRow}>
        <View style={styles.confirmCopy}>
          <Text style={styles.confirmTitle}>Tür doğru mu?</Text>
          <Text style={styles.confirmText}>Düzeltmen, sonraki model sürümünü iyileştirir.</Text>
        </View>
        <ActionButton
          label={editing ? 'Kapat' : 'Düzelt'}
          icon={editing ? 'close' : 'create-outline'}
          variant="ghost"
          onPress={() => setEditing((value) => !value)}
          style={styles.editButton}
        />
      </View>

      {editing && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {wasteKeys.map((key) => {
            const item = wasteCatalog[key];
            const selected = key === selectedKey;
            return (
              <Pressable
                key={key}
                onPress={() => setSelectedKey(key)}
                style={[
                  styles.categoryChip,
                  selected && { backgroundColor: item.softColor, borderColor: item.color },
                ]}
              >
                <Ionicons name={item.icon as IconName} size={19} color={item.color} />
                <Text style={[styles.categoryChipText, selected && { color: item.color }]}>
                  {item.shortName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.metricGrid}>
        <Metric
          icon="cloud-outline"
          label="Karbon göstergesi"
          value={profile.carbonLabel}
          color={Colors.green}
          softColor={Colors.greenSoft}
        />
        <Metric
          icon="water-outline"
          label="Su göstergesi"
          value={profile.waterLabel}
          color={Colors.blue}
          softColor={Colors.blueSoft}
        />
        <Metric
          icon="time-outline"
          label="Doğada çözünme"
          value={profile.decomposition}
          color={Colors.amber}
          softColor={Colors.amberSoft}
        />
        <Metric
          icon="trash-bin-outline"
          label="Doğru yönlendirme"
          value={profile.binLabel}
          color={Colors.purple}
          softColor={Colors.purpleSoft}
        />
      </View>

      {profile.warning && (
        <View style={styles.warning}>
          <Ionicons name="warning" size={21} color={Colors.red} />
          <Text style={styles.warningText}>{profile.warning}</Text>
        </View>
      )}

      <Card style={styles.stepsCard}>
        <Text style={styles.stepsTitle}>Teslime nasıl hazırlanır?</Text>
        {profile.preparation.map((step, index) => (
          <View key={step} style={styles.stepRow}>
            <View style={styles.stepIndex}>
              <Text style={styles.stepIndexText}>{index + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </Card>

      <View style={styles.disclaimer}>
        <Ionicons name="analytics-outline" size={20} color={Colors.muted} />
        <Text style={styles.disclaimerText}>{indicatorDisclaimer}</Text>
      </View>

      <ActionButton
        label="Süreci başlat"
        icon="arrow-forward-circle"
        onPress={startTracking}
      />
    </AppScreen>
  );
}

function Metric({
  icon,
  label,
  value,
  color,
  softColor,
}: {
  icon: IconName;
  label: string;
  value: string;
  color: string;
  softColor: string;
}) {
  return (
    <Card style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: softColor }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navTitle: { ...Typography.h3, color: Colors.ink },
  imageCard: { position: 'relative' },
  image: { width: '100%', height: 270, borderRadius: Radius.xl, backgroundColor: '#10201A' },
  imageBadge: { position: 'absolute', right: 12, bottom: 12 },
  detectionCard: { gap: Spacing.md },
  detectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  detectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detectionCopy: { flex: 1, gap: 2 },
  detectionTitle: { ...Typography.bodyStrong, color: Colors.ink },
  detectionMeta: { ...Typography.small, color: Colors.muted },
  detectionChips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  detectionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  detectionDot: { width: 7, height: 7, borderRadius: 4 },
  detectionChipText: { ...Typography.label },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  wasteIcon: { width: 66, height: 66, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  resultCopy: { flex: 1, gap: 5 },
  resultTitle: { ...Typography.h1, color: Colors.ink },
  category: { ...Typography.small, color: Colors.muted },
  explanationCard: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  explanationCopy: { flex: 1, gap: 3 },
  explanationTitle: { ...Typography.bodyStrong, color: Colors.ink },
  explanationText: { ...Typography.small, color: Colors.muted },
  confirmRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  confirmCopy: { flex: 1, gap: 2 },
  confirmTitle: { ...Typography.h3, color: Colors.ink },
  confirmText: { ...Typography.small, color: Colors.muted },
  editButton: { minHeight: 42, paddingHorizontal: Spacing.md },
  categoryList: { gap: Spacing.sm, paddingRight: Spacing.xl },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  categoryChipText: { ...Typography.label, color: Colors.inkSoft },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  metricCard: { width: '48%', minHeight: 164, justifyContent: 'flex-start', gap: Spacing.sm, padding: Spacing.md },
  metricIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  metricLabel: { ...Typography.label, color: Colors.muted },
  metricValue: { ...Typography.bodyStrong, color: Colors.ink, fontSize: 14, lineHeight: 19 },
  warning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.redSoft,
    padding: Spacing.lg,
  },
  warningText: { ...Typography.small, color: Colors.red, flex: 1, fontWeight: '600' },
  stepsCard: { gap: Spacing.md },
  stepsTitle: { ...Typography.h3, color: Colors.ink },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  stepIndex: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: Colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIndexText: { ...Typography.label, color: Colors.greenDark },
  stepText: { ...Typography.body, color: Colors.inkSoft, flex: 1 },
  disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  disclaimerText: { ...Typography.small, color: Colors.muted, flex: 1 },
  missingState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  missingTitle: { ...Typography.h2, color: Colors.ink, textAlign: 'center' },
  missingText: { ...Typography.body, color: Colors.muted, textAlign: 'center' },
});
