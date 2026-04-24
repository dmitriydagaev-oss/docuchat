import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  HOST: z.string().default('0.0.0.0'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  TELEGRAM_BOT_TOKEN: z.string().default(''),
  TELEGRAM_WEBHOOK_SECRET: z.string().default(''),
  TELEGRAM_WEBHOOK_PATH: z.string().default('/telegram/webhook'),
  PUBLIC_WEBHOOK_URL: z.string().default(''),

  YANDEX_API_KEY: z.string().default(''),
  YANDEX_FOLDER_ID: z.string().default(''),
  YANDEX_CHAT_MODEL: z.string().default('yandexgpt-lite'),
  YANDEX_EMBEDDING_MODEL: z.string().default('text-search-doc'),

  UPLOAD_DIR: z.string().default('uploads'),
  CHUNK_SIZE: z.coerce.number().default(2000),
  CHUNK_OVERLAP: z.coerce.number().default(300),
  TOP_K: z.coerce.number().default(5),
});

const result = schema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment variables:');
  console.error(result.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = result.data;
