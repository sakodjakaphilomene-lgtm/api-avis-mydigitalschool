const request = require('supertest')
const app = require('../app')
const { prisma, resetDatabase } = require('./setup')

const signUp = async (email) => {
  const res = await request(app).post('/register').send({ name: email.split('@')[0], email, password: 'MotDePasse1' })
  return { Authorization: `Bearer ${res.body.token}` }
}
const demande = { fonction: 'Responsable pédagogique', motif: 'Je dois valider les avis des étudiants de BTS.' }

let claire, admin

beforeEach(async () => {
  await resetDatabase()
  claire = await signUp('claire@exemple.fr')
  admin = await signUp('admin@exemple.fr')
  await prisma.user.update({ where: { email: 'admin@exemple.fr' }, data: { role: 'ADMIN' } })
})
afterAll(() => prisma.$disconnect())

describe('Accès administrateur', () => {
  test('on ne peut pas se créer un compte administrateur à l\'inscription', async () => {
    const res = await request(app).post('/register').send({ name: 'Pirate', email: 'pirate@exemple.fr', password: 'MotDePasse1', role: 'ADMIN' })
    expect(res.body.user.role).toBe('USER')
  })

  test('une demande reste en attente et ne donne aucun droit', async () => {
    const res = await request(app).post('/demandes-admin').set(claire).send(demande)
    expect(res.status).toBe(201)
    expect(res.body.request.status).toBe('EN_ATTENTE')
    expect((await request(app).get('/admin/avis').set(claire)).status).toBe(403)
    expect((await request(app).post('/demandes-admin').set(claire).send(demande)).status).toBe(409)
  })

  test('un utilisateur ne peut pas accepter sa propre demande', async () => {
    const { body } = await request(app).post('/demandes-admin').set(claire).send(demande)
    const res = await request(app).put(`/admin/demandes/${body.request.id}/accepter`).set(claire)
    expect(res.status).toBe(403)
  })

  test('un administrateur accepte : le compte devient administrateur tout de suite', async () => {
    const { body } = await request(app).post('/demandes-admin').set(claire).send(demande)
    const list = await request(app).get('/admin/demandes?statut=attente').set(admin)
    expect(list.body).toHaveLength(1)
    expect(list.body[0].user.email).toBe('claire@exemple.fr')

    expect((await request(app).put(`/admin/demandes/${body.request.id}/accepter`).set(admin)).status).toBe(200)
    // Même avec son ancien jeton, le rôle est relu dans la base.
    expect((await request(app).get('/admin/avis').set(claire)).status).toBe(200)
    expect((await request(app).put(`/admin/demandes/${body.request.id}/refuser`).set(admin)).status).toBe(409)
  })

  test('une demande refusée ne donne aucun droit', async () => {
    const { body } = await request(app).post('/demandes-admin').set(claire).send(demande)
    expect((await request(app).put(`/admin/demandes/${body.request.id}/refuser`).set(admin)).status).toBe(200)
    const mine = await request(app).get('/demandes-admin/moi').set(claire)
    expect(mine.body.request.status).toBe('REFUSEE')
    expect((await request(app).get('/admin/avis').set(claire)).status).toBe(403)
  })

  test('une demande incomplète est refusée', async () => {
    const res = await request(app).post('/demandes-admin').set(claire).send({ fonction: '', motif: 'court' })
    expect(res.status).toBe(400)
  })
})
