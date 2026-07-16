import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import bcrypt from 'bcrypt';

const { Pool } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const DATABASE_URL = process.env.DATABASE_URL;
  if (!DATABASE_URL) { console.error('DATABASE_URL required'); process.exit(1); }

  const pool = new Pool({ connectionString: DATABASE_URL, max: 1, connectionTimeoutMillis: 15000, ssl: { rejectUnauthorized: false } });
  const client = await pool.connect();
  console.log('Connected. Seeding...');

  const password = await bcrypt.hash('123456', 10);

  // Users
  const users = await Promise.all([
    client.query(`INSERT INTO "User" (email, password, name, role) VALUES ($1, $2, $3, 'ADMIN') ON CONFLICT (email) DO NOTHING RETURNING id`, ['admin@unifix.com', password, 'Admin UniFix']),
    client.query(`INSERT INTO "User" (email, password, name, role) VALUES ($1, $2, $3, 'TECHNICIAN') ON CONFLICT (email) DO NOTHING RETURNING id`, ['tec1@unifix.com', password, 'Técnico 1']),
    client.query(`INSERT INTO "User" (email, password, name, role) VALUES ($1, $2, $3, 'TECHNICIAN') ON CONFLICT (email) DO NOTHING RETURNING id`, ['tec2@unifix.com', password, 'Técnico 2']),
    client.query(`INSERT INTO "User" (email, password, name, role) VALUES ($1, $2, $3, 'STUDENT') ON CONFLICT (email) DO NOTHING RETURNING id`, ['est1@unifix.com', password, 'Juan Estudiante']),
    client.query(`INSERT INTO "User" (email, password, name, role) VALUES ($1, $2, $3, 'STUDENT') ON CONFLICT (email) DO NOTHING RETURNING id`, ['est2@unifix.com', password, 'María Estudiante']),
  ]);
  const userIds = users.map(r => r.rows[0]?.id).filter(Boolean);
  console.log(`Users: ${userIds.length} created`);

  if (userIds.length === 0) {
    const existing = await client.query(`SELECT email, id FROM "User"`);
    console.log('Existing:', existing.rows.map(r => r.email).join(', '));
  }

  // Buildings
  const buildings = await Promise.all([
    client.query(`INSERT INTO "Building" (name, code, floors) VALUES ($1, $2, $3) ON CONFLICT (code) DO NOTHING RETURNING id`, ['Edificio Principal UAIC', 'UAIC', 3]),
    client.query(`INSERT INTO "Building" (name, code, floors) VALUES ($1, $2, $3) ON CONFLICT (code) DO NOTHING RETURNING id`, ['Edificio Administrativo FIC', 'FIC-ADM', 2]),
    client.query(`INSERT INTO "Building" (name, code, floors) VALUES ($1, $2, $3) ON CONFLICT (code) DO NOTHING RETURNING id`, ['Bloque 1-B', 'B1B', 4]),
  ]);
  const buildingIds = buildings.map(r => r.rows[0]?.id).filter(Boolean);
  console.log(`Buildings: ${buildingIds.length} created`);

  if (buildingIds.length === 0) {
    const existing = await client.query(`SELECT code, id FROM "Building"`);
    console.log('Existing buildings:', existing.rows.map(r => r.code).join(', '));
  }

  client.release();
  await pool.end();
  console.log('Seed complete!');
}
main().catch(e => { console.error(e); process.exit(1); });
