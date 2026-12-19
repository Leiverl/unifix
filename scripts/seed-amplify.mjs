/**
 * Carga los datos demo (seed) en la base gestionada de Amplify Gen 3.
 * Uso: node scripts/seed-amplify.mjs [preview|production]
 * Requiere AWS CLI autenticado (`aws login`).
 */
import { execSync, spawnSync } from 'node:child_process'
import path from 'node:path'

const envName = process.argv[2] || 'preview'
const app = 'unifix-ti'

console.log(`Obteniendo credenciales temporales de la BD (${app}, ${envName})...`)
const raw = execSync(
  `aws amplifygen3 db token --app ${app} -e ${envName} --output json`,
  { encoding: 'utf8' },
)
const token = JSON.parse(raw)

const seedScript = path.resolve('backend', 'scripts', 'seed.mjs')
const result = spawnSync(process.execPath, [seedScript], {
  stdio: 'inherit',
  env: {
    ...process.env,
    PGHOST: token.host,
    PGPORT: String(token.port),
    PGUSER: token.user,
    PGPASSWORD: token.token,
    PGDATABASE: token.database,
    DATABASE_URL: '',
  },
})

process.exit(result.status ?? 1)
