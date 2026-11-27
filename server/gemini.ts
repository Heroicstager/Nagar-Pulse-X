import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  EvidenceAnalysisResult,
  ImageFileDiagnostics,
  IssueCategory,
} from '../src/types.ts';

const VALID_CATEGORIES: IssueCategory[] = [
  'drainage_blockage',
  'potholes_road_damage',
  'water_leakage',
  'garbage_accumulation',
  'waterlogging',
  'pedestrian_hazard',
];

function extractImageDiagnostics(
  base64Data: string,
  mimeType: string
): ImageFileDiagnostics {
  const buf = Buffer.from(base64Data, 'base64');
  const sizeKb = Math.max(1, Math.round(buf.length / 1024));
  const sha256Prefix = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
  let dimensionsLabel = 'Unknown dimensions';

  // PNG IHDR width/height at bytes 16..23
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    dimensionsLabel = `${w} × ${h} px`;
  } else if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    // Scan JPEG markers for SOF0 (0xC0) / SOF2 (0xC2)
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) break;
      const marker = buf[offset + 1];
      const segLen = buf.readUInt16BE(offset + 2);
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const h = buf.readUInt16BE(offset + 5);
        const w = buf.readUInt16BE(offset + 7);
        dimensionsLabel = `${w} × ${h} px`;
        break;
      }
      if (segLen < 2) break;
      offset += 2 + segLen;
    }
  } else if (
    buf.length >= 30 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    if (buf.subarray(12, 16).toString('ascii') === 'VP8X') {
      const w = 1 + buf.readUIntLE(24, 3);
      const h = 1 + buf.readUIntLE(27, 3);
      dimensionsLabel = `${w} × ${h} px`;
    }
  }

  return {
    format: mimeType.replace('image/', '').toUpperCase(),
    sizeKb,
    dimensionsLabel,
    sha256Prefix,
  };
}

function buildHonestFallbackResult(
  selectedCategory: IssueCategory,
  reason: string,
  diagnostics?: ImageFileDiagnostics
): EvidenceAnalysisResult {
  const cascadeByCategory: Record<IssueCategory, string> = {
    drainage_blockage:
      'If confirmed on site, blocked stormwater grates reduce intake capacity and can trigger surface waterlogging during >=25 mm/hr rain.',
    potholes_road_damage:
      'If confirmed on site, unsealed pavement craters retain water, soften granular sub-base, and elevate two-wheeler skid hazards.',
    waterlogging:
      'If confirmed on site, carriageway ponding disrupts kerbside transit lanes and threatens electrical feeder pillars.',
    water_leakage:
      'If confirmed on site, continuous pressurized seepage erodes road bedding fines and creates sub-surface voids.',
    garbage_accumulation:
      'If confirmed on site, uncollected street plastics are washed onto storm drain grates during the first rainfall spell.',
    pedestrian_hazard:
      'If confirmed on site, broken walkways displace pedestrians into active motor-vehicle lanes.',
  };

  return {
    aiClassificationActive: false,
    detectedCategory: null,
    userHintCategory: selectedCategory,
    confidence: null,
    severityEstimate: null,
    visualObservations: [
      diagnostics
        ? `Image integrity verified: ${diagnostics.format} (${diagnostics.dimensionsLabel}, ${diagnostics.sizeKb} KB, SHA-256 ${diagnostics.sha256Prefix}…).`
        : 'No binary image buffer supplied for pixel or header inspection.',
      'No automated computer-vision model executed; category and severity remain strictly unverified by AI.',
      'Human inspector confirmation is required before treating this photograph as verified field evidence.',
    ],
    cascadeTriggerRisk: cascadeByCategory[selectedCategory],
    limitations:
      'Fallback Mode Active: No neural vision inference was performed. Confidence and severity are intentionally withheld (N/A) rather than fabricated from your category hint.',
    method: 'transparent-fallback',
    modelLabel: 'Manual Verification Fallback (No Vision Model Active)',
    fallbackReason: reason,
    fileDiagnostics: diagnostics,
  };
}

function loadDemoAssetBase64(demoAssetPath: string): { mimeType: string; data: string } | null {
  const imagesRoot = path.resolve(process.cwd(), 'src', 'assets', 'images');
  const fileName = path.basename(demoAssetPath);
  const resolved = path.resolve(imagesRoot, fileName);
  if (!resolved.startsWith(imagesRoot + path.sep) || !fs.existsSync(resolved)) {
    return null;
  }
  const ext = path.extname(resolved).toLowerCase();
  const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  return {
    mimeType,
    data: fs.readFileSync(resolved).toString('base64'),
  };
}

