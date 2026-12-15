require('dotenv').config({ quiet: true })

// Toute la configuration de l'API vient des variables d'environnement.
// Voir le fichier .env.example pour la liste complète.
const config = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'secret-de-developpement-a-changer',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  // Adresse du front : sert au lien envoyé par e-mail et à la règle CORS.
  frontUrl: (process.env.FRONT_URL || 'http://localhost:3000').replace(/\/$/, ''),
  smtpUser: process.env.EMAIL_SMTP,
  smtpPassword: process.env.EMAIL_PASSWORD,
  isTest: process.env.NODE_ENV === 'test',
}

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('Attention : JWT_SECRET n\'est pas défini, les jetons ne sont pas sûrs.')
}

module.exports = config
