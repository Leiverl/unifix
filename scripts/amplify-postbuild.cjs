/**
 * Post-build para AWS Amplify Gen 3 (adapter-nodejs + export estático de Next.js).
 *
 * El adaptador genera .amplify/deployment-manifest.json con:
 *   - /api/*  -> compute NestJS
 *   - /*      -> static (web/out)
 *
 * El export de Next.js crea archivos login.html, tickets.html, etc. Añadimos
 * rewrites para que una recarga directa de /login, /tickets, etc. sirva su HTML
 * correspondiente antes del catch-all estático.
 */
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const manifestPath = path.join(root, '.amplify', 'deployment-manifest.json')
const staticDir = path.join(root, '.amplify', 'static')

if (!fs.existsSync(manifestPath)) {
  console.error('[amplify-postbuild] No existe .amplify/deployment-manifest.json')
  process.exit(1)
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
const routes = Array.isArray(manifest.routes) ? manifest.routes : []

const pageRewrites = []
const entries = fs.existsSync(staticDir) ? fs.readdirSync(staticDir, { withFileTypes: true }) : []
for (const entry of entries) {
  if (!entry.isFile() || !entry.name.endsWith('.html')) continue
  const base = entry.name.slice(0, -5)
  if (base === 'index' || base === '404') continue
  pageRewrites.push({
    source: `^/${base}/?$`,
    target: { kind: 'rewrite', targetUri: `/${entry.name}` },
  })
}

const filtered = routes.filter(
  (route) => !pageRewrites.some((rewrite) => route && route.source === rewrite.source),
)
const catchAllIndex = filtered.findIndex(
  (route) => route && route.target && route.target.kind === 'static' && route.source === '^/.*$',
)
if (catchAllIndex >= 0) {
  filtered.splice(catchAllIndex, 0, ...pageRewrites)
} else {
  filtered.push(...pageRewrites)
}

manifest.routes = filtered
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`[amplify-postbuild] Manifest actualizado: ${pageRewrites.length} rewrites de páginas + ${filtered.length} rutas totales`)