export async function analyzeEvidenceImage(params: {
  imageBase64?: string;
  mimeType?: string;
  demoAssetPath?: string;
  selectedCategory: IssueCategory;
}): Promise<EvidenceAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  const modelId = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const hasUsableKey =
    typeof apiKey === 'string' &&
    apiKey.trim().length > 10 &&
    !apiKey.includes('MY_GEMINI_API_KEY');

  let payloadBase64 = params.imageBase64;
  let payloadMime = params.mimeType || 'image/jpeg';

  if (!payloadBase64 && params.demoAssetPath) {
    const loaded = loadDemoAssetBase64(params.demoAssetPath);
    if (loaded) {
      payloadBase64 = loaded.data;
      payloadMime = loaded.mimeType;
    }
  }

  const diagnostics = payloadBase64
    ? extractImageDiagnostics(payloadBase64, payloadMime)
    : undefined;

  if (!hasUsableKey) {
    return buildHonestFallbackResult(
      params.selectedCategory,
      'GEMINI_API_KEY is not configured in server secrets.',
      diagnostics
    );
  }

  if (!payloadBase64) {
    return buildHonestFallbackResult(
      params.selectedCategory,
      'No valid image payload provided.',
      diagnostics
    );
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `You are a civil and urban infrastructure field inspector analyzing a single street-level photograph for Nagar Pulse X.
Do NOT blindly agree with the user's suggested category hint if the pixels show a different defect or no infrastructure defect at all.
User-provided hint (treat skeptically): ${params.selectedCategory}.
Classify the primary visible infrastructure defect into one of:
drainage_blockage, potholes_road_damage, water_leakage, garbage_accumulation, waterlogging, pedestrian_hazard, or "unclear" if the image is blurry, dark, or unrelated to urban infrastructure.
Report conservative confidence (0.0 to 1.0), integer severity (1 to 5), 2-4 concrete visual observations grounded strictly in what is visible, immediate downstream cascade risk, and explicit limitations of single-frame visual analysis.`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: payloadMime,
              data: payloadBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedCategory: {
              type: Type.STRING,
              description:
                'One of: drainage_blockage, potholes_road_damage, water_leakage, garbage_accumulation, waterlogging, pedestrian_hazard, or unclear',
            },
            confidence: {
              type: Type.NUMBER,
              description: 'Calibrated model confidence between 0.0 and 1.0',
            },
            severityEstimate: {
              type: Type.INTEGER,
              description: 'Integer severity rating from 1 to 5',
            },
            visualObservations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 4 concrete visual observations directly visible in the image',
            },
            cascadeTriggerRisk: {
              type: Type.STRING,
              description: '1 to 2 sentences explaining the immediate downstream failure risk',
            },
            limitations: {
              type: Type.STRING,
              description: 'Honest limitations of single-frame visual inspection',
            },
          },
          required: [
            'detectedCategory',
            'confidence',
            'severityEstimate',
            'visualObservations',
            'cascadeTriggerRisk',
            'limitations',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = JSON.parse(rawText) as {
      detectedCategory?: string;
      confidence?: number;
      severityEstimate?: number;
      visualObservations?: string[];
      cascadeTriggerRisk?: string;
      limitations?: string;
    };

    const isKnownCategory = VALID_CATEGORIES.includes(
      parsed.detectedCategory as IssueCategory
    );

    return {
      aiClassificationActive: true,
      detectedCategory: isKnownCategory
        ? (parsed.detectedCategory as IssueCategory)
        : null,
      userHintCategory: params.selectedCategory,
      confidence: Math.min(0.98, Math.max(0.05, Number(parsed.confidence ?? 0.5))),
      severityEstimate: isKnownCategory
        ? Math.min(5, Math.max(1, Math.round(Number(parsed.severityEstimate ?? 3))))
        : null,
      visualObservations:
        Array.isArray(parsed.visualObservations) && parsed.visualObservations.length > 0
          ? parsed.visualObservations.slice(0, 5)
          : ['Visual features reviewed by Gemini multimodal classifier.'],
      cascadeTriggerRisk:
        parsed.cascadeTriggerRisk ||
        'Downstream infrastructure impact depends on local drainage capacity and rainfall intensity.',
      limitations:
        parsed.limitations ||
        'Single-photograph assessment cannot measure subsurface pipe siltation, water depth below surface reflection, or load-bearing sub-base integrity.',
      method: modelId,
      modelLabel: `${modelId} Vision Inference`,
      fileDiagnostics: diagnostics,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream inference error';
    return buildHonestFallbackResult(
      params.selectedCategory,
      `Gemini vision call failed safely: ${message}`,
      diagnostics
    );
  }
}
