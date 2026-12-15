// Route inconnue.
const notFound = (req, res) => {
  res.status(404).json({ error: 'Route introuvable.' })
}

// Gestion centralisée des erreurs : un seul endroit pour répondre proprement.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Le corps de la requête n\'est pas un JSON valide.' })
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message })
  }
  console.error(err)
  res.status(500).json({ error: 'Erreur serveur, réessayez plus tard.' })
}

module.exports = { notFound, errorHandler }
