import { ollamaService } from '../ai/ollama.service.js';
import { vectorService } from '../vector/vector.service.js';
export const ragService = {
  async chat(userId: string, question: string) {
    const sources = await vectorService.search(userId, question);
    const context = sources.map((s, i) => `[${i + 1}] ${s.text}`).join('\n\n');
    const answer = await ollamaService.generate(`Use only the context when it contains the answer. If insufficient, say so.\n\nContext:\n${context || 'No relevant documents.'}\n\nQuestion: ${question}`);
    return { answer, sources: sources.map(s => s.metadata) };
  }
};
