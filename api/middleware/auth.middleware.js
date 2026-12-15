const { verifyToken } = require('../lib/jwt')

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
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Accès réservé aux administrateurs.' })
  }
  next()
}

module.exports = { requireAuth, requireAdmin }
