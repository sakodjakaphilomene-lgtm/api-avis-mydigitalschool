const app = require('./app')
const config = require('./lib/config')
const prisma = require('./lib/prisma')

const server = app.listen(config.port, () => {
  console.log(`API démarrée sur http://localhost:${config.port}`)
})

const shutdown = async () => {
  await prisma.$disconnect()
  server.close(() => process.exit(0))
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

module.exports = app
