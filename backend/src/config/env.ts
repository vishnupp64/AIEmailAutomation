import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000), APP_URL: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1), JWT_SECRET: z.string().min(32), JWT_EXPIRES_IN: z.string().default('7d'),
  OLLAMA_URL: z.string().url().default('http://localhost:11434'), OLLAMA_CHAT_MODEL: z.string().default('llama3.2'),
  OLLAMA_EMBED_MODEL: z.string().default('nomic-embed-text'), CHROMA_URL: z.string().url().default('http://localhost:8000'),
  GMAIL_CLIENT_ID: z.string().default(''), GMAIL_CLIENT_SECRET: z.string().default(''),
  GMAIL_REDIRECT_URI: z.string().default('http://localhost:4000/api/email/oauth/callback'), GMAIL_REFRESH_TOKEN: z.string().default(''),
  GMAIL_USER: z.string().default(''), GMAIL_APP_PASSWORD: z.string().default(''),
  EMAIL_SYNC_CRON: z.string().default('*/10 * * * *'), GMAIL_SYNC_QUERY: z.string().default('from:vishnupp.habteq@gmail.com newer_than:7d'), UPLOAD_DIR: z.string().default('uploads'), MAX_UPLOAD_MB: z.coerce.number().default(15)
});
export const env = schema.parse(process.env);
