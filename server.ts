import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AiServiceError,
  generateAdCopy,
  generateCanvasTemplate,
  generateColorPalettes,
  generateDesignIdeas,
  isAiConfigured,
} from './server/aiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '1mb' }));

function validatePrompt(body: unknown): { prompt: string; formatName: string; width: number; height: number } {
  if (!body || typeof body !== 'object') {
    throw new AiServiceError('So‘rov ma’lumotlari yaroqsiz.', 400, 'BAD_REQUEST');
  }
  const obj = body as Record<string, unknown>;
  const prompt = typeof obj.prompt === 'string' ? obj.prompt.trim() : '';
  if (prompt.length < 3 || prompt.length > 800) {
    throw new AiServiceError(
      'Iltimos, kamida 3 ta va ko‘pi bilan 800 ta belgidan iborat tavsif kiriting.',
      400,
      'INVALID_PROMPT'
    );
  }
  const formatName =
    typeof obj.formatName === 'string' && obj.formatName.trim()
      ? obj.formatName.trim().slice(0, 64)
      : 'Instagram post';
  const rawW = Number(obj.width ?? 1080);
  const rawH = Number(obj.height ?? 1080);
  const width = Number.isFinite(rawW) ? Math.max(300, Math.min(4000, Math.round(rawW))) : 1080;
  const height = Number.isFinite(rawH) ? Math.max(300, Math.min(4000, Math.round(rawH))) : 1080;
  return { prompt, formatName, width, height };
}

app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: isAiConfigured(),
    model: isAiConfigured() ? 'Gemini 4' : null,
  });
});

app.post('/api/ai/ideas', async (req, res) => {
  try {
    const { prompt, formatName } = validatePrompt(req.body);
    const ideas = await generateDesignIdeas(prompt, formatName);
    res.json({ configured: true, data: ideas });
  } catch (err) {
    const status = err instanceof AiServiceError ? err.status : 500;
    const code = err instanceof AiServiceError ? err.code : 'INTERNAL_ERROR';
    const message = err instanceof Error ? err.message : 'Kutilmagan server xatoligi.';
    res.status(status).json({ configured: isAiConfigured(), code, error: message });
  }
});

app.post('/api/ai/palettes', async (req, res) => {
  try {
    const { prompt } = validatePrompt(req.body);
    const palettes = await generateColorPalettes(prompt);
    res.json({ configured: true, data: palettes });
  } catch (err) {
    const status = err instanceof AiServiceError ? err.status : 500;
    const code = err instanceof AiServiceError ? err.code : 'INTERNAL_ERROR';
    const message = err instanceof Error ? err.message : 'Kutilmagan server xatoligi.';
    res.status(status).json({ configured: isAiConfigured(), code, error: message });
  }
});

app.post('/api/ai/copy', async (req, res) => {
  try {
    const { prompt, formatName } = validatePrompt(req.body);
    const copy = await generateAdCopy(prompt, formatName);
    res.json({ configured: true, data: copy });
  } catch (err) {
    const status = err instanceof AiServiceError ? err.status : 500;
    const code = err instanceof AiServiceError ? err.code : 'INTERNAL_ERROR';
    const message = err instanceof Error ? err.message : 'Kutilmagan server xatoligi.';
    res.status(status).json({ configured: isAiConfigured(), code, error: message });
  }
});

app.post('/api/ai/template', async (req, res) => {
  try {
    const { prompt, width, height } = validatePrompt(req.body);
    const template = await generateCanvasTemplate(prompt, width, height);
    res.json({ configured: true, data: template });
  } catch (err) {
    const status = err instanceof AiServiceError ? err.status : 500;
    const code = err instanceof AiServiceError ? err.code : 'INTERNAL_ERROR';
    const message = err instanceof Error ? err.message : 'Kutilmagan server xatoligi.';
    res.status(status).json({ configured: isAiConfigured(), code, error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DesignLab server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
