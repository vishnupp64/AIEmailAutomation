import express from 'express'; import cors from 'cors'; import helmet from 'helmet';
import { env } from './config/env.js'; import { requireAuth } from './middleware/auth.js'; import { errorHandler } from './utils/errors.js';
import authRoutes from './modules/auth/auth.routes.js'; import emailRoutes from './modules/email/email.routes.js'; import orderRoutes from './modules/orders/order.routes.js'; import aiRoutes from './modules/ai/ai.routes.js'; import knowledgeRoutes from './modules/knowledge-base/knowledge.routes.js'; import dashboardRoutes from './modules/dashboard/dashboard.routes.js'; import miscRoutes from './modules/misc.routes.js';
export const app = express(); app.use(helmet()); app.use(cors({ origin: env.APP_URL })); app.use(express.json({ limit: '2mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
app.use('/api/auth', authRoutes); app.use('/api', requireAuth); app.use('/api/email', emailRoutes); app.use('/api/orders', orderRoutes); app.use('/api/ai', aiRoutes); app.use('/api/knowledge', knowledgeRoutes); app.use('/api/dashboard', dashboardRoutes); app.use('/api', miscRoutes); app.use(errorHandler);
