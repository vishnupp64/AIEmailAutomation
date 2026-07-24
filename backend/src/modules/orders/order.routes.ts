import { OrderStatus } from '@prisma/client';
import { Router } from 'express'; import { z } from 'zod';
import { asyncHandler } from '../../utils/errors.js'; import { orderRepository } from './order.repository.js'; import { logActivity } from '../logs/log.service.js';
const router = Router();
router.get('/', asyncHandler(async (req, res) => res.json(await orderRepository.list(req.user!.id, req.query.q as string, req.query.status as OrderStatus))));
router.get('/summary', asyncHandler(async (req, res) => res.json({ syncedPdfs: await orderRepository.syncedPdfCount(req.user!.id) })));
router.delete('/bulk-delete', asyncHandler(async (req, res) => { const { ids } = z.object({ ids: z.array(z.string()).min(1).max(100) }).parse(req.body); const result = await orderRepository.deleteMany(req.user!.id, ids); await logActivity(req.user!.id, 'ORDERS_DELETED', 'order', undefined, { count: result.count }); res.json(result); }));
router.patch('/:id', asyncHandler(async (req, res) => { const data = z.object({ orderNumber: z.string().min(1).optional(), customerName: z.string().min(1).optional(), customerEmail: z.string().email().nullable().optional(), amount: z.coerce.number().nonnegative().nullable().optional(), currency: z.string().min(3).max(3).optional(), orderedAt: z.coerce.date().nullable().optional(), status: z.nativeEnum(OrderStatus).optional() }).parse(req.body); const order = await orderRepository.update(req.user!.id, z.string().parse(req.params.id), data); await logActivity(req.user!.id, 'ORDER_UPDATED', 'order', order.id, data); res.json(order); }));
export default router;
