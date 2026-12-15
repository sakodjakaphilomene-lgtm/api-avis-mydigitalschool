const crypto = require('crypto')
const request = require('supertest')
const app = require('../app')
const { prisma, resetDatabase } = require('./setup')

const user = { name: 'Camille', email: 'camille@exemple.fr', password: 'MotDePasse1' }

beforeEach(resetDatabase)
afterAll(() => prisma.$disconnect())

describe('Inscription', () => {
  test('crée un compte et renvoie un jeton', async () => {
    const res = await request(app).post('/register').send(user)
    expect(res.status).toBe(201)
    expect(res.body.token).toBeDefined()
    expect(res.body.user).toMatchObject({ name: 'Camille', email: user.email, role: 'USER' })
    expect(res.body.user.password).toBeUndefined()
  })

  test('le mot de passe est stocké chiffré', async () => {
    await request(app).post('/register').send(user)
    const saved = await prisma.user.findUnique({ where: { email: user.email } })
    expect(saved.password).not.toBe(user.password)
    expect(saved.password.startsWith('$argon2')).toBe(true)
  })

  test('refuse un e-mail déjà utilisé', async () => {
    await request(app).post('/register').send(user)
    const res = await request(app).post('/register').send({ ...user, email: 'CAMILLE@exemple.fr' })
    expect(res.status).toBe(409)
  })

  test('refuse un mot de passe trop faible', async () => {
    const res = await request(app).post('/register').send({ ...user, password: 'abcdefgh' })
    expect(res.status).toBe(400)
  })

  test('refuse un e-mail invalide', async () => {
    const res = await request(app).post('/register').send({ ...user, email: 'pas-un-email' })
    expect(res.status).toBe(400)
  })
})

describe('Connexion', () => {
  beforeEach(() => request(app).post('/register').send(user))

  test('connecte avec les bons identifiants', async () => {
    const res = await request(app).post('/login').send({ email: user.email, password: user.password })
    expect(res.status).toBe(200)
    const me = await request(app).get('/me').set('Authorization', `Bearer ${res.body.token}`)
    expect(me.body.email).toBe(user.email)
  })

  test('même message si l\'e-mail ou le mot de passe est faux', async () => {
    const wrongPassword = await request(app).post('/login').send({ email: user.email, password: 'Mauvais123' })
    const unknownEmail = await request(app).post('/login').send({ email: 'inconnu@exemple.fr', password: 'Mauvais123' })
    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(wrongPassword.body.error).toBe(unknownEmail.body.error)
  })

  test('/me refuse un jeton invalide', async () => {
    const res = await request(app).get('/me').set('Authorization', 'Bearer faux-jeton')
    expect(res.status).toBe(401)
  })
})

describe('Mot de passe oublié', () => {
  beforeEach(() => request(app).post('/register').send(user))

  test('même réponse que le compte existe ou non', async () => {
    const known = await request(app).post('/forgot-password').send({ email: user.email })
    const unknown = await request(app).post('/forgot-password').send({ email: 'inconnu@exemple.fr' })
    expect(known.status).toBe(200)
    expect(known.body).toEqual(unknown.body)
    expect(await prisma.passwordResetToken.count()).toBe(1)
  })

  test('on ne peut plus changer un mot de passe avec seulement un e-mail', async () => {
    const res = await request(app).post('/reset-password').send({ email: user.email, newPassword: 'Pirate1234' })
    expect(res.status).toBe(400)
  })

  test('le lien reçu permet de changer le mot de passe une seule fois', async () => {
    const saved = await prisma.user.findUnique({ where: { email: user.email } })
    const token = 'jeton-de-test'
    await prisma.passwordResetToken.create({
      data: {
        tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
        userId: saved.id,
        expiresAt: new Date(Date.now() + 60000),
      },
    })

    const first = await request(app).post('/reset-password').send({ token, newPassword: 'Nouveau1234' })
    expect(first.status).toBe(200)
    const login = await request(app).post('/login').send({ email: user.email, password: 'Nouveau1234' })
    expect(login.status).toBe(200)

    const second = await request(app).post('/reset-password').send({ token, newPassword: 'Encore1234' })
    expect(second.status).toBe(400)
  })

  test('un lien expiré est refusé', async () => {
    const saved = await prisma.user.findUnique({ where: { email: user.email } })
    const token = 'jeton-expire'
    await prisma.passwordResetToken.create({
      data: {
        tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
        userId: saved.id,
        expiresAt: new Date(Date.now() - 1000),
      },
    })
    const res = await request(app).post('/reset-password').send({ token, newPassword: 'Nouveau1234' })
    expect(res.status).toBe(400)
  })
})
