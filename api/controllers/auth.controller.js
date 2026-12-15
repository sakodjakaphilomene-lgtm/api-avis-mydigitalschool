const crypto = require('crypto')
const prisma = require('../lib/prisma')
const { hashPassword, verifyPassword } = require('../lib/argon2')
const { signToken } = require('../lib/jwt')
const sendEmail = require('../lib/mailer')
const config = require('../lib/config')
const HttpError = require('../lib/httpError')

const RESET_TOKEN_MINUTES = 30

// Informations publiques d'un utilisateur (jamais le mot de passe).
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role })

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')

// POST /register : création d'un compte.
const register = async (req, res) => {
  const name = req.body.name.trim()
  const email = req.body.email.trim().toLowerCase()

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) throw new HttpError(409, 'Un compte existe déjà avec cette adresse e-mail.')

  const user = await prisma.user.create({
    data: { name, email, password: await hashPassword(req.body.password) },
  })

  res.status(201).json({ message: 'Compte créé.', token: signToken(user), user: publicUser(user) })
}

// POST /login : connexion. Le message d'erreur est le même que l'e-mail ou le mot de passe soit faux,
// pour ne pas révéler quelles adresses ont un compte.
const login = async (req, res) => {
  const email = req.body.email.trim().toLowerCase()
  const user = await prisma.user.findUnique({ where: { email } })

  if (!user || !(await verifyPassword(req.body.password, user.password))) {
    throw new HttpError(401, 'E-mail ou mot de passe incorrect.')
  }

  res.json({ message: 'Connexion réussie.', token: signToken(user), user: publicUser(user) })
}

// GET /me : profil de la personne connectée.
const me = async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } })
  if (!user) throw new HttpError(401, 'Compte introuvable, reconnectez-vous.')
  res.json(publicUser(user))
}

// POST /forgot-password : envoie un lien à usage unique, valable 30 minutes.
// La réponse est toujours la même, que le compte existe ou non.
const forgotPassword = async (req, res) => {
  const email = req.body.email.trim().toLowerCase()
  const user = await prisma.user.findUnique({ where: { email } })

  if (user) {
    const token = crypto.randomBytes(32).toString('hex')
    await prisma.passwordResetToken.create({
      data: {
        tokenHash: sha256(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000),
      },
    })

    const link = `${config.frontUrl}/mot-de-passe/reinitialiser?token=${token}`
    await sendEmail({
      to: user.email,
      subject: 'Réinitialisation de votre mot de passe',
      text: `Bonjour ${user.name},\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable ${RESET_TOKEN_MINUTES} minutes) :\n${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`,
      html: `<p>Bonjour ${escapeHtml(user.name)},</p><p>Pour choisir un nouveau mot de passe, cliquez sur ce lien (valable ${RESET_TOKEN_MINUTES} minutes) :</p><p><a href="${link}">Réinitialiser mon mot de passe</a></p><p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p>`,
    })
  }

  res.json({ message: 'Si un compte existe avec cette adresse, un e-mail vient d\'être envoyé.' })
}

// POST /reset-password : change le mot de passe grâce au jeton reçu par e-mail.
const resetPassword = async (req, res) => {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: sha256(req.body.token) },
  })

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new HttpError(400, 'Ce lien n\'est plus valide. Faites une nouvelle demande.')
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { password: await hashPassword(req.body.newPassword) },
    }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ])

  res.json({ message: 'Mot de passe modifié. Vous pouvez vous connecter.' })
}

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

module.exports = { register, login, me, forgotPassword, resetPassword }
