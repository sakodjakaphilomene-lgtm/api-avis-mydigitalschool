// Applique les migrations Prisma pendant le déploiement,
// puis crée ou met à jour le compte administrateur et le compte de démonstration.
// Neon fournit une adresse "poolée" (avec -pooler) et une adresse directe : les migrations
// doivent passer par l'adresse directe, sinon le verrou de migration peut rester bloqué.
const { execSync } = require('child_process')

let url = process.env.DATABASE_URL_UNPOOLED || process.env.DIRECT_URL || process.env.DATABASE_URL
if (!url) {
  console.log('Pas de DATABASE_URL : migrations ignorées.')
  process.exit(0)
}
url = url.replace('-pooler.', '.')

const run = (command, env) => {
  for (let essai = 1; essai <= 3; essai++) {
    try {
      execSync(command, { stdio: 'inherit', env: { ...process.env, ...env } })
      return
    } catch (error) {
      if (essai === 3) throw error
      console.log(`Nouvel essai dans 5 secondes (${essai}/3)...`)
      execSync('sleep 5')
    }
  }
}

run('npx prisma migrate deploy', { DATABASE_URL: url, PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: '1' })
run('node prisma/seed.js --comptes-seulement')
