import { PrismaClient } from '@prisma/client'; import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
async function main() { const user = await prisma.user.upsert({ where: { email: 'demo@example.com' }, update: {}, create: { name: 'Demo User', email: 'demo@example.com', passwordHash: await bcrypt.hash('Demo123!', 12) } });
  await prisma.promptTemplate.createMany({ skipDuplicates: true, data: [
    { userId: user.id, name: 'Order confirmation', category: 'Order Confirmation', subject: 'Your order {{orderNumber}} is confirmed', prompt: 'Thank the customer and clearly list the confirmed order details.' },
    { userId: user.id, name: 'Shipping update', category: 'Shipping', subject: 'Your order is on its way', prompt: 'Share carrier, tracking details, and expected delivery date.' },
    { userId: user.id, name: 'Refund approved', category: 'Refund', subject: 'Your refund has been approved', prompt: 'Confirm amount, payment method, and expected processing time.' }
  ] });
  for (const order of [{ orderNumber: 'ORD-1042', customerName: 'Maya Patel', customerEmail: 'maya@example.com', amount: 149.99, status: 'PROCESSING' as const }, { orderNumber: 'ORD-1041', customerName: 'Daniel Lee', customerEmail: 'daniel@example.com', amount: 78.5, status: 'SHIPPED' as const }]) await prisma.order.upsert({ where: { userId_orderNumber: { userId: user.id, orderNumber: order.orderNumber } }, update: {}, create: { ...order, userId: user.id } });
  console.log('Seeded demo@example.com / Demo123!'); }
main().finally(() => prisma.$disconnect());
