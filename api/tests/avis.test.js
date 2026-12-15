const request = require('supertest')
const app = require('../app')
const { prisma, resetDatabase } = require('./setup')

const avis = { rating: 5, description: 'Très bonne école, je recommande.', formation: 'BTS SIO' }

// Crée un compte et renvoie l'en-tête d'authentification.
const signUp = async (email, role = 'USER') => {
  const res = await request(app).post('/register').send({ name: email.split('@')[0], email, password: 'MotDePasse1' })
  if (role === 'ADMIN') {
    await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } })
    const login = await request(app).post('/login').send({ email, password: 'MotDePasse1' })
    return { Authorization: `Bearer ${login.body.token}` }
  }
  return { Authorization: `Bearer ${res.body.token}` }
}

let alice, bob, admin

beforeEach(async () => {
  await resetDatabase()
  alice = await signUp('alice@exemple.fr')
  bob = await signUp('bob@exemple.fr')
  admin = await signUp('admin@exemple.fr', 'ADMIN')
})
afterAll(() => prisma.$disconnect())

describe('Dépôt d\'un avis', () => {
  test('impossible sans être connecté', async () => {
    const res = await request(app).post('/avis').send(avis)
    expect(res.status).toBe(401)
  })

  test('un avis déposé reste en attente et n\'est pas public', async () => {
    const res = await request(app).post('/avis').set(alice).send(avis)
    expect(res.status).toBe(201)
    expect(res.body.review.approved).toBe(false)
    expect(res.body.review.name).toBe('alice')

    const pub = await request(app).get('/avis')
    expect(pub.body.reviews).toHaveLength(0)

    const mine = await request(app).get('/mes-avis').set(alice)
    expect(mine.body).toHaveLength(1)
  })

  test('refuse une note hors de 1 à 5', async () => {
    const res = await request(app).post('/avis').set(alice).send({ ...avis, rating: 7 })
    expect(res.status).toBe(400)
  })
})

describe('Modération', () => {
  let id
  beforeEach(async () => {
    const res = await request(app).post('/avis').set(alice).send(avis)
    id = res.body.review.id
  })

  test('un utilisateur ne peut pas valider un avis', async () => {
    const res = await request(app).put(`/admin/avis/${id}/valider`).set(alice)
    expect(res.status).toBe(403)
  })

  test('après validation, l\'avis est public et compte dans la moyenne', async () => {
    const res = await request(app).put(`/admin/avis/${id}/valider`).set(admin)
    expect(res.status).toBe(200)

    const pub = await request(app).get('/avis')
    expect(pub.body.reviews).toHaveLength(1)
    expect(pub.body.stats).toEqual({ total: 1, average: 5 })

    const one = await request(app).get(`/avis/${id}`)
    expect(one.status).toBe(200)
  })

  test('l\'admin voit les avis en attente', async () => {
    const res = await request(app).get('/admin/avis?statut=attente').set(admin)
    expect(res.body).toHaveLength(1)
  })
})

describe('Modification et suppression', () => {
  let id
  beforeEach(async () => {
    const res = await request(app).post('/avis').set(alice).send(avis)
    id = res.body.review.id
    await request(app).put(`/admin/avis/${id}/valider`).set(admin)
  })

  test('une autre personne ne peut ni modifier ni supprimer', async () => {
    const put = await request(app).put(`/avis/${id}`).set(bob).send({ rating: 1 })
    const del = await request(app).delete(`/avis/${id}`).set(bob)
    expect(put.status).toBe(403)
    expect(del.status).toBe(403)
  })

  test('l\'auteur modifie son avis, qui repasse en attente', async () => {
    const res = await request(app).put(`/avis/${id}`).set(alice).send({ rating: 4 })
    expect(res.status).toBe(200)
    expect(res.body.review).toMatchObject({ rating: 4, approved: false })
  })

  test('l\'auteur supprime son avis', async () => {
    const res = await request(app).delete(`/avis/${id}`).set(alice)
    expect(res.status).toBe(200)
    expect(await prisma.review.count()).toBe(0)
  })

  test('identifiant invalide', async () => {
    const res = await request(app).delete('/avis/abc').set(alice)
    expect(res.status).toBe(400)
  })
})

describe('Divers', () => {
  test('route inconnue', async () => {
    const res = await request(app).get('/nexiste-pas')
    expect(res.status).toBe(404)
  })

  test('la documentation est disponible', async () => {
    const res = await request(app).get('/docs/openapi.json')
    expect(res.status).toBe(200)
    expect(res.body.openapi).toBe('3.0.3')
  })
})
