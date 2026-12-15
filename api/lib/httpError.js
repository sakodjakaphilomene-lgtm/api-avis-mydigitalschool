// Erreur "métier" avec un code HTTP, attrapée par le middleware d'erreurs.
class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

module.exports = HttpError
