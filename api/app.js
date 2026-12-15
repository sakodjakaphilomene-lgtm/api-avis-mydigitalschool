const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const config = require('./lib/config')
const routes = require('./routes')
const openapi = require('./docs/openapi.json')
const { notFound, errorHandler } = require('./middleware/error.middleware')

const app = express()

// Derrière l'hébergeur (Vercel), l'adresse IP du visiteur est dans X-Forwarded-For.
app.set('trust proxy', 1)

// En-têtes de sécurité HTTP (la page /docs a besoin de ses propres règles).
const helmetDefault = helmet()
const helmetDocs = helmet({ contentSecurityPolicy: false })
app.use((req, res, next) => (req.path.startsWith('/docs') ? helmetDocs : helmetDefault)(req, res, next))

// Seul le front (FRONT_URL) et le développement local peuvent appeler l'API depuis un navigateur.
const allowedOrigins = [config.frontUrl, 'http://localhost:3000']
app.use(cors({ origin: allowedOrigins }))

app.use(express.json({ limit: '20kb' }))

// Documentation interactive de l'API (Swagger UI chargé depuis un CDN)
app.get('/docs/openapi.json', (req, res) => res.json(openapi))
app.get('/docs', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>API Avis MyDigitalSchool - documentation</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css">
</head>
<body>
  <div id="swagger"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>SwaggerUIBundle({ url: '/docs/openapi.json', dom_id: '#swagger' })</script>
</body>
</html>`)
})

app.use('/', routes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
