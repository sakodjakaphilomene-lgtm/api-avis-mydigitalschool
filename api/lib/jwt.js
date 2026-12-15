const jwt = require('jsonwebtoken')
const config = require('./config')

// Crée le jeton (JWT) renvoyé à la connexion. Il contient l'id et le rôle.
const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  })

// Vérifie un jeton et renvoie son contenu (lève une erreur s'il est invalide ou expiré).
const verifyToken = (token) => jwt.verify(token, config.jwtSecret)

module.exports = { signToken, verifyToken }
