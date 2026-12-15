const nodemailer = require('nodemailer')
const config = require('./config')

// Envoie un e-mail via le SMTP de Gmail (identifiants dans EMAIL_SMTP et EMAIL_PASSWORD).
// Sans identifiants (en local ou pendant les tests), l'e-mail est seulement affiché dans la console.
const sendEmail = async ({ to, subject, text, html }) => {
  if (!config.smtpUser || !config.smtpPassword) {
    if (!config.isTest) console.log(`[e-mail non envoyé, SMTP non configuré] à ${to} : ${subject}\n${text}`)
    return
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: { user: config.smtpUser, pass: config.smtpPassword },
  })

  await transporter.sendMail({
    from: `"Avis MyDigitalSchool" <${config.smtpUser}>`,
    to,
    subject,
    text,
    html,
  })
}

module.exports = sendEmail
