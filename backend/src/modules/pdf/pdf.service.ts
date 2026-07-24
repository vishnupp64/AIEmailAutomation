import fs from 'node:fs/promises';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { ollamaService } from '../ai/ollama.service.js';

export async function extractText(path: string, mimeType: string) {
  if (mimeType === 'application/pdf') return (await pdf(await fs.readFile(path))).text;
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return (await mammoth.extractRawText({ path })).value;
  return fs.readFile(path, 'utf8');
}
export async function extractOrders(text: string) {
  // Many vendor PDFs contain compact table text such as ORD00001Customer 1$42.35...
  const tableRows = [...text.matchAll(/(ORD[\w-]+)\s*(Customer\s+\d+)\s*\$([\d,]+(?:\.\d{2})?)\s*(\d{4}-\d{2}-\d{2})/gi)].map(([, orderNumber, customerName, amount, orderedAt]) => ({ orderNumber, customerName, amount: Number((amount ?? '').replace(/,/g, '')), currency: 'USD', orderedAt, items: [] }));
  if (tableRows.length) return tableRows;
  const raw = await ollamaService.generate(`Extract all orders as a strict JSON array only, no markdown: [{"orderNumber":"", "customerName":"", "customerEmail":null, "amount":null, "currency":"USD", "orderedAt":null, "items":[]}]. PDF text:\n${text.slice(0, 12000)}`);
  const parsed = JSON.parse(raw.replace(/^```json\s*|\s*```$/g, ''));
  return Array.isArray(parsed) ? parsed : parsed.orderNumber ? [parsed] : [];
}
export function chunks(text: string, size = 900, overlap = 120) { const result: string[] = []; for (let i = 0; i < text.length; i += size - overlap) result.push(text.slice(i, i + size)); return result.filter(x => x.trim()); }
