const prisma = require('../lib/prisma')
const HttpError = require('../lib/httpError')

const STATUTS = { attente: 'EN_ATTENTE', acceptee: 'ACCEPTEE', refusee: 'REFUSEE' }

const requestSelect = {
  id: true,
  fonction: true,
  motif: true,
  status: true,
  createdAt: true,
  decidedAt: true,
  user: { select: { id: true, name: true, email: true, role: true } },
}

// POST /demandes-admin : la personne connectée demande l'accès administrateur.
const create = async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } })
  if (!user) throw new HttpError(401, 'Compte introuvable, reconnectez-vous.')
  if (user.role === 'ADMIN') throw new HttpError(400, 'Vous êtes déjà administrateur.')

  const pending = await prisma.adminRequest.findFirst({ where: { userId: user.id, status: 'EN_ATTENTE' } })
  if (pending) throw new HttpError(409, 'Vous avez déjà une demande en attente.')

  const request = await prisma.adminRequest.create({
    data: { userId: user.id, fonction: req.body.fonction.trim(), motif: req.body.motif.trim() },
    select: requestSelect,
  })
  res.status(201).json({ message: 'Demande envoyée. Un administrateur va la vérifier.', request })
}

// GET /demandes-admin/moi : la dernière demande de la personne connectée (ou null).
const mine = async (req, res) => {
  const request = await prisma.adminRequest.findFirst({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    select: requestSelect,
  })
  res.json({ request })
}

// GET /admin/demandes?statut=attente|acceptee|refusee : liste pour les administrateurs.
const listAll = async (req, res) => {
  const status = STATUTS[req.query.statut]
  const requests = await prisma.adminRequest.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: 'desc' },
    select: requestSelect,
  })
  res.json(requests)
}

// Décision d'un administrateur sur une demande encore en attente.
const decide = (accept) => async (req, res) => {
  const request = await prisma.adminRequest.findUnique({ where: { id: req.params.id } })
  if (!request) throw new HttpError(404, 'Demande introuvable.')
  if (request.status !== 'EN_ATTENTE') throw new HttpError(409, 'Cette demande a déjà été traitée.')

  const decision = { status: accept ? 'ACCEPTEE' : 'REFUSEE', decidedById: req.user.id, decidedAt: new Date() }
  await prisma.$transaction([
    prisma.adminRequest.update({ where: { id: request.id }, data: decision }),
    ...(accept ? [prisma.user.update({ where: { id: request.userId }, data: { role: 'ADMIN' } })] : []),
  ])
  res.json({ message: accept ? 'Demande acceptée : ce compte est maintenant administrateur.' : 'Demande refusée.' })
}

module.exports = { create, mine, listAll, accept: decide(true), refuse: decide(false) }
