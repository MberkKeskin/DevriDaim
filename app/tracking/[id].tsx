import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';

import {
  ActionButton,
  AppScreen,
  Card,
  IconButton,
  Pill,
  type IconName,
} from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { wasteCatalog } from '@/data/wasteCatalog';
import type { TrackingStatus } from '@/types';

const steps: { key: TrackingStatus; title: string; description: string; icon: IconName }[] = [
  { key: 'identified', title: 'Atık tanımlandı', description: 'Tür ve çevresel gösterge kaydedildi.', icon: 'scan-outline' },
  { key: 'prepared', title: 'Teslime hazırlandı', description: 'Temizleme ve ayırma adımları tamamlandı.', icon: 'sparkles-outline' },
  { key: 'delivered', title: 'Toplama noktasına teslim', description: 'Pilot kutu veya görevli teslimi kaydedildi.', icon: 'location-outline' },
  { key: 'verified', title: 'Döngü doğrulandı', description: 'Puan ve etki göstergesi hesaba işlendi.', icon: 'checkmark-done-outline' },
];

const actionLabels: Record<TrackingStatus, { label: string; icon: IconName }> = {
  identified: { label: 'Hazırladım, sonraki adıma geç', icon: 'water-outline' },
  prepared: { label: 'Teslim ettim', icon: 'location-outline' },
  delivered: { label: 'Demo teslimini doğrula', icon: 'checkmark-circle-outline' },
  verified: { label: 'Ana sayfaya dön', icon: 'home-outline' },
};

export default function TrackingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trackedWaste, advanceTracking } = useApp();
  const item = trackedWaste.find((entry) => entry.id === id);

  if (!item) {
    return (
      <AppScreen contentStyle={styles.notFound}>
        <Ionicons name="alert-circle-outline" size={58} color={Colors.muted} />
        <Text style={styles.notFoundTitle}>Süreç kaydı bulunamadı</Text>
        <ActionButton label="Ana sayfaya dön" icon="home" onPress={() => router.replace('/(tabs)')} />
      </AppScreen>
    );
  }

  const profile = wasteCatalog[item.wasteKey];
  const currentIndex = steps.findIndex((step) => step.key === item.status);
  const action = actionLabels[item.status];

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.navRow}>
        <IconButton icon="arrow-back" label="Geri" onPress={() => router.back()} />
        <Text style={styles.navTitle}>Atık süreç takibi</Text>
        <IconButton icon="share-outline" label="Süreci paylaş" />
      </View>

      <View style={styles.hero}>
        {item.imageUri ? (
          <Image source={{ uri: item.imageUri }} style={styles.heroImage} />
        ) : (
          <View style={[styles.heroImage, styles.heroFallback, { backgroundColor: profile.softColor }]}>
            <Ionicons name={profile.icon as IconName} size={60} color={profile.color} />
          </View>
        )}
        <View style={styles.heroOverlay} />
        <View style={styles.heroCopy}>
          <Pill
            label={item.serviceMode === 'remote-ai' ? 'AI doğrulamalı kayıt' : 'Demo kaydı'}
            icon={item.serviceMode === 'remote-ai' ? 'sparkles' : 'flask-outline'}
            color={Colors.navy}
            backgroundColor={Colors.lime}
          />
          <Text style={styles.heroTitle}>{profile.name}</Text>
          <Text style={styles.heroDate}>
            {new Date(item.createdAt).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}
          </Text>
        </View>
      </View>

      <Card style={styles.summaryCard}>
        <Summary icon="leaf-outline" value={profile.carbonLabel} label="Karbon göstergesi" color={Colors.green} />
        <View style={styles.summaryDivider} />
        <Summary icon="sparkles-outline" value={`+${item.status === 'verified' ? item.pointsEarned : 80}`} label={item.status === 'verified' ? 'Kazanılan puan' : 'Bekleyen puan'} color={Colors.amber} />
      </Card>

      <Card style={styles.timelineCard}>
        <Text style={styles.timelineTitle}>Döngü adımları</Text>
        {steps.map((step, index) => {
          const completed = index <= currentIndex;
          const isCurrent = index === currentIndex;
          return (
            <View key={step.key} style={styles.timelineRow}>
              <View style={styles.timelineRail}>
                <View style={[styles.timelineDot, completed && styles.timelineDotDone]}>
                  <Ionicons name={completed ? 'checkmark' : step.icon} size={17} color={completed ? Colors.white : Colors.muted} />
                </View>
                {index < steps.length - 1 && <View style={[styles.timelineLine, index < currentIndex && styles.timelineLineDone]} />}
              </View>
              <View style={[styles.timelineCopy, isCurrent && styles.timelineCopyCurrent]}>
                <View style={styles.timelineTitleRow}>
                  <Text style={[styles.stepTitle, completed && styles.stepTitleDone]}>{step.title}</Text>
                  {isCurrent && <Pill label="Şimdi" color={Colors.greenDark} backgroundColor={Colors.greenSoft} />}
                </View>
                <Text style={styles.stepDescription}>{step.description}</Text>
              </View>
            </View>
          );
        })}
      </Card>

      {item.status !== 'verified' ? (
        <Card style={styles.nextCard}>
          <View style={styles.nextIcon}>
            <Ionicons name="bulb-outline" size={25} color={Colors.blue} />
          </View>
          <View style={styles.nextCopy}>
            <Text style={styles.nextTitle}>Sıradaki adım</Text>
            <Text style={styles.nextText}>
              {item.status === 'identified'
                ? profile.preparation[0]
                : item.status === 'prepared'
                  ? `Haritadaki ${profile.binLabel.toLocaleLowerCase('tr-TR')} seç ve teslimini yap.`
                  : 'Gerçek pilotta kutu QR kodu veya görevli onayıyla doğrulama yapılacaktır.'}
            </Text>
          </View>
        </Card>
      ) : (
        <View style={styles.successCard}>
          <Ionicons name="checkmark-circle" size={40} color={Colors.green} />
          <View style={styles.successCopy}>
            <Text style={styles.successTitle}>Döngü tamamlandı!</Text>
            <Text style={styles.successText}>Etki göstergesi ve puanlar profiline eklendi.</Text>
          </View>
        </View>
      )}

      <ActionButton
        label={action.label}
        icon={action.icon}
        onPress={() => (item.status === 'verified' ? router.replace('/(tabs)') : advanceTracking(item.id))}
      />
    </AppScreen>
  );
}

