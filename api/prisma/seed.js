// Données de démonstration : un compte administrateur, un compte étudiant et quelques avis.
// Lancement : npm run seed  (les mots de passe viennent de ADMIN_PASSWORD et DEMO_PASSWORD)
// Avec --comptes-seulement (utilisé au déploiement), seuls les comptes sont créés :
// les avis d'exemple ne servent qu'en local, pour ne pas publier de faux avis sur le site en ligne.
const prisma = require('../lib/prisma')
const { hashPassword, verifyPassword } = require('../lib/argon2')
require('../lib/config')

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@avis-mds.fr'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin1234'
const DEMO_EMAIL = 'etudiant@avis-mds.fr'
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Etudiant1234'

const reviews = [
  { name: 'Camille', formation: 'BTS SIO', rating: 5, description: 'Des cours très concrets, beaucoup de projets en groupe et des formateurs disponibles quand on bloque.' },
  { name: 'Yanis', formation: 'Bachelor Développeur Web', rating: 4, description: 'Bonne ambiance et bon rythme en alternance. Le suivi entreprise pourrait être un peu plus régulier.' },
  { name: 'Inès', formation: 'BTS SIO', rating: 4, description: 'J\'ai appris à travailler en équipe avec Git et à présenter mes projets à l\'oral, très utile pour les entretiens.' },
  { name: 'Lucas', formation: 'Bachelor Marketing Digital', rating: 3, description: 'Contenu intéressant, mais certains cours manquaient d\'exemples pratiques au premier semestre.' },
  { name: 'Sarah', formation: 'Mastère Data & IA', rating: 5, description: 'Des intervenants qui viennent du métier et des cas réels. On se sent vraiment préparé.' },
]

// Crée le compte, ou remet le bon rôle et le mot de passe prévu s'il a changé dans la configuration.
const upsertUser = async (email, name, password, role) => {
  const existing = await prisma.user.findUnique({ where: { email } })
  if (!existing) {
    return prisma.user.create({ data: { email, name, role, password: await hashPassword(password) } })
  }
  const data = { role }
  if (!(await verifyPassword(password, existing.password))) data.password = await hashPassword(password)
  return prisma.user.update({ where: { email }, data })
}

const main = async () => {
  await upsertUser(ADMIN_EMAIL, 'Administration', ADMIN_PASSWORD, 'ADMIN')
  const student = await upsertUser(DEMO_EMAIL, 'Étudiant démo', DEMO_PASSWORD, 'USER')

  const accountsOnly = process.argv.includes('--comptes-seulement')
  if (!accountsOnly && (await prisma.review.count()) === 0) {
    for (const [i, review] of reviews.entries()) {
      await prisma.review.create({
        data: { ...review, approved: true, date: new Date(Date.now() - i * 86400000 * 6) },
      })
    }
    await prisma.review.create({
      data: { name: student.name, formation: 'BTS SIO', rating: 4, description: 'Avis en attente de validation, pour tester l\'espace administrateur.', userId: student.id },
    })
  }
  console.log('Données de démonstration prêtes.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
