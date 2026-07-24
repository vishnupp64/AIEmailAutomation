import { prisma } from '../../config/db.js';
export const logActivity = (userId: string, action: string, entity: string, entityId?: string, details?: object) =>
  prisma.activityLog.create({ data: { userId, action, entity, entityId, details } });
