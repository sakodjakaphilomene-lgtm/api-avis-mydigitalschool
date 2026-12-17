// Prépare une base de test vide avant chaque fichier de tests.
const prisma = require('../lib/prisma')

const resetDatabase = async () => {
  await prisma.adminRequest.deleteMany()
  await prisma.passwordResetToken.deleteMany()
  await prisma.review.deleteMany()
  await prisma.user.deleteMany()
}

module.exports = { prisma, resetDatabase }
