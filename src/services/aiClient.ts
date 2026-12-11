import type {
  AiCopyItem,
  AiGeneratedTemplate,
  AiIdeaItem,
  AiPaletteItem,
} from '../types/design';

export interface AiStatusResponse {
  configured: boolean;
  model: string | null;
}

async function postAi<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => ({}))) as {
    data?: T;
    error?: string;
    configured?: boolean;
  };
  if (!res.ok || !json.data) {
    throw new Error(
      json.error || 'AI serveridan javob olishda xatolik yuz berdi.'
    );
  }
  return json.data;
}

export async function fetchAiStatus(): Promise<AiStatusResponse> {
  const res = await fetch('/api/ai/status');
  if (!res.ok) {
    return { configured: false, model: null };
  }
  return (await res.json()) as AiStatusResponse;
}

export function requestAiIdeas(prompt: string, formatName: string) {
  return postAi<AiIdeaItem[]>('/api/ai/ideas', { prompt, formatName });
}

export function requestAiPalettes(prompt: string) {
  return postAi<AiPaletteItem[]>('/api/ai/palettes', { prompt });
}

export function requestAiCopy(prompt: string, formatName: string) {
  return postAi<AiCopyItem[]>('/api/ai/copy', { prompt, formatName });
}

export function requestAiTemplate(prompt: string, width: number, height: number) {
  return postAi<AiGeneratedTemplate>('/api/ai/template', { prompt, width, height });
}
