import 'dotenv/config';
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import postgres from 'postgres';

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(__dirname, 'migrations');

const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const client = postgres(process.env.DATABASE_URL);

try {
  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), 'utf-8');
    await client.unsafe(sql);
    console.error(`Applied: ${file}`);
  }
  console.error('All migrations applied successfully');
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
