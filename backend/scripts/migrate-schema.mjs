import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
const { Pool } = pg;

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL environment variable is required');
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 1,
  connectionTimeoutMillis: 15000,
  ssl: { rejectUnauthorized: false },
});

const client = await pool.connect();
console.log('Connected to Supabase!');

const sql = readFileSync(resolve(__dirname, '..', 'supabase-schema.sql'), 'utf8');
const lines = sql.split('\n').filter(l => !l.trim().startsWith('--') && l.trim().length > 0);
const fullSql = lines.join('\n');

const statements = fullSql
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 0);

let success = 0;
let errors = 0;

for (const stmt of statements) {
  try {
    await client.query(stmt + ';');
    console.log(`  OK: ${stmt.substring(0, 70)}...`);
    success++;
  } catch (e) {
    if (e.code === '42710' || e.code === '42P07') {
      console.log(`  SKIP: ${stmt.substring(0, 70)}...`);
    } else {
      console.error(`  ERROR: ${e.message.substring(0, 120)}`);
      console.error(`  SQL: ${stmt.substring(0, 150)}`);
      errors++;
    }
  }
}

console.log(`\nDone! ${success} succeeded, ${errors} failed`);
client.release();
await pool.end();
