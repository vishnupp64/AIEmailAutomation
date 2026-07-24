import { ChromaClient } from 'chromadb';
import { env } from '../../config/env.js';
import { ollamaService } from '../ai/ollama.service.js';
const client = new ChromaClient({ path: env.CHROMA_URL });
const collectionFor = async (userId: string) => client.getOrCreateCollection({ name: `knowledge_${userId.replace(/[^a-zA-Z0-9_-]/g, '_')}` });
export const vectorService = {
  async add(userId: string, chunks: Array<{ id: string; text: string; metadata: Record<string, string | number> }>) {
    const embeddings = await Promise.all(chunks.map((chunk) => ollamaService.embed(chunk.text)));
    const collection = await collectionFor(userId);
    await collection.add({ ids: chunks.map(c => c.id), documents: chunks.map(c => c.text), metadatas: chunks.map(c => c.metadata), embeddings });
  },
  async search(userId: string, query: string, limit = 5) {
    const collection = await collectionFor(userId);
    const result = await collection.query({ queryEmbeddings: [await ollamaService.embed(query)], nResults: limit });
    return (result.documents[0] ?? []).map((text, index) => ({ text: text ?? '', metadata: result.metadatas[0]?.[index], distance: result.distances?.[0]?.[index] }));
  },
  async removeDocument(userId: string, documentId: string) { const collection = await collectionFor(userId); await collection.delete({ where: { documentId } }); }
};
