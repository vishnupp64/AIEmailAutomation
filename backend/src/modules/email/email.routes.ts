import path from 'node:path'; import { Router } from 'express'; import { z } from 'zod'; import { prisma } from '../../config/db.js'; import { env } from '../../config/env.js'; import { AppError, asyncHandler } from '../../utils/errors.js'; import { emailService } from './email.service.js';
const router = Router();
router.get('/', asyncHandler(async (req, res) => res.json(await prisma.email.findMany({ where: { userId: req.user!.id }, include: { attachments: true }, orderBy: { receivedAt: 'desc' }, take: 100 }))));
router.get('/attachments/:id', asyncHandler(async (req, res) => {
  const attachment = await prisma.attachment.findFirst({ where: { id: z.string().parse(req.params.id), email: { userId: req.user!.id } } });
  if (!attachment) throw new AppError(404, 'Attachment not found.');
  const filePath = path.resolve(env.UPLOAD_DIR, path.basename(attachment.path));
  res.type(attachment.mimeType); res.setHeader('Content-Disposition', `inline; filename="${attachment.filename.replace(/["\\]/g, '')}"`); res.sendFile(filePath, error => { if (error && !res.headersSent) res.status(404).json({ error: 'Attachment file is unavailable.' }); });
}));
router.get('/oauth/url', (_req, res) => res.json({ url: emailService.authorizationUrl() }));
router.get('/oauth/callback', asyncHandler(async (req, res) => res.json({ message: 'Copy refresh_token to .env', tokens: await emailService.exchangeCode(z.string().parse(req.query.code)) })));
router.post('/sync', asyncHandler(async (req, res) => res.json(await emailService.sync(req.user!.id))));
router.post('/reprocess-orders', asyncHandler(async (req, res) => res.json(await emailService.reprocessOrders(req.user!.id))));
router.post('/send', asyncHandler(async (req, res) => res.json(await emailService.send(req.user!.id, z.object({ to: z.string().email(), subject: z.string().min(1), body: z.string().min(1), emailId: z.string().optional() }).parse(req.body)))));
export default router;
