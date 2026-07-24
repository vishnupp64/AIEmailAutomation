import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';

async function request<T>(path: string, body: object): Promise<T> {
  try {
    const response = await fetch(`${env.OLLAMA_URL}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!response.ok) throw new Error(await response.text());
    return await response.json() as T;
  } catch (error) { throw new AppError(503, `Ollama unavailable: ${error instanceof Error ? error.         message : 'unknown error'}`); }
}
export const ollamaService = {
  async generate(prompt: string, system = 'You are a concise, professional customer support assistant. Never invent order facts.') {
    const result = await request<{ response: string }>('/api/generate', { model: env.OLLAMA_CHAT_MODEL, system, prompt, stream: false, options: { temperature: 0.3 } });
    return result.response.trim();
  },
  async embed(text: string) {
    const result = await request<{ embeddings?: number[][]; embedding?: number[] }>('/api/embed', { model: env.OLLAMA_EMBED_MODEL, input: text });
    return result.embeddings?.[0] ?? result.embedding ?? [];
  }
};
