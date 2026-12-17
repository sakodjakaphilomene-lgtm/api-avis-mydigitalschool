const { verifyToken } = require('../lib/jwt')
const prisma = require('../lib/prisma')

// Lit le jeton envoyé dans l'en-tête "Authorization: Bearer <jeton>".
const readUser = (req) => {
  const header = req.headers.authorization || ''
  const [type, token] = header.split(' ')
  if (type !== 'Bearer' || !token) return null
  try {
    const payload = verifyToken(token)
    return { id: payload.sub, role: payload.role }
  } catch {
    return null
  }
}

// Route réservée aux personnes connectées.
const requireAuth = (req, res, next) => {
  const user = readUser(req)
  if (!user) {
    return res.status(401).json({ error: 'Vous devez être connecté(e).' })
  }
  req.user = user
  next()
}

// Route réservée aux administrateurs (à placer après requireAuth).
// Le rôle est relu dans la base : on ne se fie pas seulement au jeton.
const requireAdmin = async (req, res, next) => {
  const user = req.user && (await prisma.user.findUnique({ where: { id: req.user.id }, select: { role: true } }))
  if (user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Accès réservé aux administrateurs.' })
  }
  req.user.role = 'ADMIN'
  next()
}

module.exports = { requireAuth, requireAdmin }
