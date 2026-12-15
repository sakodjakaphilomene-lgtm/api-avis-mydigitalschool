const argon2 = require('argon2')

// Les mots de passe ne sont jamais stockés en clair : on garde une empreinte Argon2.
const hashPassword = (password) => argon2.hash(password)

const verifyPassword = (password, hash) => argon2.verify(hash, password)

module.exports = { hashPassword, verifyPassword }
