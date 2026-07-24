import { app } from './app.js'; import { env } from './config/env.js'; import { prisma } from './config/db.js'; import { startJobs } from './modules/cron/cron.service.js';
const server = app.listen(env.PORT, () => { console.log(`API ready at http://localhost:${env.PORT}`); startJobs(); });
async function shutdown() { server.close(); await prisma.$disconnect(); process.exit(0); } process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
