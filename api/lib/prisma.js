const { PrismaClient } = require("@prisma/client")
require("./config")

// La base Neon (offre gratuite) se met en veille quand personne ne l'utilise :
// le premier réveil peut prendre plusieurs secondes. On laisse donc plus de temps
// à la connexion que les 5 secondes par défaut de Prisma.
const withTimeouts = (url) => {
  if (!url) return url
  const separator = url.includes("?") ? "&" : "?"
  const extra = []
  if (!/[?&]connect_timeout=/.test(url)) extra.push("connect_timeout=30")
  if (!/[?&]pool_timeout=/.test(url)) extra.push("pool_timeout=30")
  return extra.length ? `${url}${separator}${extra.join("&")}` : url
}

// Instance unique de Prisma Client, partagée par toute l'application
// (une seule réserve de connexions au lieu d'une par requête).
const prisma = new PrismaClient({
  log: ["warn", "error"],
  datasources: { db: { url: withTimeouts(process.env.DATABASE_URL) } },
})

module.exports = prisma
