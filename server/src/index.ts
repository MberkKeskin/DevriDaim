import 'dotenv/config';

import cors from 'cors';
import express from 'express';
import OpenAI from 'openai';
import { z } from 'zod';

const app = express();
const port = Number(process.env.PORT || 8787);
const model = process.env.OPENAI_MODEL || 'gpt-5.6-luna';
const apiKey = process.env.OPENAI_API_KEY?.trim();
const openai = apiKey ? new OpenAI({ apiKey }) : null;
const detectionApiUrl = process.env.DETECTION_API_URL?.trim().replace(/\/$/, '');
const detectionTimeoutMs = Number(process.env.DETECTION_TIMEOUT_MS || 20_000);

const wasteKeys = [
  'plastic_bottle',
  'aluminum_can',
  'glass',
  'paper',
  'organic',
  'battery',
] as const;

const analysisOutputSchema = z.object({
  wasteKey: z.enum(wasteKeys),
  confidence: z.number().min(0).max(1),
  explanation: z.string().min(10).max(260),
});

const analyzeBodySchema = z.object({
  imageBase64: z.string().min(100).max(10_000_000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
});

const detectionOutputSchema = z.object({
  detections: z
    .array(
      z.object({
        wasteKey: z.enum(wasteKeys),
        confidence: z.number().min(0).max(1),
        box: z.object({
          x: z.number().min(0).max(1),
          y: z.number().min(0).max(1),
          width: z.number().positive().max(1),
          height: z.number().positive().max(1),
        }),
      }),
    )
    .max(20),
  imageWidth: z.number().int().positive(),
  imageHeight: z.number().int().positive(),
  latencyMs: z.number().int().nonnegative(),
  model: z.object({
    name: z.string().min(1).max(80),
    version: z.string().min(1).max(80),
    backend: z.string().min(1).max(40),
    inputSize: z.number().int().positive(),
  }),
});

const chatBodySchema = z.object({
  message: z.string().trim().min(1).max(500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(800),
      }),
    )
    .max(8)
    .default([]),
});

app.disable('x-powered-by');
app.use(cors({ origin: true, methods: ['GET', 'POST'] }));
app.use(express.json({ limit: '12mb' }));

app.get('/health', (_request, response) => {
  response.json({
    ok: true,
    aiConfigured: Boolean(openai),
    model: openai ? model : null,
    detectorConfigured: Boolean(detectionApiUrl),
    detectorUrl: detectionApiUrl ? 'configured' : null,
    imageStorage: 'disabled',
  });
});

async function callDetector(image: z.infer<typeof analyzeBodySchema>) {
  if (!detectionApiUrl) throw new Error('DETECTOR_NOT_CONFIGURED');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), detectionTimeoutMs);
  try {
    const upstream = await fetch(`${detectionApiUrl}/v1/detect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(image),
      signal: controller.signal,
    });
    if (!upstream.ok) throw new Error(`DETECTOR_HTTP_${upstream.status}`);
    return detectionOutputSchema.parse(await upstream.json());
  } finally {
    clearTimeout(timeout);
  }
}

app.post('/api/waste/detect', async (request, response) => {
  if (!detectionApiUrl) {
    response.status(503).json({ error: 'DETECTOR_NOT_CONFIGURED' });
    return;
  }

  const parsed = analyzeBodySchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: 'INVALID_IMAGE_INPUT' });
    return;
  }

  try {
    response.json(await callDetector(parsed.data));
  } catch (error) {
    console.error('waste_detection_failed', error instanceof Error ? error.message : 'UnknownError');
    response.status(502).json({ error: 'OBJECT_DETECTION_FAILED' });
  }
});

app.post('/api/waste/analyze', async (request, response) => {
  if (!openai && !detectionApiUrl) {
    response.status(503).json({ error: 'AI_NOT_CONFIGURED' });
    return;
  }

  const parsed = analyzeBodySchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: 'INVALID_IMAGE_INPUT' });
    return;
  }

  try {
    if (detectionApiUrl) {
      const result = await callDetector(parsed.data);
      const primary = result.detections[0];
      if (!primary) {
        response.status(422).json({ error: 'NO_SUPPORTED_WASTE_DETECTED' });
        return;
      }
      response.json({
        wasteKey: primary.wasteKey,
        confidence: primary.confidence,
        explanation: `Özel nesne tespit modeli görüntüde ${result.detections.length} desteklenen atık nesnesi buldu; en güvenli kutu sonuç olarak seçildi.`,
      });
      return;
    }

    if (!openai) throw new Error('AI_NOT_CONFIGURED');
    const result = await openai.responses.create({
      model,
      store: false,
      reasoning: { effort: 'low' },
      text: { verbosity: 'low' },
      max_output_tokens: 300,
      instructions:
        'Sen Devridaim atık sınıflandırma servisinin görsel denetleyicisisin. Yalnız görüntüde en baskın tek atığı sınıflandır. JSON dışında hiçbir şey yazma. Kimlik, yüz, konum veya marka çıkarmaya çalışma.',
      input: [
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: `Şu sınıflardan tam birini seç: ${wasteKeys.join(', ')}. Çıktı şeması: {"wasteKey":"...","confidence":0.0,"explanation":"Türkçe, kısa ve gözlenebilir görsel gerekçe"}. Emin değilsen en yakın sınıfı seç ve güveni düşür.`,
            },
            {
              type: 'input_image',
              image_url: `data:${parsed.data.mimeType};base64,${parsed.data.imageBase64}`,
              detail: 'low',
            },
          ],
        },
      ],
    });

    const jsonMatch = result.output_text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('MODEL_JSON_MISSING');
    const analysis = analysisOutputSchema.parse(JSON.parse(jsonMatch[0]));
    response.json(analysis);
  } catch (error) {
    console.error('waste_analysis_failed', error instanceof Error ? error.name : 'UnknownError');
    response.status(502).json({ error: 'AI_ANALYSIS_FAILED' });
  }
});

app.post('/api/chat', async (request, response) => {
  if (!openai) {
    response.status(503).json({ error: 'AI_NOT_CONFIGURED' });
    return;
  }

  const parsed = chatBodySchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: 'INVALID_CHAT_INPUT' });
    return;
  }

  try {
    const result = await openai.responses.create({
      model,
      store: false,
      reasoning: { effort: 'low' },
      text: { verbosity: 'low' },
      max_output_tokens: 450,
      instructions:
        'Sen Devridaim mobil uygulamasının Türkçe atık ayrıştırma asistanısın. Kısa, sıcak ve uygulanabilir yanıt ver. Yerel belediye kuralının değişebileceğini gerektiğinde belirt. Tehlikeli atıkta güvenliği öne al. Çevresel sayılar için kesinlik iddiası kurma. Kullanıcıya utandırıcı veya suçlayıcı dil kullanma.',
      input: [
        ...parsed.data.history.map((item) => ({
          role: item.role,
          content: item.text,
        })),
        { role: 'user' as const, content: parsed.data.message },
      ],
    });

    response.json({ text: result.output_text.trim() });
  } catch (error) {
    console.error('chat_failed', error instanceof Error ? error.name : 'UnknownError');
    response.status(502).json({ error: 'AI_CHAT_FAILED' });
  }
});

app.use((_request, response) => {
  response.status(404).json({ error: 'NOT_FOUND' });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Devridaim AI server: http://0.0.0.0:${port}`);
  console.log(openai ? `AI mode: ${model}` : 'AI mode: disabled (mobile local demo fallback is available)');
});
