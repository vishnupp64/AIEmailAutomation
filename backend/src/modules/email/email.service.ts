import fs from 'node:fs/promises'; import path from 'node:path';
import { google } from 'googleapis'; import nodemailer from 'nodemailer';
import { prisma } from '../../config/db.js'; import { env } from '../../config/env.js';
import { ollamaService } from '../ai/ollama.service.js'; import { extractOrders, extractText } from '../pdf/pdf.service.js'; import { logActivity } from '../logs/log.service.js';
import { AppError } from '../../utils/errors.js';

const oauth = (requireRefreshToken = true) => {
  if (!env.GMAIL_CLIENT_ID || !env.GMAIL_CLIENT_SECRET) throw new AppError(400, 'Gmail OAuth client ID and secret are required.');
  if (requireRefreshToken && !env.GMAIL_REFRESH_TOKEN) throw new AppError(400, 'Gmail is not connected. Open Settings, reconnect Gmail, then try syncing again.');
  const client = new google.auth.OAuth2(env.GMAIL_CLIENT_ID, env.GMAIL_CLIENT_SECRET, env.GMAIL_REDIRECT_URI); if (env.GMAIL_REFRESH_TOKEN) client.setCredentials({ refresh_token: env.GMAIL_REFRESH_TOKEN }); return client;
};
const decode = (data = '') => Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
function parts(payload: any): any[] { return payload?.parts ? payload.parts.flatMap(parts) : [payload]; }
function gmailSyncError(error: unknown): never {
  const response = (error as any)?.response;
  if (response?.status === 400 && response?.config?.url?.includes('oauth2.googleapis.com/token')) {
    throw new AppError(400, 'Gmail authorization has expired or is invalid. Reconnect Gmail in Settings to create a new refresh token, then restart the API.');
  }
  throw error;
}
async function saveOrders(userId: string, emailId: string, filePath: string, mimeType: string) {
  const orders: any[] = await extractOrders(await extractText(filePath, mimeType)); let saved = 0;
  for (const order of orders) if (order.orderNumber) { await prisma.order.upsert({ where: { userId_orderNumber: { userId, orderNumber: String(order.orderNumber) } }, update: { emailId, customerName: String(order.customerName || 'Unknown'), customerEmail: order.customerEmail ? String(order.customerEmail) : null, amount: order.amount ?? null, currency: String(order.currency || 'USD'), orderedAt: order.orderedAt ? new Date(String(order.orderedAt)) : null, items: order.items ?? [] }, create: { userId, emailId, orderNumber: String(order.orderNumber), customerName: String(order.customerName || 'Unknown'), customerEmail: order.customerEmail ? String(order.customerEmail) : null, amount: order.amount ?? null, currency: String(order.currency || 'USD'), orderedAt: order.orderedAt ? new Date(String(order.orderedAt)) : null, items: order.items ?? [] } }); saved++; }
  return saved;
}
export const emailService = {
  authorizationUrl() { return oauth(false).generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/gmail.send'] }); },
  async exchangeCode(code: string) {
    try { return (await oauth(false).getToken(code)).tokens; }
    catch (error) {
      const response = (error as any)?.response;
      if (response?.status === 400 && response?.config?.url?.includes('oauth2.googleapis.com/token')) throw new AppError(400, 'Google rejected this authorization code. Start the Gmail connection again and use the callback URL configured in GMAIL_REDIRECT_URI.');
      throw error;
    }
  },
  async sync(userId: string) {
    let list;
    try { google.options({ auth: oauth() }); const gmail = google.gmail('v1'); list = await gmail.users.messages.list({ userId: 'me', maxResults: 25, q: env.GMAIL_SYNC_QUERY }); }
    catch (error) { gmailSyncError(error); }
    const gmail = google.gmail('v1'); let imported = 0; let failed = 0;
    await fs.mkdir(env.UPLOAD_DIR, { recursive: true });
    for (const item of list.data.messages ?? []) {
      if (!item.id || await prisma.email.findUnique({ where: { gmailId: item.id } })) continue;
      try {
      const full = await gmail.users.messages.get({ userId: 'me', id: item.id, format: 'full' }); const headers = full.data.payload?.headers ?? [];
      const header = (name: string) => headers.find(h => h.name?.toLowerCase() === name)?.value ?? '';
      const allParts = parts(full.data.payload); const bodyPart = allParts.find(p => p.mimeType === 'text/plain') ?? allParts.find(p => p.mimeType === 'text/html');
      const body = decode(bodyPart?.body?.data).toString('utf8').replace(/<[^>]+>/g, ' ').slice(0, 50000);
      let ai: any = {};
      try {
        const analysis = await ollamaService.generate(`Return strict JSON {"summary":"", "intent":"", "suggestedReply":""} for this email:\n${body.slice(0, 8000)}`);
        try { ai = JSON.parse(analysis.replace(/^```json\s*|\s*```$/g, '')); } catch { ai.summary = analysis; }
      } catch (error) { console.warn(`AI analysis skipped for Gmail message ${item.id}`, error); }
      const email = await prisma.email.create({ data: { gmailId: item.id, threadId: full.data.threadId, from: header('from'), to: header('to'), subject: header('subject') || '(No subject)', body, summary: ai.summary, intent: ai.intent, suggestedReply: ai.suggestedReply, receivedAt: new Date(Number(full.data.internalDate || Date.now())), userId } });
      for (const attachment of allParts.filter(p => p.filename && p.body?.attachmentId)) {
        const response = await gmail.users.messages.attachments.get({ userId: 'me', messageId: item.id, id: attachment.body.attachmentId }); const file = decode(response.data.data ?? '');
        const safe = `${email.id}-${path.basename(attachment.filename)}`; const filePath = path.join(env.UPLOAD_DIR, safe); await fs.writeFile(filePath, file);
        await prisma.attachment.create({ data: { filename: attachment.filename, mimeType: attachment.mimeType ?? 'application/octet-stream', path: filePath, size: file.length, emailId: email.id } });
        if (attachment.mimeType === 'application/pdf') try { await saveOrders(userId, email.id, filePath, attachment.mimeType); } catch (e) { console.warn('Order extraction failed', e); }
      }
      imported++;
      } catch (error) { failed++; console.error(`Unable to import Gmail message ${item.id}`, error); }
    }
    await logActivity(userId, 'SYNC_COMPLETED', 'email', undefined, { imported, failed }); return { imported, failed };
  },
  async reprocessOrders(userId: string) {
    const attachments = await prisma.attachment.findMany({ where: { mimeType: 'application/pdf', email: { userId } }, select: { path: true, mimeType: true, emailId: true } }); let saved = 0;
    for (const attachment of attachments) try { saved += await saveOrders(userId, attachment.emailId, attachment.path, attachment.mimeType); } catch (error) { console.warn(`Order reprocessing failed for ${attachment.path}`, error); }
    await logActivity(userId, 'ORDERS_REPROCESSED', 'email', undefined, { saved }); return { saved };
  },
  async send(userId: string, input: { to: string; subject: string; body: string; emailId?: string }) {
    const transport = nodemailer.createTransport({ service: 'gmail', auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD } });
    const info = await transport.sendMail({ from: env.GMAIL_USER, to: input.to, subject: input.subject, text: input.body });
    if (input.emailId) await prisma.email.update({ where: { id: input.emailId, userId }, data: { status: 'REPLIED' } });
    await logActivity(userId, 'EMAIL_SENT', 'email', input.emailId, { to: input.to, messageId: info.messageId }); return { messageId: info.messageId };
  }
};
