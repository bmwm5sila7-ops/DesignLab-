import { GoogleGenAI, Type } from '@google/genai';

export class AiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'AI_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function isAiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getClient(): GoogleGenAI {
  if (!isAiConfigured()) {
    throw new AiServiceError(
      'AI xizmati serverda faollashtirilmagan. GEMINI_API_KEY muhit o‘zgaruvchisini sozlang.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL_NAME = 'gemini-4-hydrogen';

function safeJsonParse<T>(raw: string | undefined, fallbackError: string): T {
  if (!raw || !raw.trim()) {
    throw new AiServiceError(fallbackError, 502, 'AI_EMPTY_RESPONSE');
  }
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    throw new AiServiceError(
      'AI javobini tahlil qilib bo‘lmadi. Qayta urinib ko‘ring.',
      502,
      'AI_INVALID_JSON'
    );
  }
}

function handleSdkError(err: unknown): never {
  if (err instanceof AiServiceError) {
    throw err;
  }
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    throw new AiServiceError(
      'AI API kaliti yaroqsiz yoki ruxsat etilmagan. Settings > Secrets bo‘limidan tekshiring.',
      403,
      'AI_AUTH_ERROR'
    );
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    throw new AiServiceError(
      'AI so‘rovlar limiti vaqtincha tugadi. Birozdan so‘ng qayta urinib ko‘ring.',
      429,
      'AI_RATE_LIMIT'
    );
  }
  throw new AiServiceError(
    `AI xizmati bilan bog‘lanishda xatolik: ${message}`,
    502,
    'AI_UPSTREAM_ERROR'
  );
}

export async function generateDesignIdeas(prompt: string, formatName: string) {
  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Foydalanuvchi so‘rovi: "${prompt}". Format: ${formatName}. Ushbu dizayn uchun 3 ta kreativ g‘oya taklif qil. Barcha matnlar o‘zbek tilida, amaliy va zamonaviy grafik dizayn tilida bo‘lsin.`,
      config: {
        systemInstruction:
          'Siz DesignLab studiyasining bosh grafik dizaynerisiz. Faqat aniq, foydali va amalga oshirish mumkin bo‘lgan vizual g‘oyalar bering.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              concept: { type: Type.STRING },
              visualDirection: { type: Type.STRING },
              layoutTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['title', 'concept', 'visualDirection', 'layoutTips'],
          },
        },
      },
    });
    return safeJsonParse(response.text, 'Dizayn g‘oyalari yaratilmadi.');
  } catch (err) {
    handleSdkError(err);
  }
}

export async function generateColorPalettes(prompt: string) {
  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Mavzu / kayfiyat: "${prompt}". Ushbu mavzu uchun 3 ta uyg‘un ranglar kombinatsiyasi (har birida 5 ta HEX kod) va gradient tavsiya qil. Izohlar o‘zbek tilida bo‘lsin.`,
      config: {
        systemInstruction:
          'Siz rang nazariyasi va brend identifikatsiya mutaxassisisiz. Barcha ranglar aniq 6 belgili HEX (#RRGGBB) formatida bo‘lsin.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              mood: { type: Type.STRING },
              colors: { type: Type.ARRAY, items: { type: Type.STRING } },
              roles: { type: Type.ARRAY, items: { type: Type.STRING } },
              gradientFrom: { type: Type.STRING },
              gradientTo: { type: Type.STRING },
            },
            required: ['name', 'mood', 'colors', 'roles', 'gradientFrom', 'gradientTo'],
          },
        },
      },
    });
    return safeJsonParse(response.text, 'Ranglar palitrasi yaratilmadi.');
  } catch (err) {
    handleSdkError(err);
  }
}

