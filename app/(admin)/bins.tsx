import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { type ComponentProps, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PilotMap } from '@/components/PilotMap';
import { ActionButton, AppHeader, AppScreen, Card, Pill, ProgressBar, type IconName } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { statusLabels } from '@/data/bins';
import { wasteCatalog, wasteKeys } from '@/data/wasteCatalog';
import type { CollectionBin, WasteKey } from '@/types';

const statusPalette = {
  available: { color: Colors.green, soft: Colors.greenSoft },
  'near-full': { color: Colors.amber, soft: Colors.amberSoft },
  full: { color: Colors.red, soft: Colors.redSoft },
} as const;

type Coordinate = { latitude: number; longitude: number };

export default function AdminBinsScreen() {
  const { bins, addBin, updateBin, removeBin } = useApp();
  const [selectedId, setSelectedId] = useState(bins[0]?.id ?? '');
  const [draftCoordinate, setDraftCoordinate] = useState<Coordinate | null>(null);
  const [draftName, setDraftName] = useState('Yeni geri dönüşüm noktası');
  const [draftAddress, setDraftAddress] = useState('Ankara pilot bölgesi');
  const [draftFill, setDraftFill] = useState('20');
  const [draftAccepted, setDraftAccepted] = useState<WasteKey[]>(['plastic_bottle', 'paper']);

  const selected = useMemo(
    () => bins.find((bin) => bin.id === selectedId) ?? bins[0],
    [bins, selectedId],
  );

  useEffect(() => {
    if (selected && selected.id !== selectedId) setSelectedId(selected.id);
  }, [selected, selectedId]);

  const startAdding = (coordinate: Coordinate) => {
    setDraftCoordinate(coordinate);
    setDraftName('Yeni geri dönüşüm noktası');
    setDraftAddress('Ankara pilot bölgesi');
    setDraftFill('20');
    setDraftAccepted(['plastic_bottle', 'paper']);
  };

  const saveBin = () => {
    if (!draftCoordinate) return;
    if (!draftName.trim() || !draftAddress.trim()) {
      Alert.alert('Eksik bilgi', 'Nokta adı ve adres alanlarını doldurmalısın.');
      return;
    }
    if (!draftAccepted.length) {
      Alert.alert('Atık türü seç', 'Kutunun kabul ettiği en az bir atık türünü seçmelisin.');
      return;
    }
    const created = addBin({
      name: draftName.trim(),
      address: draftAddress.trim(),
      latitude: draftCoordinate.latitude,
      longitude: draftCoordinate.longitude,
      fillPercent: Number(draftFill) || 0,
      accepted: draftAccepted,
    });
    setSelectedId(created.id);
    setDraftCoordinate(null);
  };

  const confirmDelete = (bin: CollectionBin) => {
    if (Platform.OS === 'web') {
      removeBin(bin.id);
      return;
    }
    Alert.alert(
      'Toplama noktasını kaldır',
      `${bin.name} haritadan ve kullanıcı ekranlarından kaldırılacak.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Kaldır', style: 'destructive', onPress: () => removeBin(bin.id) },
      ],
    );
  };

  const toggleAccepted = (bin: CollectionBin, key: WasteKey) => {
    const accepted = bin.accepted.includes(key)
      ? bin.accepted.filter((item) => item !== key)
      : [...bin.accepted, key];
    if (!accepted.length) {
      Alert.alert('En az bir tür gerekli', 'Bir toplama noktası en az bir atık türü kabul etmelidir.');
      return;
    }
    updateBin(bin.id, { accepted });
  };

  const changeFill = (bin: CollectionBin, delta: number) => {
    updateBin(bin.id, { fillPercent: Math.max(0, Math.min(100, bin.fillPercent + delta)) });
  };

  return (
    <>
      <AppScreen>
        <AppHeader
          title="Kutu ve harita yönetimi"
          subtitle="Konum, doluluk ve kabul edilen malzemeler"
          right={<View style={styles.countBadge}><Text style={styles.countValue}>{bins.length}</Text><Text style={styles.countLabel}>NOKTA</Text></View>}
        />

        <View style={styles.instruction}>
          <View style={styles.instructionIcon}><Ionicons name="finger-print-outline" size={21} color={Colors.blue} /></View>
          <Text style={styles.instructionText}>
            {Platform.OS === 'web'
              ? 'Yeni nokta için aşağıdaki ekle düğmesini kullan. Telefonda haritada istediğin yere uzun basabilirsin.'
              : 'Yeni toplama noktası eklemek için haritada istediğin konuma uzun bas.'}
          </Text>
        </View>

        <View style={styles.mapCard}>
          <PilotMap
            bins={bins}
            selectedId={selected?.id ?? ''}
            onSelect={(bin) => setSelectedId(bin.id)}
            onLongPress={startAdding}
          />
          <View style={styles.adminLegend}><Ionicons name="shield-checkmark" size={15} color={Colors.blue} /><Text style={styles.adminLegendText}>Yönetim modu</Text></View>
        </View>

        <ActionButton
          label="Haritada yeni nokta ekle"
          icon="add-circle-outline"
          variant="secondary"
          onPress={() => startAdding({ latitude: 39.895, longitude: 32.812 })}
        />

        {selected ? (
          <Card style={styles.editorCard}>
            <View style={styles.editorHeader}>
              <View style={[styles.binIcon, { backgroundColor: statusPalette[selected.status].soft }]}>
                <FontAwesome5 name="recycle" size={22} color={statusPalette[selected.status].color} />
              </View>
              <View style={styles.editorCopy}>
                <Text style={styles.editorTitle}>{selected.name}</Text>
                <Text style={styles.editorAddress}>{selected.address}</Text>
              </View>
              <Pill label={statusLabels[selected.status]} color={statusPalette[selected.status].color} backgroundColor={statusPalette[selected.status].soft} />
            </View>

            <View style={styles.fillSection}>
              <View style={styles.fillHeading}>
                <View><Text style={styles.fieldTitle}>Doluluk yönetimi</Text><Text style={styles.fieldHint}>Durum doluluk oranına göre otomatik hesaplanır.</Text></View>
                <Text style={[styles.fillValue, { color: statusPalette[selected.status].color }]}>%{selected.fillPercent}</Text>
              </View>
              <ProgressBar value={selected.fillPercent / 100} color={statusPalette[selected.status].color} height={10} />
              <View style={styles.fillControls}>
                <StepButton label="−10" onPress={() => changeFill(selected, -10)} />
                <StepButton label="−5" onPress={() => changeFill(selected, -5)} />
                <StepButton label="+5" onPress={() => changeFill(selected, 5)} />
                <StepButton label="+10" onPress={() => changeFill(selected, 10)} />
              </View>
            </View>

            <View style={styles.materialSection}>
              <Text style={styles.fieldTitle}>Kabul edilen atıklar</Text>
              <Text style={styles.fieldHint}>Türlere dokunarak kutunun malzeme kapsamını güncelle.</Text>
              <View style={styles.materialGrid}>
                {wasteKeys.map((key) => {
                  const profile = wasteCatalog[key];
                  const active = selected.accepted.includes(key);
                  return (
                    <Pressable key={key} onPress={() => toggleAccepted(selected, key)} style={[styles.materialChip, active && { backgroundColor: profile.softColor, borderColor: profile.color }]}>
                      <Ionicons name={profile.icon as IconName} size={17} color={active ? profile.color : Colors.muted} />
                      <Text style={[styles.materialText, active && { color: profile.color }]}>{profile.shortName}</Text>
                      {active ? <Ionicons name="checkmark-circle" size={15} color={profile.color} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.coordinatesBox}>
              <Ionicons name="navigate-outline" size={17} color={Colors.muted} />
              <Text style={styles.coordinatesText}>{selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}</Text>
              <Text style={styles.updatedText}>{selected.updatedLabel}</Text>
            </View>

            <ActionButton label="Bu noktayı kaldır" icon="trash-outline" variant="danger" onPress={() => confirmDelete(selected)} />
          </Card>
        ) : (
          <Card><Text style={styles.emptyText}>Henüz toplama noktası yok. Haritadan ilk noktayı ekleyebilirsin.</Text></Card>
        )}
      </AppScreen>

      <Modal animationType="slide" onRequestClose={() => setDraftCoordinate(null)} transparent visible={!!draftCoordinate}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View><Text style={styles.modalTitle}>Yeni toplama noktası</Text><Text style={styles.modalSubtitle}>Konum haritadan seçildi; operasyon bilgilerini tamamla.</Text></View>
              <Pressable hitSlop={8} onPress={() => setDraftCoordinate(null)} style={styles.closeButton}><Ionicons name="close" size={21} color={Colors.ink} /></Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalContent}>
              <View style={styles.coordinatePill}><Ionicons name="location" size={16} color={Colors.blue} /><Text style={styles.coordinatePillText}>{draftCoordinate?.latitude.toFixed(5)}, {draftCoordinate?.longitude.toFixed(5)}</Text></View>
              <FormField label="Nokta adı" value={draftName} onChangeText={setDraftName} placeholder="Örn. Bahçelievler Cam Kumbarası" />
              <FormField label="Adres / bölge" value={draftAddress} onChangeText={setDraftAddress} placeholder="Mahalle ve kısa adres" />
              <FormField label="Başlangıç doluluğu (%)" value={draftFill} onChangeText={setDraftFill} placeholder="0-100" keyboardType="number-pad" />
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Kabul edilen atıklar</Text>
                <View style={styles.materialGrid}>
                  {wasteKeys.map((key) => {
                    const profile = wasteCatalog[key];
                    const active = draftAccepted.includes(key);
                    return <Pressable key={key} onPress={() => setDraftAccepted((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])} style={[styles.materialChip, active && { backgroundColor: profile.softColor, borderColor: profile.color }]}><Ionicons name={profile.icon as IconName} size={17} color={active ? profile.color : Colors.muted} /><Text style={[styles.materialText, active && { color: profile.color }]}>{profile.shortName}</Text></Pressable>;
                  })}
                </View>
              </View>
              <ActionButton label="Noktayı kaydet" icon="checkmark-circle-outline" onPress={saveBin} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

function StepButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}><Text style={styles.stepText}>{label}</Text></Pressable>;
}

function FormField({ label, ...props }: { label: string } & ComponentProps<typeof TextInput>) {
  return <View style={styles.formGroup}><Text style={styles.formLabel}>{label}</Text><TextInput {...props} placeholderTextColor={Colors.muted} style={styles.formInput} /></View>;
}

const styles = StyleSheet.create({
  countBadge: { minWidth: 55, alignItems: 'center', borderRadius: Radius.md, backgroundColor: Colors.blueSoft, paddingHorizontal: 9, paddingVertical: 6 },
  countValue: { ...Typography.h3, color: Colors.blue }, countLabel: { fontSize: 8, fontWeight: '900', color: Colors.blue, letterSpacing: 0.7 },
  instruction: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, backgroundColor: Colors.blueSoft },
  instructionIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  instructionText: { ...Typography.small, color: Colors.inkSoft, flex: 1 },
  mapCard: { height: 380, overflow: 'hidden', borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surfaceMuted },
  adminLegend: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: 'rgba(255,255,255,0.94)' },
  adminLegendText: { ...Typography.label, color: Colors.blue },
  editorCard: { gap: Spacing.lg }, editorHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  binIcon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  editorCopy: { flex: 1, minWidth: 0, gap: 2 }, editorTitle: { ...Typography.bodyStrong, color: Colors.ink }, editorAddress: { ...Typography.small, color: Colors.muted },
  fillSection: { gap: Spacing.sm }, fillHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  fieldTitle: { ...Typography.bodyStrong, color: Colors.ink }, fieldHint: { ...Typography.small, color: Colors.muted }, fillValue: { ...Typography.h2 },
  fillControls: { flexDirection: 'row', gap: Spacing.sm }, stepButton: { flex: 1, minHeight: 42, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surfaceMuted }, stepText: { ...Typography.label, color: Colors.ink },
  materialSection: { gap: Spacing.sm }, materialGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  materialChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: Colors.surface }, materialText: { ...Typography.label, color: Colors.muted },
  coordinatesBox: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, borderRadius: Radius.md, backgroundColor: Colors.surfaceMuted, padding: Spacing.md }, coordinatesText: { ...Typography.small, color: Colors.inkSoft }, updatedText: { ...Typography.small, color: Colors.muted, marginLeft: 'auto' }, emptyText: { ...Typography.body, color: Colors.muted, textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: Colors.overlay },
  modalSheet: { maxHeight: '90%', borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, backgroundColor: Colors.surface, paddingTop: Spacing.sm, ...Shadow }, modalHandle: { width: 42, height: 5, borderRadius: 3, alignSelf: 'center', backgroundColor: Colors.border },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg }, modalTitle: { ...Typography.h2, color: Colors.ink }, modalSubtitle: { ...Typography.small, color: Colors.muted, marginTop: 3, maxWidth: 300 }, closeButton: { width: 38, height: 38, marginLeft: 'auto', borderRadius: 12, backgroundColor: Colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  modalContent: { paddingHorizontal: Spacing.xl, paddingBottom: 36, gap: Spacing.lg }, coordinatePill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: Colors.blueSoft }, coordinatePillText: { ...Typography.label, color: Colors.blue },
  formGroup: { gap: 7 }, formLabel: { ...Typography.label, color: Colors.inkSoft }, formInput: { minHeight: 52, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.background, paddingHorizontal: Spacing.md, ...Typography.body, color: Colors.ink }, pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
});
