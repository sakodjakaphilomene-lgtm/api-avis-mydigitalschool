// Vérifications des données reçues, avant d'appeler les contrôleurs.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

const bad = (res, error) => res.status(400).json({ error })

const isText = (value) => typeof value === 'string' && value.trim().length > 0

// Un mot de passe solide : 8 caractères minimum, avec une lettre et un chiffre.
const passwordProblem = (password) => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    return `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return 'Le mot de passe doit contenir au moins une lettre et un chiffre.'
  }
  return null
}

const validateId = (req, res, next) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) return bad(res, 'Identifiant invalide.')
  req.params.id = id
  next()
}

const validateRegister = (req, res, next) => {
  const { name, email, password } = req.body || {}
  if (!isText(name)) return bad(res, 'Le nom est obligatoire.')
  if (name.trim().length > 60) return bad(res, 'Le nom est trop long (60 caractères maximum).')
  if (!isText(email) || !EMAIL_REGEX.test(email.trim())) return bad(res, 'Adresse e-mail invalide.')
  const problem = passwordProblem(password)
  if (problem) return bad(res, problem)
  next()
}

const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {}
  if (!isText(email) || !isText(password)) return bad(res, 'E-mail et mot de passe obligatoires.')
  next()
}

const validateForgotPassword = (req, res, next) => {
  const { email } = req.body || {}
  if (!isText(email) || !EMAIL_REGEX.test(email.trim())) return bad(res, 'Adresse e-mail invalide.')
  next()
}

const validateResetPassword = (req, res, next) => {
  const { token, newPassword } = req.body || {}
  if (!isText(token)) return bad(res, 'Lien de réinitialisation invalide.')
  const problem = passwordProblem(newPassword)
  if (problem) return bad(res, problem)
  next()
}

// Pour une création, tous les champs sont obligatoires ; pour une modification, seuls ceux envoyés sont vérifiés.
const validateReview = (partial) => (req, res, next) => {
  const { rating, description, formation } = req.body || {}

  if (!partial || rating !== undefined) {
    const note = Number(rating)
    if (!Number.isInteger(note) || note < 1 || note > 5) return bad(res, 'La note doit être un nombre entier entre 1 et 5.')
  }
  if (!partial || description !== undefined) {
    if (!isText(description)) return bad(res, 'Le texte de l\'avis est obligatoire.')
    if (description.trim().length < 10) return bad(res, 'L\'avis doit contenir au moins 10 caractères.')
    if (description.length > 1000) return bad(res, 'L\'avis est trop long (1000 caractères maximum).')
  }
  if (formation !== undefined && formation !== null && formation !== '') {
    if (typeof formation !== 'string' || formation.length > 80) return bad(res, 'Formation invalide.')
  }
  next()
}

const validateAdminRequest = (req, res, next) => {
  const { fonction, motif } = req.body || {}
  if (!isText(fonction) || fonction.trim().length > 80) return bad(res, 'Indiquez votre fonction à l\'école (80 caractères maximum).')
  if (!isText(motif) || motif.trim().length < 10) return bad(res, 'Expliquez en quelques mots pourquoi vous avez besoin de cet accès (10 caractères minimum).')
  if (motif.length > 500) return bad(res, 'Le message est trop long (500 caractères maximum).')
  next()
}

module.exports = {
  validateAdminRequest,
  validateId,
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
  validateReviewCreate: validateReview(false),
  validateReviewUpdate: validateReview(true),
}
