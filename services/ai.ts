import { wasteCatalog, wasteKeys } from '@/data/wasteCatalog';
import type {
  ServiceMode,
  WasteAnalysis,
  WasteDetection,
  WasteDetectionResult,
  WasteKey,
} from '@/types';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 25_000;

type AnalyzeInput = {
  base64?: string | null;
  mimeType?: string | null;
  fileName?: string | null;
};

type AnalyzeApiResponse = {
  wasteKey: WasteKey;
  confidence: number;
  explanation: string;
};

type DetectApiResponse = WasteDetectionResult;

export type ChatHistoryItem = { role: 'user' | 'assistant'; text: string };

export const isRemoteAiConfigured = Boolean(API_URL);
export const isObjectDetectionConfigured = Boolean(API_URL);

export class NoSupportedWasteError extends Error {
  constructor() {
    super('Görüntüde desteklenen bir atık nesnesi bulunamadı.');
    this.name = 'NoSupportedWasteError';
  }
}

function withTimeout() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  return { controller, clear: () => clearTimeout(timeout) };
}

function isWasteKey(value: unknown): value is WasteKey {
  return typeof value === 'string' && wasteKeys.includes(value as WasteKey);
}

function isNormalizedNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}

function isDetection(value: unknown): value is WasteDetection {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<WasteDetection>;
  return (
    isWasteKey(item.wasteKey) &&
    isNormalizedNumber(item.confidence) &&
    Boolean(item.box) &&
    isNormalizedNumber(item.box?.x) &&
    isNormalizedNumber(item.box?.y) &&
    isNormalizedNumber(item.box?.width) &&
    isNormalizedNumber(item.box?.height) &&
    Number(item.box?.width) > 0 &&
    Number(item.box?.height) > 0
  );
}

function demoWasteKey(fileName?: string | null): WasteKey {
  const normalized = fileName?.toLocaleLowerCase('tr-TR') ?? '';
  if (/cam|glass|kavanoz/.test(normalized)) return 'glass';
  if (/kağıt|kagit|paper|karton/.test(normalized)) return 'paper';
  if (/pil|battery/.test(normalized)) return 'battery';
  if (/metal|can|kutu|alum/.test(normalized)) return 'aluminum_can';
  if (/organik|food|yemek|meyve/.test(normalized)) return 'organic';
  return 'plastic_bottle';
}

function buildDemoAnalysis(fileName?: string | null, mode: ServiceMode = 'demo'): WasteAnalysis {
  const wasteKey = demoWasteKey(fileName);
  return {
    wasteKey,
    confidence: mode === 'demo' ? 0.92 : 0.78,
    explanation:
      mode === 'demo'
        ? 'Sunum modu, görüntüyü örnek sınıflandırma akışıyla eşleştirdi. Sonucu kullanıcı doğrulayabilir.'
        : 'Yapay zekâ servisine ulaşılamadı; akış kesilmesin diye yerel demo tahmini gösterildi.',
    serviceMode: mode,
  };
}

export async function analyzeWasteImage(input: AnalyzeInput): Promise<WasteAnalysis> {
  if (!API_URL || !input.base64) {
    await new Promise((resolve) => setTimeout(resolve, 950));
    return buildDemoAnalysis(input.fileName);
  }

  try {
    const detectionResult = await detectWasteObjects(input);
    const primary = detectionResult.detections[0];
    if (!primary) throw new NoSupportedWasteError();
    const profile = wasteCatalog[primary.wasteKey];
    return {
      wasteKey: primary.wasteKey,
      confidence: primary.confidence,
      explanation:
        detectionResult.detections.length === 1
          ? `Özel nesne tespit modeli görüntüde ${profile.name.toLocaleLowerCase('tr-TR')} için bir konum kutusu buldu.`
          : `Özel nesne tespit modeli görüntüde ${detectionResult.detections.length} desteklenen nesne buldu; en güvenli kutu sonuç olarak seçildi.`,
      serviceMode: 'remote-ai',
      detections: detectionResult.detections,
      model: detectionResult.model,
      latencyMs: detectionResult.latencyMs,
    };
  } catch (error) {
    if (error instanceof NoSupportedWasteError) throw error;
  }

  const timeout = withTimeout();
  try {
    const response = await fetch(`${API_URL}/api/waste/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: input.base64,
        mimeType: input.mimeType || 'image/jpeg',
      }),
      signal: timeout.controller.signal,
    });

    if (!response.ok) throw new Error(`Analiz servisi ${response.status} döndürdü.`);
    const result = (await response.json()) as AnalyzeApiResponse;
    if (!isWasteKey(result.wasteKey)) throw new Error('Geçersiz atık sınıfı döndü.');

    return {
      wasteKey: result.wasteKey,
      confidence: Math.max(0, Math.min(1, Number(result.confidence) || 0)),
      explanation: result.explanation,
      serviceMode: 'remote-ai',
    };
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Görüntü analiz servisine ulaşılamadı: ${error.message}`
        : 'Görüntü analiz servisine ulaşılamadı.',
    );
  } finally {
    timeout.clear();
  }
}

