import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionButton, AppScreen, Card, IconButton, Pill, ProgressBar, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAdminWorkflow, type PhotoVerification, type VerificationStatus } from '@/context/AdminWorkflowContext';
import { wasteCatalog, wasteKeys } from '@/data/wasteCatalog';
import type { WasteKey } from '@/types';

const statusMeta: Record<VerificationStatus, { label: string; color: string; soft: string; icon: IconName }> = {
  pending: { label: 'İnceleme bekliyor', color: Colors.amber, soft: Colors.amberSoft, icon: 'time-outline' },
  approved: { label: 'AI sonucu onaylandı', color: Colors.green, soft: Colors.greenSoft, icon: 'checkmark-circle' },
  corrected: { label: 'Etiket düzeltildi', color: Colors.blue, soft: Colors.blueSoft, icon: 'create-outline' },
  rejected: { label: 'Kayıt reddedildi', color: Colors.red, soft: Colors.redSoft, icon: 'close-circle' },
};

export default function PhotoVerificationsScreen() {
  const { verifications, pendingVerificationCount, modelFeedbackCount, reviewVerification } = useAdminWorkflow();
  const [selections, setSelections] = useState<Record<string, WasteKey>>({});
  const ordered = useMemo(
    () => [...verifications].sort((left, right) => Number(left.status !== 'pending') - Number(right.status !== 'pending')),
    [verifications],
  );

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.navRow}>
        <IconButton icon="arrow-back" label="Operasyona dön" onPress={() => router.back()} />
        <Pill
          label={`${pendingVerificationCount} bekleyen`}
          icon="camera-outline"
          color={pendingVerificationCount ? Colors.amber : Colors.green}
          backgroundColor={pendingVerificationCount ? Colors.amberSoft : Colors.greenSoft}
        />
      </View>

      <View style={styles.hero}>
        <View style={styles.heroIcon}><Ionicons name="git-merge-outline" size={28} color={Colors.navy} /></View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroEyebrow}>İNSAN DENETİMLİ ÖĞRENME</Text>
          <Text style={styles.heroTitle}>AI kararını doğrula, modeli sahadan besle</Text>
          <Text style={styles.heroText}>
            Düşük güvenli veya kullanıcı tarafından itiraz edilen sonuçlar yönetici kontrolüne düşer. Onay ve düzeltmeler yeni model sürümü için etiketli örnek olur.
          </Text>
        </View>
        <View style={styles.feedbackCounter}>
          <Text style={styles.feedbackValue}>{modelFeedbackCount}</Text>
          <Text style={styles.feedbackLabel}>doğrulanmış model geri bildirimi</Text>
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle title="Doğrulama kuyruğu" />
        {ordered.length ? ordered.map((item) => (
          <VerificationCard
            key={item.id}
            item={item}
            selectedKey={selections[item.id] ?? item.predictedWasteKey}
            onSelect={(key) => setSelections((current) => ({ ...current, [item.id]: key }))}
            onApprove={(key) => reviewVerification(item.id, key)}
            onReject={() => reviewVerification(item.id, null)}
          />
        )) : (
          <Card style={styles.emptyCard}>
            <Ionicons name="checkmark-done-circle-outline" size={46} color={Colors.green} />
            <Text style={styles.emptyTitle}>İncelenecek kayıt yok</Text>
            <Text style={styles.emptyText}>Düşük güvenli saha fotoğrafları geldiğinde bu kuyrukta görünecek.</Text>
          </Card>
        )}
      </View>

      <Card style={styles.auditCard}>
        <Ionicons name="shield-checkmark-outline" size={23} color={Colors.purple} />
        <View style={styles.auditCopy}>
          <Text style={styles.auditTitle}>Denetlenebilir AI</Text>
          <Text style={styles.auditText}>Her yönetici kararı, model sürümü ve güven değeriyle birlikte tutulur. Bu MVP’de kayıtlar cihazda saklanır; üretimde sunucu denetim günlüğüne yazılır.</Text>
        </View>
      </Card>
    </AppScreen>
  );
}

