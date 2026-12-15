const prisma = require('../lib/prisma')
const HttpError = require('../lib/httpError')

// Champs renvoyés pour un avis (on ne renvoie jamais l'e-mail de l'auteur).
const reviewSelect = {
  id: true,
  name: true,
  formation: true,
  rating: true,
  description: true,
  approved: true,
  date: true,
  updatedAt: true,
  userId: true,
}

const cleanFormation = (formation) => (typeof formation === 'string' && formation.trim() ? formation.trim() : null)

// Récupère un avis et vérifie que la personne connectée en est l'auteur ou un administrateur.
const findOwnedReview = async (req) => {
  const review = await prisma.review.findUnique({ where: { id: req.params.id }, select: reviewSelect })
  if (!review) throw new HttpError(404, 'Avis introuvable.')
  const isOwner = review.userId === req.user.id
  if (!isOwner && req.user.role !== 'ADMIN') throw new HttpError(403, 'Vous ne pouvez modifier que vos propres avis.')
  return { review, isOwner }
}

// GET /avis : avis validés, du plus récent au plus ancien, avec la note moyenne.
const listPublic = async (req, res) => {
  const where = { approved: true }
  const [reviews, stats] = await Promise.all([
    prisma.review.findMany({ where, select: reviewSelect, orderBy: { date: 'desc' } }),
    prisma.review.aggregate({ where, _avg: { rating: true }, _count: true }),
  ])
  res.json({
    reviews,
    stats: {
      total: stats._count,
      average: stats._avg.rating ? Math.round(stats._avg.rating * 10) / 10 : null,
    },
  })
}

// GET /avis/:id : un avis validé.
const getOne = async (req, res) => {
  const review = await prisma.review.findFirst({ where: { id: req.params.id, approved: true }, select: reviewSelect })
  if (!review) throw new HttpError(404, 'Avis introuvable.')
  res.json(review)
}

// GET /mes-avis : les avis de la personne connectée, validés ou non.
const listMine = async (req, res) => {
  const reviews = await prisma.review.findMany({
    where: { userId: req.user.id },
    select: reviewSelect,
    orderBy: { date: 'desc' },
  })
  res.json(reviews)
}

// GET /mes-avis/:id : un de ses avis (pour le formulaire de modification).
const getMine = async (req, res) => {
  const { review } = await findOwnedReview(req)
  res.json(review)
}

// POST /avis : dépôt d'un avis. Il reste "en attente" jusqu'à sa validation.
const create = async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } })
  if (!user) throw new HttpError(401, 'Compte introuvable, reconnectez-vous.')

  const review = await prisma.review.create({
    data: {
      name: user.name || user.email.split('@')[0],
      formation: cleanFormation(req.body.formation),
      rating: Number(req.body.rating),
      description: req.body.description.trim(),
      userId: user.id,
      approved: false,
    },
    select: reviewSelect,
  })
  res.status(201).json({ message: 'Merci ! Votre avis sera publié après validation.', review })
}

// PUT /avis/:id : modification par l'auteur (l'avis repasse alors en attente) ou par un administrateur.
const update = async (req, res) => {
  const { isOwner } = await findOwnedReview(req)
  const { rating, description, formation } = req.body

  const data = {}
  if (rating !== undefined) data.rating = Number(rating)
  if (description !== undefined) data.description = description.trim()
  if (formation !== undefined) data.formation = cleanFormation(formation)
  if (isOwner && req.user.role !== 'ADMIN') data.approved = false

  const review = await prisma.review.update({ where: { id: req.params.id }, data, select: reviewSelect })
  res.json({
    message: review.approved ? 'Avis modifié.' : 'Avis modifié. Il sera de nouveau publié après validation.',
    review,
  })
}

// DELETE /avis/:id : suppression par l'auteur ou un administrateur.
const remove = async (req, res) => {
  await findOwnedReview(req)
  await prisma.review.delete({ where: { id: req.params.id } })
  res.json({ message: 'Avis supprimé.' })
}

// GET /admin/avis?statut=attente|valide : tous les avis, pour la modération.
const listAll = async (req, res) => {
  const where = {}
  if (req.query.statut === 'attente') where.approved = false
  if (req.query.statut === 'valide') where.approved = true
  const reviews = await prisma.review.findMany({ where, select: reviewSelect, orderBy: { date: 'desc' } })
  res.json(reviews)
}

// PUT /admin/avis/:id/valider et /refuser : publier ou retirer un avis.
const setApproval = (approved) => async (req, res) => {
  const exists = await prisma.review.findUnique({ where: { id: req.params.id } })
  if (!exists) throw new HttpError(404, 'Avis introuvable.')
  const review = await prisma.review.update({ where: { id: req.params.id }, data: { approved }, select: reviewSelect })
  res.json({ message: approved ? 'Avis publié.' : 'Avis retiré de la publication.', review })
}

module.exports = {
  listPublic,
  getOne,
  listMine,
  getMine,
  create,
  update,
  remove,
  listAll,
  approve: setApproval(true),
  unapprove: setApproval(false),
}