export async function generateAdCopy(prompt: string, formatName: string) {
  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Mavzu: "${prompt}". Format: ${formatName}. Reklama maketi uchun 3 ta kuchli sarlavha, qisqa izoh matni va chaqiriq (CTA) tugmasi matnini o‘zbek tilida yoz.`,
      config: {
        systemInstruction:
          'Siz tajribali kopirayter va reklama strategistasiz. Matnlar qisqa, ta’sirchan va banner/poster uchun mos bo‘lsin.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              subheadline: { type: Type.STRING },
              cta: { type: Type.STRING },
              tone: { type: Type.STRING },
            },
            required: ['headline', 'subheadline', 'cta', 'tone'],
          },
        },
      },
    });
    return safeJsonParse(response.text, 'Reklama matnlari yaratilmadi.');
  } catch (err) {
    handleSdkError(err);
  }
}

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;
function sanitizeHex(val: string | undefined, fallback: string): string {
  if (val && HEX_REGEX.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export async function generateCanvasTemplate(
  prompt: string,
  width: number,
  height: number
) {
  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Quyidagi so‘rov bo‘yicha to‘liq dizayn shabloni yarat: "${prompt}".
Artboard o‘lchami: kenglik=${width}px, balandlik=${height}px.
Elementlar (${width}x${height} maydon ichida chiroyli joylashgan 4–7 ta qatlam): fon shakllari, asosiy sarlavha, quyi matn, chaqiriq tugmasi shakli va matni, dekorativ chiziq.
Matnlar o‘zbek tilida bo‘lsin. Shriftlar faqat quyidagilardan tanlansin: "Outfit", "Plus Jakarta Sans", "Syne", "Playfair Display", "Bebas Neue", "Manrope", "JetBrains Mono".`,
      config: {
        systemInstruction:
          'Siz grafik maket arxitektorisiz. Barcha koordinatalar va o‘lchamlar artboard chegarasida mutanosib va o‘qishli bo‘lsin. Kontrast yuqori bo‘lsin.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            background: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                color: { type: Type.STRING },
                gradientFrom: { type: Type.STRING },
                gradientTo: { type: Type.STRING },
                gradientAngle: { type: Type.NUMBER },
              },
              required: ['type', 'color'],
            },
            elements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  name: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  width: { type: Type.NUMBER },
                  height: { type: Type.NUMBER },
                  rotation: { type: Type.NUMBER },
                  opacity: { type: Type.NUMBER },
                  borderRadius: { type: Type.NUMBER },
                  shape: { type: Type.STRING },
                  fillColor: { type: Type.STRING },
                  fillGradientTo: { type: Type.STRING },
                  text: { type: Type.STRING },
                  fontFamily: { type: Type.STRING },
                  fontSize: { type: Type.NUMBER },
                  fontWeight: { type: Type.NUMBER },
                  textAlign: { type: Type.STRING },
                  strokeColor: { type: Type.STRING },
                  strokeWidth: { type: Type.NUMBER },
                },
                required: ['type', 'name', 'x', 'y', 'width', 'height'],
              },
            },
          },
          required: ['name', 'background', 'elements'],
        },
      },
    });

    interface RawTemplate {
      name?: string;
      background?: {
        type?: string;
        color?: string;
        gradientFrom?: string;
        gradientTo?: string;
        gradientAngle?: number;
      };
      elements?: Array<{
        type?: string;
        name?: string;
        x?: number;
        y?: number;
        width?: number;
        height?: number;
        rotation?: number;
        opacity?: number;
        borderRadius?: number;
        shape?: string;
        fillColor?: string;
        fillGradientTo?: string;
        text?: string;
        fontFamily?: string;
        fontSize?: number;
        fontWeight?: number;
        textAlign?: string;
        strokeColor?: string;
        strokeWidth?: number;
      }>;
    }

    const raw = safeJsonParse<RawTemplate>(
      response.text,
      'AI dizayn shabloni yaratilmadi.'
    );

    const allowedFonts = new Set([
      'Outfit',
      'Plus Jakarta Sans',
      'Syne',
      'Playfair Display',
      'Bebas Neue',
      'Manrope',
      'JetBrains Mono',
    ]);
    const allowedShapes = new Set([
      'rectangle',
      'circle',
      'triangle',
      'star',
      'polygon',
      'pill',
    ]);

    const bgType =
      raw.background?.type === 'linear-gradient' ||
      raw.background?.type === 'radial-gradient'
        ? raw.background.type
        : 'linear-gradient';

    const safeElements = (raw.elements ?? []).slice(0, 14).map((el, idx) => {
      const elType =
        el.type === 'text' || el.type === 'shape' || el.type === 'line'
          ? el.type
          : 'shape';
      const w = clamp(Number(el.width ?? 220), 20, width * 1.4);
      const h = clamp(Number(el.height ?? 80), 8, height * 1.4);
      const x = clamp(Number(el.x ?? 40), -width * 0.3, width - 20);
      const y = clamp(Number(el.y ?? 40), -height * 0.3, height - 20);
      const fillColor = sanitizeHex(
        el.fillColor,
        elType === 'text' ? '#F8FAFC' : '#7C3AED'
      );
      const fillTo =
        el.fillGradientTo && HEX_REGEX.test(el.fillGradientTo.trim())
          ? el.fillGradientTo.trim()
          : undefined;

      return {
        id: `ai-el-${Date.now()}-${idx}`,
        type: elType,
        name: String(el.name || `Element ${idx + 1}`).slice(0, 48),
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(w),
        height: Math.round(h),
        rotation: clamp(Number(el.rotation ?? 0), -180, 180),
        opacity: clamp(Number(el.opacity ?? 1), 0.1, 1),
        visible: true,
        locked: false,
        borderRadius: clamp(Number(el.borderRadius ?? 0), 0, 200),
        shape:
          elType === 'shape'
            ? (allowedShapes.has(String(el.shape)) ? el.shape : 'rectangle')
            : undefined,
        fill:
          elType === 'line'
            ? undefined
            : {
                type: fillTo ? 'linear-gradient' : 'solid',
                color: fillColor,
                gradientFrom: fillColor,
                gradientTo: fillTo,
                gradientAngle: 135,
              },
        text: elType === 'text' ? String(el.text || 'Sarlavha').slice(0, 220) : undefined,
        fontFamily:
          elType === 'text'
            ? allowedFonts.has(String(el.fontFamily))
              ? el.fontFamily
              : 'Outfit'
            : undefined,
        fontSize:
          elType === 'text'
            ? clamp(Number(el.fontSize ?? 42), 14, 180)
            : undefined,
        fontWeight:
          elType === 'text'
            ? clamp(Number(el.fontWeight ?? 700), 400, 800)
            : undefined,
        lineHeight: 1.15,
        letterSpacing: 0,
        textAlign:
          el.textAlign === 'center' || el.textAlign === 'right'
            ? el.textAlign
            : 'left',
        strokeColor:
          elType === 'line'
            ? sanitizeHex(el.strokeColor, '#38BDF8')
            : undefined,
        strokeWidth:
          elType === 'line'
            ? clamp(Number(el.strokeWidth ?? 4), 1, 24)
            : undefined,
        lineVariant: elType === 'line' ? 'solid' : undefined,
      };
    });

    return {
      name: String(raw.name || 'AI Shablon').slice(0, 64),
      background: {
        type: bgType,
        color: sanitizeHex(raw.background?.color, '#0B0F1E'),
        gradientFrom: sanitizeHex(raw.background?.gradientFrom, '#0B0F1E'),
        gradientTo: sanitizeHex(raw.background?.gradientTo, '#1E1B4B'),
        gradientAngle: clamp(Number(raw.background?.gradientAngle ?? 135), 0, 360),
      },
      elements: safeElements,
    };
  } catch (err) {
    handleSdkError(err);
  }
}