function Summary({ icon, value, label, color }: { icon: IconName; value: string; label: string; color: string }) {
  return (
    <View style={styles.summaryItem}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navTitle: { ...Typography.h3, color: Colors.ink },
  hero: { height: 290, borderRadius: Radius.xl, overflow: 'hidden', position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroFallback: { alignItems: 'center', justifyContent: 'center' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,37,28,0.38)' },
  heroCopy: { position: 'absolute', left: Spacing.xl, right: Spacing.xl, bottom: Spacing.xl, gap: Spacing.sm },
  heroTitle: { ...Typography.h1, color: Colors.white },
  heroDate: { ...Typography.small, color: '#E2ECE6' },
  summaryCard: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: Spacing.sm },
  summaryDivider: { width: 1, height: 60, backgroundColor: Colors.border },
  summaryValue: { ...Typography.bodyStrong, color: Colors.ink, textAlign: 'center' },
  summaryLabel: { ...Typography.small, color: Colors.muted, textAlign: 'center' },
  timelineCard: { gap: 0 },
  timelineTitle: { ...Typography.h2, color: Colors.ink, marginBottom: Spacing.lg },
  timelineRow: { flexDirection: 'row', gap: Spacing.md, minHeight: 92 },
  timelineRail: { width: 36, alignItems: 'center' },
  timelineDot: { width: 34, height: 34, borderRadius: 12, backgroundColor: Colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  timelineDotDone: { backgroundColor: Colors.green },
  timelineLine: { width: 2, flex: 1, backgroundColor: Colors.border, marginVertical: 4 },
  timelineLineDone: { backgroundColor: Colors.green },
  timelineCopy: { flex: 1, paddingTop: 5 },
  timelineCopyCurrent: { padding: Spacing.md, paddingTop: Spacing.md, marginTop: -Spacing.sm, marginBottom: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.greenSoft },
  timelineTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  stepTitle: { ...Typography.bodyStrong, color: Colors.muted },
  stepTitleDone: { color: Colors.ink },
  stepDescription: { ...Typography.small, color: Colors.muted, marginTop: 3 },
  nextCard: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  nextIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: Colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  nextCopy: { flex: 1, gap: 3 },
  nextTitle: { ...Typography.bodyStrong, color: Colors.ink },
  nextText: { ...Typography.small, color: Colors.muted },
  successCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.greenSoft },
  successCopy: { flex: 1, gap: 3 },
  successTitle: { ...Typography.h3, color: Colors.greenDark },
  successText: { ...Typography.small, color: Colors.inkSoft },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  notFoundTitle: { ...Typography.h2, color: Colors.ink },
});
