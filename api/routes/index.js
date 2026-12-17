const express = require('express')
const { rateLimit } = require('express-rate-limit')
const auth = require('../controllers/auth.controller')
const avis = require('../controllers/avis.controller')
const demandes = require('../controllers/demandes.controller')
const { requireAuth, requireAdmin } = require('../middleware/auth.middleware')
const v = require('../middleware/validation.middleware')
const config = require('../lib/config')

const router = express.Router()

// Limite les tentatives sur les routes sensibles (contre les attaques par force brute).
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skip: () => config.isTest,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans quelques minutes.' },
})

// Accueil de l'API
router.get('/', (req, res) => {
  res.json({
    message: 'API des avis MyDigitalSchool',
    documentation: '/docs',
  })
})

// Comptes
router.post('/register', sensitiveLimiter, v.validateRegister, auth.register)
router.post('/login', sensitiveLimiter, v.validateLogin, auth.login)
router.get('/me', requireAuth, auth.me)
router.post('/forgot-password', sensitiveLimiter, v.validateForgotPassword, auth.forgotPassword)
router.post('/reset-password', sensitiveLimiter, v.validateResetPassword, auth.resetPassword)

// Avis publics
router.get('/avis', avis.listPublic)
router.get('/avis/:id', v.validateId, avis.getOne)

// Avis de la personne connectée
router.get('/mes-avis', requireAuth, avis.listMine)
router.get('/mes-avis/:id', requireAuth, v.validateId, avis.getMine)
router.post('/avis', requireAuth, v.validateReviewCreate, avis.create)
router.put('/avis/:id', requireAuth, v.validateId, v.validateReviewUpdate, avis.update)
router.delete('/avis/:id', requireAuth, v.validateId, avis.remove)

// Modération (administrateurs)
router.get('/admin/avis', requireAuth, requireAdmin, avis.listAll)
router.put('/admin/avis/:id/valider', requireAuth, requireAdmin, v.validateId, avis.approve)
router.put('/admin/avis/:id/refuser', requireAuth, requireAdmin, v.validateId, avis.unapprove)

// Demandes d'accès administrateur
router.post('/demandes-admin', requireAuth, v.validateAdminRequest, demandes.create)
router.get('/demandes-admin/moi', requireAuth, demandes.mine)
router.get('/admin/demandes', requireAuth, requireAdmin, demandes.listAll)
router.put('/admin/demandes/:id/accepter', requireAuth, requireAdmin, v.validateId, demandes.accept)
router.put('/admin/demandes/:id/refuser', requireAuth, requireAdmin, v.validateId, demandes.refuse)

module.exports = router
