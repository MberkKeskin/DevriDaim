import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import {
  ActionButton,
  AppHeader,
  AppScreen,
  Card,
  Pill,
  type IconName,
} from '@/components/ui';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { analyzeWasteImage, isRemoteAiConfigured, NoSupportedWasteError } from '@/services/ai';

export default function ScanScreen() {
  const { setDraftScan } = useApp();
  const [analyzing, setAnalyzing] = useState(false);

  const handleAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    setAnalyzing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const analysis = await analyzeWasteImage({
        base64: asset.base64,
        mimeType: asset.mimeType,
        fileName: asset.fileName,
      });
      setDraftScan({
        imageUri: asset.uri,
        imageWidth: asset.width,
        imageHeight: asset.height,
        analysis,
      });
      router.push('/scan-result');
    } catch (error) {
      Alert.alert(
        error instanceof NoSupportedWasteError ? 'Desteklenen atık bulunamadı' : 'Analiz tamamlanamadı',
        error instanceof NoSupportedWasteError
          ? 'Plastik şişe, alüminyum kutu, cam, kâğıt-karton, organik atık veya pili daha yakından ve aydınlıkta göster.'
          : 'Model servisini kontrol edip fotoğrafı yeniden çekebilir veya galeriden başka bir görsel seçebilirsin.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Kamera izni gerekli',
        'Atık fotoğrafı çekebilmek için cihaz ayarlarından kamera izni vermelisin.',
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.62,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) await handleAsset(result.assets[0]);
  };

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.62,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) await handleAsset(result.assets[0]);
  };

  return (
    <AppScreen>
      <AppHeader
        title="Atığını tanı"
        subtitle="Fotoğraftan tür, etki ve doğru yönlendirme"
        right={
          <Pill
            label={isRemoteAiConfigured ? 'AI bağlı' : 'Sunum modu'}
            icon={isRemoteAiConfigured ? 'sparkles' : 'shield-checkmark-outline'}
            color={isRemoteAiConfigured ? Colors.purple : Colors.greenDark}
            backgroundColor={isRemoteAiConfigured ? Colors.purpleSoft : Colors.greenSoft}
          />
        }
      />

      <View style={styles.captureCard}>
        <View style={styles.cornerOne} />
        <View style={styles.cornerTwo} />
        <View style={styles.cornerThree} />
        <View style={styles.cornerFour} />
        <View style={styles.captureIcon}>
          <Ionicons name="scan-outline" size={50} color={Colors.greenDark} />
        </View>
        <Text style={styles.captureTitle}>
          {analyzing ? 'Atık analiz ediliyor…' : 'Atığı çerçevenin ortasına getir'}
        </Text>
        <Text style={styles.captureText}>
          Tek bir atık, aydınlık ortam ve görünür malzeme etiketi daha iyi sonuç verir.
        </Text>
        {analyzing && (
          <View style={styles.analysisSteps}>
            <AnalysisStep icon="image-outline" label="Görüntü hazırlanıyor" active />
            <AnalysisStep icon="sparkles-outline" label="Malzeme eşleştiriliyor" active />
            <AnalysisStep icon="analytics-outline" label="Etki profili getiriliyor" />
          </View>
        )}
      </View>

      <View style={styles.buttonRow}>
        <ActionButton
          label="Fotoğraf çek"
          icon="camera"
          onPress={() => void takePhoto()}
          loading={analyzing}
          style={styles.button}
        />
        <ActionButton
          label="Galeriden seç"
          icon="images-outline"
          variant="ghost"
          onPress={() => void pickPhoto()}
          disabled={analyzing}
          style={styles.button}
        />
      </View>

      <ActionButton
        label="Canlı nesne tespiti"
        icon="scan-circle-outline"
        variant="ghost"
        onPress={() => router.push('/live-detection')}
        disabled={analyzing}
      />

      <Card style={styles.infoCard}>
        <View style={styles.infoIcon}>
          <Ionicons name="shield-checkmark" size={25} color={Colors.greenDark} />
        </View>
        <View style={styles.infoCopy}>
          <Text style={styles.infoTitle}>Gizlilik odaklı akış</Text>
          <Text style={styles.infoText}>
            Fotoğraf yalnız analiz isteği sırasında şifreli bağlantıyla işlenir ve model
            servisinde kalıcı olarak saklanmaz.
          </Text>
        </View>
      </Card>

      <View style={styles.tipsGroup}>
        <Text style={styles.tipsTitle}>İyi bir sonuç için</Text>
        <View style={styles.tipsGrid}>
          <Tip icon="sunny-outline" title="Aydınlık" text="Gölgeyi azalt" />
          <Tip icon="contract-outline" title="Yakın çekim" text="Atığı net göster" />
          <Tip icon="layers-outline" title="Tek nesne" text="Arka planı sade tut" />
        </View>
      </View>
    </AppScreen>
  );
}

function AnalysisStep({ icon, label, active }: { icon: IconName; label: string; active?: boolean }) {
  return (
    <View style={styles.analysisStep}>
      <Ionicons name={active ? 'checkmark-circle' : icon} size={17} color={active ? Colors.green : Colors.muted} />
      <Text style={[styles.analysisLabel, active && styles.analysisLabelActive]}>{label}</Text>
    </View>
  );
}

function Tip({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <View style={styles.tip}>
      <View style={styles.tipIcon}>
        <Ionicons name={icon} size={21} color={Colors.greenDark} />
      </View>
      <Text style={styles.tipTitle}>{title}</Text>
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

const cornerBase = {
  position: 'absolute' as const,
  width: 42,
  height: 42,
  borderColor: Colors.green,
};

const styles = StyleSheet.create({
  captureCard: {
    minHeight: 370,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#A8C3B1',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
    overflow: 'hidden',
  },
  captureIcon: {
    width: 104,
    height: 104,
    borderRadius: 34,
    backgroundColor: Colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  captureTitle: { ...Typography.h2, color: Colors.ink, textAlign: 'center' },
  captureText: { ...Typography.body, color: Colors.muted, textAlign: 'center', maxWidth: 300 },
  cornerOne: { ...cornerBase, left: 18, top: 18, borderLeftWidth: 3, borderTopWidth: 3 },
  cornerTwo: { ...cornerBase, right: 18, top: 18, borderRightWidth: 3, borderTopWidth: 3 },
  cornerThree: { ...cornerBase, left: 18, bottom: 18, borderLeftWidth: 3, borderBottomWidth: 3 },
  cornerFour: { ...cornerBase, right: 18, bottom: 18, borderRightWidth: 3, borderBottomWidth: 3 },
  analysisSteps: { width: '100%', gap: Spacing.sm, marginTop: Spacing.md },
  analysisStep: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  analysisLabel: { ...Typography.small, color: Colors.muted },
  analysisLabelActive: { color: Colors.ink, fontWeight: '600' },
  buttonRow: { flexDirection: 'row', gap: Spacing.md },
  button: { flex: 1 },
  infoCard: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  infoIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: Colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCopy: { flex: 1, gap: 4 },
  infoTitle: { ...Typography.bodyStrong, color: Colors.ink },
  infoText: { ...Typography.small, color: Colors.muted },
  tipsGroup: { gap: Spacing.md },
  tipsTitle: { ...Typography.h3, color: Colors.ink },
  tipsGrid: { flexDirection: 'row', gap: Spacing.sm },
  tip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  tipIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: Colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tipTitle: { ...Typography.label, color: Colors.ink },
  tipText: { fontSize: 11, lineHeight: 15, color: Colors.muted, textAlign: 'center' },
});
