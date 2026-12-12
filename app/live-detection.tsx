import { Ionicons } from '@expo/vector-icons';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DetectionOverlay } from '@/components/DetectionOverlay';
import { ActionButton, AppScreen, Card, IconButton, Pill } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { wasteCatalog } from '@/data/wasteCatalog';
import { detectWasteObjects, isObjectDetectionConfigured } from '@/services/ai';
import type { DraftScan, WasteAnalysis, WasteDetection, WasteDetectionResult } from '@/types';

const FRAME_INTERVAL_MS = 1_400;
const REQUIRED_CONSECUTIVE_FRAMES = 2;

function isSameTrackedObject(previous: WasteDetection, current: WasteDetection) {
  if (previous.wasteKey !== current.wasteKey) return false;
  const previousCenterX = previous.box.x + previous.box.width / 2;
  const previousCenterY = previous.box.y + previous.box.height / 2;
  const currentCenterX = current.box.x + current.box.width / 2;
  const currentCenterY = current.box.y + current.box.height / 2;
  return Math.hypot(previousCenterX - currentCenterX, previousCenterY - currentCenterY) <= 0.2;
}

function analysisFromResult(result: WasteDetectionResult): WasteAnalysis | null {
  const primary = result.detections[0];
  if (!primary) return null;
  return {
    wasteKey: primary.wasteKey,
    confidence: primary.confidence,
    explanation:
      result.detections.length === 1
        ? `Canlı taramada ${wasteCatalog[primary.wasteKey].name.toLocaleLowerCase('tr-TR')} konumlandırıldı.`
        : `Canlı taramada ${result.detections.length} desteklenen nesne konumlandırıldı; en güvenli kutu ana sonuç seçildi.`,
    serviceMode: 'remote-ai',
    detections: result.detections,
    model: result.model,
    latencyMs: result.latencyMs,
  };
}