export async function detectWasteObjects(input: AnalyzeInput): Promise<WasteDetectionResult> {
  if (!API_URL || !input.base64) throw new Error('Nesne tespiti için sunucu ve görüntü verisi gerekir.');

  const timeout = withTimeout();
  try {
    const response = await fetch(`${API_URL}/api/waste/detect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: input.base64,
        mimeType: input.mimeType || 'image/jpeg',
      }),
      signal: timeout.controller.signal,
    });
    if (!response.ok) throw new Error(`Nesne tespit servisi ${response.status} döndürdü.`);

    const result = (await response.json()) as DetectApiResponse;
    if (!Array.isArray(result.detections) || !result.detections.every(isDetection)) {
      throw new Error('Nesne tespit servisi geçersiz kutu verisi döndürdü.');
    }
    if (
      !Number.isFinite(result.imageWidth) ||
      result.imageWidth <= 0 ||
      !Number.isFinite(result.imageHeight) ||
      result.imageHeight <= 0 ||
      !result.model?.name
    ) {
      throw new Error('Nesne tespit servisi geçersiz görüntü meta verisi döndürdü.');
    }
    return {
      ...result,
      detections: [...result.detections].sort((a, b) => b.confidence - a.confidence),
    };
  } finally {
    timeout.clear();
  }
}

function localAssistantAnswer(message: string) {
  const normalized = message.toLocaleLowerCase('tr-TR');

  if (/pil|batarya/.test(normalized)) {
    return `${wasteCatalog.battery.warning} Kutupları bantlayıp haritadaki atık pil kabul eden noktayı seçebilirsin.`;
  }
  if (/cam|kavanoz/.test(normalized)) {
    return 'Cam şişeyi boşalt, kapağını ayır ve yeşil cam kumbarasına bırak. Ayna, porselen ve pencere camı aynı akışa girmez.';
  }
  if (/plastik|pet|şişe/.test(normalized)) {
    return 'PET şişeyi boşaltıp mümkünse ez. Sarı ambalaj kutusunu kullan; çok kirliyse kısa bir durulama sınıflandırma kalitesini artırır.';
  }
  if (/kağıt|kâğıt|karton/.test(normalized)) {
    return 'Kâğıt ve karton kuru, temiz olmalı. Yağlı pizza kutusunun temiz kapağını ayırabilir; kirli tabanı yerel kurala göre değerlendirebilirsin.';
  }
  if (/organik|yemek|kompost/.test(normalized)) {
    return 'Organik atığın ambalajını ayır, fazla sıvıyı süz ve kahverengi organik kutusuna ya da uygun kompost sistemine ver.';
  }
  if (/puan|ödül|seri|görev/.test(normalized)) {
    return 'Bir atığı tanımlayıp hazırlama, teslim ve doğrulama adımlarını tamamladığında puan kazanırsın. Günlük küçük adımlar serini korur.';
  }
  if (/yakın|harita|kutu|nokta/.test(normalized)) {
    return 'Noktalar sekmesinde doluluk durumunu ve kabul edilen atık türlerini görebilirsin. Dolu işaretli noktaya gitmeden alternatifini seç.';
  }
  return 'Atığın üzerindeki malzeme kodunu, temiz olup olmadığını ve hangi parçalarının ayrılabildiğini yazarsan sana adım adım doğru kutuyu söyleyebilirim.';
}

export async function askAssistant(
  message: string,
  history: ChatHistoryItem[],
): Promise<{ text: string; mode: 'remote-ai' | 'local-guide' }> {
  if (!API_URL) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { text: localAssistantAnswer(message), mode: 'local-guide' };
  }

  const timeout = withTimeout();
  try {
    const response = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history: history.slice(-8) }),
      signal: timeout.controller.signal,
    });
    if (!response.ok) throw new Error(`Sohbet servisi ${response.status} döndürdü.`);
    const result = (await response.json()) as { text?: string };
    if (!result.text?.trim()) throw new Error('Boş sohbet yanıtı.');
    return { text: result.text.trim(), mode: 'remote-ai' };
  } catch {
    return { text: localAssistantAnswer(message), mode: 'local-guide' };
  } finally {
    timeout.clear();
  }
}
