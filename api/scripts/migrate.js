// Applique les migrations Prisma pendant le déploiement,
// puis crée le compte administrateur et le compte de démonstration s'ils n'existent pas encore.
// Neon fournit une adresse "poolée" (DATABASE_URL) et une adresse directe : les migrations
// doivent passer par l'adresse directe quand elle existe.
const { execSync } = require('child_process')

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DIRECT_URL || process.env.DATABASE_URL
if (!url) {
  console.log('Pas de DATABASE_URL : migrations ignorées.')
  process.exit(0)
}

execSync('npx prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } })
execSync('node prisma/seed.js --comptes-seulement', { stdio: 'inherit' })