export default function LiveDetectionScreen() {
  const { setDraftScan } = useApp();
  const cameraRef = useRef<CameraView | null>(null);
  const inFlightRef = useRef(false);
  const candidateRef = useRef<{ detection: WasteDetection; consecutiveFrames: number } | null>(
    null,
  );
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [running, setRunning] = useState(true);
  const [facing, setFacing] = useState<CameraType>('back');
  const [torch, setTorch] = useState(false);
  const [lastFrame, setLastFrame] = useState<DraftScan | null>(null);
  const [lastResult, setLastResult] = useState<WasteDetectionResult | null>(null);
  const [status, setStatus] = useState<
    'waiting' | 'analyzing' | 'confirming' | 'found' | 'empty' | 'error'
  >('waiting');

  useFocusEffect(
    useCallback(() => {
      return () => setRunning(false);
    }, []),
  );

  const captureFrame = useCallback(async () => {
    if (
      !cameraRef.current ||
      !cameraReady ||
      !permission?.granted ||
      !isObjectDetectionConfigured ||
      inFlightRef.current
    ) {
      return;
    }

    inFlightRef.current = true;
    setStatus('analyzing');
    try {
      const picture = await cameraRef.current.takePictureAsync({
        quality: 0.34,
        base64: true,
        exif: false,
        shutterSound: false,
        skipProcessing: false,
      });
      if (!picture?.base64) throw new Error('Kamera karesi alınamadı.');

      const result = await detectWasteObjects({
        base64: picture.base64,
        mimeType: 'image/jpeg',
        fileName: 'live-camera.jpg',
      });
      const analysis = analysisFromResult(result);
      const primary = result.detections[0];
      if (analysis && primary) {
        const previous = candidateRef.current;
        const consecutiveFrames =
          previous && isSameTrackedObject(previous.detection, primary)
            ? previous.consecutiveFrames + 1
            : 1;
        candidateRef.current = { detection: primary, consecutiveFrames };
        if (consecutiveFrames < REQUIRED_CONSECUTIVE_FRAMES) {
          setLastResult(null);
          setLastFrame(null);
          setStatus('confirming');
          return;
        }
        setLastResult(result);
        setLastFrame({
          imageUri: picture.uri,
          imageWidth: picture.width,
          imageHeight: picture.height,
          analysis,
        });
        setStatus('found');
      } else {
        candidateRef.current = null;
        setLastResult(null);
        setLastFrame(null);
        setStatus('empty');
      }
    } catch {
      candidateRef.current = null;
      setLastResult(null);
      setLastFrame(null);
      setStatus('error');
    } finally {
      inFlightRef.current = false;
    }
  }, [cameraReady, permission?.granted]);

  useEffect(() => {
    if (!running || !cameraReady || !permission?.granted || !isObjectDetectionConfigured) return;
    void captureFrame();
    const timer = setInterval(() => void captureFrame(), FRAME_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [cameraReady, captureFrame, permission?.granted, running]);

  const useLastFrame = () => {
    if (!lastFrame) return;
    setRunning(false);
    setDraftScan(lastFrame);
    router.replace('/scan-result');
  };

  if (!permission) return <AppScreen scroll={false} />;

  if (!permission.granted) {
    return (
      <AppScreen scroll={false} contentStyle={styles.permissionScreen}>
        <View style={styles.permissionIcon}>
          <Ionicons name="camera-outline" size={44} color={Colors.greenDark} />
        </View>
        <Text style={styles.permissionTitle}>Kamera izni gerekli</Text>
        <Text style={styles.permissionText}>
          Canlı nesne tespiti için kamera önizlemesine erişim vermelisin.
        </Text>
        <ActionButton label="Kamera izni ver" icon="camera" onPress={() => void requestPermission()} />
        <ActionButton label="Geri dön" variant="ghost" onPress={() => router.back()} />
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll={false} contentStyle={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="arrow-back" label="Geri" onPress={() => router.back()} />
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Canlı atık tarama</Text>
          <Text style={styles.headerSubtitle}>Çoklu nesne ve konum kutuları</Text>
        </View>
        <Pill
          label={running ? 'Canlı' : 'Duraklatıldı'}
          icon={running ? 'radio' : 'pause'}
          color={running ? Colors.greenDark : Colors.amber}
          backgroundColor={running ? Colors.greenSoft : Colors.amberSoft}
        />
      </View>

      {!isObjectDetectionConfigured ? (
        <Card style={styles.notConfigured}>
          <Ionicons name="server-outline" size={30} color={Colors.amber} />
          <Text style={styles.notConfiguredTitle}>Model endpoint’i yapılandırılmamış</Text>
          <Text style={styles.notConfiguredText}>
            Mobil uygulamada EXPO_PUBLIC_API_URL değerini Devridaim sunucusuna yönlendir.
          </Text>
        </Card>
      ) : (
        <View style={styles.cameraShell}>
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing={facing}
            enableTorch={torch}
            animateShutter={false}
            onCameraReady={() => setCameraReady(true)}
            onMountError={() => setStatus('error')}
          />
          {lastResult && (
            <DetectionOverlay
              detections={lastResult.detections}
              imageWidth={lastResult.imageWidth}
              imageHeight={lastResult.imageHeight}
              resizeMode="cover"
            />
          )}
          <View style={styles.guideFrame} />
          <View style={styles.cameraTopControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Flaşı aç veya kapat"
              style={styles.cameraControl}
              onPress={() => setTorch((value) => !value)}
            >
              <Ionicons name={torch ? 'flash' : 'flash-off'} size={21} color={Colors.white} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kamerayı çevir"
              style={styles.cameraControl}
              onPress={() => setFacing((value) => (value === 'back' ? 'front' : 'back'))}
            >
              <Ionicons name="camera-reverse" size={22} color={Colors.white} />
            </Pressable>
          </View>
          <View style={styles.cameraStatus}>
            <Ionicons
              name={status === 'found' ? 'checkmark-circle' : status === 'error' ? 'warning' : 'scan'}
              size={18}
              color={status === 'found' ? '#7BE7A8' : status === 'error' ? '#FF9A8C' : Colors.white}
            />
            <Text style={styles.cameraStatusText}>
              {{
                waiting: 'Kamera hazırlanıyor…',
                analyzing: 'Kare analiz ediliyor…',
                confirming: 'Nesne ikinci karede doğrulanıyor…',
                found: `${lastResult?.detections.length ?? 0} nesne bulundu • ${lastResult?.latencyMs ?? 0} ms`,
                empty: 'Desteklenen atık bulunamadı',
                error: 'Model servisine ulaşılamadı',
              }[status]}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.controls}>
        <Text style={styles.helperText}>
          Kamera yaklaşık her 1,4 saniyede bir kareyi sunucudaki modele gönderir. Etiket, aynı
          nesne iki ardışık karede doğrulanınca gösterilir; fotoğraf kalıcı olarak saklanmaz.
        </Text>
        <View style={styles.controlRow}>
          <ActionButton
            label={running ? 'Duraklat' : 'Devam et'}
            icon={running ? 'pause' : 'play'}
            variant="ghost"
            onPress={() => setRunning((value) => !value)}
            style={styles.controlButton}
          />
          <ActionButton
            label="Son kareyi kullan"
            icon="checkmark-circle"
            onPress={useLastFrame}
            disabled={!lastFrame}
            style={styles.controlButton}
          />
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md, gap: Spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerCopy: { flex: 1 },
  headerTitle: { ...Typography.h3, color: Colors.ink },
  headerSubtitle: { ...Typography.small, color: Colors.muted },
  cameraShell: {
    flex: 1,
    minHeight: 420,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: '#0A1612',
    ...Shadow,
  },
  guideFrame: {
    position: 'absolute',
    left: '12%',
    right: '12%',
    top: '19%',
    bottom: '19%',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.38)',
    borderRadius: Radius.xl,
  },
  cameraTopControls: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  cameraControl: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8,20,16,0.72)',
  },
  cameraStatus: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    minHeight: 44,
    borderRadius: 15,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(8,20,16,0.8)',
  },
  cameraStatusText: { ...Typography.small, color: Colors.white, flex: 1, fontWeight: '700' },
  controls: { gap: Spacing.sm },
  helperText: { ...Typography.small, color: Colors.muted, textAlign: 'center' },
  controlRow: { flexDirection: 'row', gap: Spacing.sm },
  controlButton: { flex: 1 },
  permissionScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  permissionIcon: {
    width: 88,
    height: 88,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.greenSoft,
  },
  permissionTitle: { ...Typography.h2, color: Colors.ink, textAlign: 'center' },
  permissionText: { ...Typography.body, color: Colors.muted, textAlign: 'center' },
  notConfigured: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md },
  notConfiguredTitle: { ...Typography.h3, color: Colors.ink, textAlign: 'center' },
  notConfiguredText: { ...Typography.body, color: Colors.muted, textAlign: 'center' },
});
