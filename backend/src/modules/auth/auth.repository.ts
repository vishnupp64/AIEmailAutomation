import { prisma } from '../../config/db.js';
export const authRepository = {
  findByEmail: (email: string) => prisma.user.findUnique({ where: { email } }),
  create: (data: { name: string; email: string; passwordHash: string }) => prisma.user.create({ data })
};
