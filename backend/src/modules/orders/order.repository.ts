import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/db.js';
export const orderRepository = {
  list: (userId: string, query?: string, status?: OrderStatus) => prisma.order.findMany({ where: { userId, status, OR: query ? [{ orderNumber: { contains: query, mode: 'insensitive' } }, { customerName: { contains: query, mode: 'insensitive' } }] : undefined }, include: { email: { select: { from: true, createdAt: true, receivedAt: true, attachments: { where: { mimeType: 'application/pdf' }, select: { id: true, filename: true } } } } }, orderBy: { createdAt: 'desc' } }),
  create: (userId: string, data: Omit<Prisma.OrderUncheckedCreateInput, 'userId'>) => prisma.order.create({ data: { ...data, userId } }),
  update: (userId: string, id: string, data: Prisma.OrderUpdateInput) => prisma.order.update({ where: { id, userId }, data }),
  deleteMany: (userId: string, ids: string[]) => prisma.order.deleteMany({ where: { userId, id: { in: ids } } }),
  syncedPdfCount: (userId: string) => prisma.attachment.count({ where: { mimeType: 'application/pdf', email: { userId } } })
};
