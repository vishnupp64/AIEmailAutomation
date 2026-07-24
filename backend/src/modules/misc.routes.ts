import { Router } from 'express'; import { z } from 'zod'; import { prisma } from '../config/db.js'; import { asyncHandler } from '../utils/errors.js';
const router = Router();
router.get('/logs', asyncHandler(async (req, res) => res.json(await prisma.activityLog.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 100 }))));
router.get('/templates', asyncHandler(async (req, res) => res.json(await prisma.promptTemplate.findMany({ where: { userId: req.user!.id }, orderBy: { updatedAt: 'desc' } }))));
router.post('/templates', asyncHandler(async (req, res) => { const input = z.object({ name: z.string().min(1), category: z.string(), subject: z.string(), prompt: z.string() }).parse(req.body); res.status(201).json(await prisma.promptTemplate.create({ data: { ...input, userId: req.user!.id } })); }));
router.delete('/templates/:id', asyncHandler(async (req, res) => { await prisma.promptTemplate.delete({ where: { id: z.string().parse(req.params.id), userId: req.user!.id } }); res.status(204).end(); }));
router.get('/me', asyncHandler(async (req, res) => res.json(await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, name: true, email: true, createdAt: true } }))));
export default router;
