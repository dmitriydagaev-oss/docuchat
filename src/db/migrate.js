import 'dotenv/config';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import postgres from 'postgres';

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationSql = readFileSync(join(__dirname, 'migrations/0000_init.sql'), 'utf-8');
const client = postgres(process.env.DATABASE_URL);

try {
  await client.unsafe(migrationSql);
  console.error('Migration applied successfully'); // stderr so it shows even with pino
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