function VerificationCard({
  item,
  selectedKey,
  onSelect,
  onApprove,
  onReject,
}: {
  item: PhotoVerification;
  selectedKey: WasteKey;
  onSelect: (key: WasteKey) => void;
  onApprove: (key: WasteKey) => void;
  onReject: () => void;
}) {
  const predicted = wasteCatalog[item.predictedWasteKey];
  const selected = wasteCatalog[selectedKey];
  const meta = statusMeta[item.status];
  const confidenceColor = item.confidence >= 0.8 ? Colors.green : item.confidence >= 0.65 ? Colors.amber : Colors.red;

  return (
    <Card style={styles.recordCard}>
      <View style={styles.recordTop}>
        <View style={[styles.photoPreview, { backgroundColor: predicted.softColor }]}>
          <View style={styles.photoTarget}><Ionicons name={predicted.icon as IconName} size={38} color={predicted.color} /></View>
          <View style={styles.photoBadge}><Ionicons name="camera" size={13} color={Colors.white} /><Text style={styles.photoBadgeText}>SAHA</Text></View>
        </View>
        <View style={styles.recordCopy}>
          <Pill label={meta.label} icon={meta.icon} color={meta.color} backgroundColor={meta.soft} />
          <Text style={styles.sceneLabel}>{item.sceneLabel}</Text>
          <Text style={styles.recordMeta}>{item.submittedBy} • {item.submittedAt}</Text>
          <Text style={styles.recordLocation}>{item.location}</Text>
        </View>
      </View>

      <View style={styles.aiResult}>
        <View style={styles.aiResultTop}>
          <View style={styles.aiLabel}><Ionicons name="sparkles" size={16} color={Colors.purple} /><Text style={styles.aiLabelText}>AI önerisi: {predicted.shortName}</Text></View>
          <Text style={[styles.confidenceText, { color: confidenceColor }]}>%{Math.round(item.confidence * 100)} güven</Text>
        </View>
        <ProgressBar value={item.confidence} color={confidenceColor} height={7} />
        <Text style={styles.explanation}>{item.explanation}</Text>
      </View>

      {item.status === 'pending' ? (
        <>
          <Text style={styles.chooseLabel}>Doğru etiketi seç</Text>
          <View style={styles.categoryGrid}>
            {wasteKeys.map((key) => {
              const profile = wasteCatalog[key];
              const active = selectedKey === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => onSelect(key)}
                  style={[styles.categoryChip, active && { borderColor: profile.color, backgroundColor: profile.softColor }]}
                >
                  <Ionicons name={profile.icon as IconName} size={16} color={profile.color} />
                  <Text style={[styles.categoryText, active && { color: profile.color }]}>{profile.shortName}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.actionRow}>
            <ActionButton label="Reddet" icon="close" variant="danger" onPress={onReject} style={styles.actionButton} />
            <ActionButton
              label={selectedKey === item.predictedWasteKey ? 'Onayla' : 'Düzelt ve öğren'}
              icon={selectedKey === item.predictedWasteKey ? 'checkmark' : 'git-commit-outline'}
              onPress={() => onApprove(selectedKey)}
              style={styles.actionButton}
            />
          </View>
        </>
      ) : (
        <View style={[styles.reviewResult, { backgroundColor: meta.soft }]}>
          <Ionicons name={meta.icon} size={20} color={meta.color} />
          <Text style={[styles.reviewResultText, { color: meta.color }]}>
            {item.status === 'rejected' ? 'Bu kayıt eğitim havuzuna alınmadı.' : `Etiketli örnek: ${wasteCatalog[item.reviewedWasteKey ?? item.predictedWasteKey].name}`}
          </Text>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 48 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hero: { borderRadius: Radius.xl, padding: Spacing.xl, gap: Spacing.md, backgroundColor: '#332E59' },
  heroIcon: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.lime },
  heroCopy: { gap: 5 },
  heroEyebrow: { ...Typography.label, color: '#C6C0EA', letterSpacing: 0.9 },
  heroTitle: { ...Typography.h1, color: Colors.white },
  heroText: { ...Typography.small, color: '#D8D3F0' },
  feedbackCounter: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: 'rgba(255,255,255,0.1)' },
  feedbackValue: { fontSize: 26, lineHeight: 31, fontWeight: '900', color: Colors.lime },
  feedbackLabel: { ...Typography.small, color: Colors.white, flex: 1 },
  section: { gap: Spacing.md },
  recordCard: { gap: Spacing.md, padding: Spacing.md },
  recordTop: { flexDirection: 'row', gap: Spacing.md },
  photoPreview: { width: 102, minHeight: 116, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photoTarget: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255,255,255,0.72)', alignItems: 'center', justifyContent: 'center' },
  photoBadge: { position: 'absolute', left: 7, bottom: 7, flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 4, backgroundColor: Colors.overlay },
  photoBadgeText: { fontSize: 8, color: Colors.white, fontWeight: '900' },
  recordCopy: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 4 },
  sceneLabel: { ...Typography.bodyStrong, color: Colors.ink },
  recordMeta: { ...Typography.small, color: Colors.inkSoft },
  recordLocation: { fontSize: 11, lineHeight: 15, color: Colors.muted, fontWeight: '700' },
  aiResult: { borderRadius: Radius.md, padding: Spacing.md, gap: Spacing.sm, backgroundColor: Colors.purpleSoft },
  aiResultTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  aiLabel: { flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 },
  aiLabelText: { ...Typography.label, color: Colors.purple },
  confidenceText: { ...Typography.label },
  explanation: { ...Typography.small, color: Colors.inkSoft },
  chooseLabel: { ...Typography.label, color: Colors.ink },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: Colors.surface },
  categoryText: { fontSize: 10, lineHeight: 13, fontWeight: '800', color: Colors.inkSoft },
  actionRow: { flexDirection: 'row', gap: Spacing.sm },
  actionButton: { flex: 1 },
  reviewResult: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md },
  reviewResultText: { ...Typography.small, fontWeight: '700', flex: 1 },
  emptyCard: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl },
  emptyTitle: { ...Typography.h3, color: Colors.ink },
  emptyText: { ...Typography.small, color: Colors.muted, textAlign: 'center' },
  auditCard: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, backgroundColor: Colors.purpleSoft },
  auditCopy: { flex: 1, gap: 3 },
  auditTitle: { ...Typography.bodyStrong, color: Colors.ink },
  auditText: { ...Typography.small, color: Colors.inkSoft },
});
