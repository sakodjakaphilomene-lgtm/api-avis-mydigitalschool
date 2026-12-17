# Avis MyDigitalSchool — API

API REST de l'application d'avis MyDigitalSchool. Les étudiants créent un compte et déposent un avis sur leur formation ; un administrateur valide chaque avis avant sa publication.

Le front qui utilise cette API est dans le dépôt [front-avis-mydigitalschool](https://github.com/sakodjakaphilomene-lgtm/front-avis-mydigitalschool).

- **Démo :** [front-avis-mydigitalschool.vercel.app](https://front-avis-mydigitalschool.vercel.app)
- **Documentation interactive de l'API :** [/docs](https://api-avis-mydigitalschool-h82z.vercel.app/docs)

## Fonctionnalités
- Inscription et connexion avec un jeton **JWT** (mots de passe chiffrés avec **Argon2**)
- Deux rôles : **utilisateur** (dépose, modifie et supprime ses avis) et **administrateur** (valide ou retire les avis)
- Accès administrateur sur **demande** : impossible de s'inscrire comme administrateur ; un membre de l'équipe fait une demande (fonction + motif) qu'un administrateur existant accepte ou refuse. Le rôle est revérifié dans la base à chaque action d'administration.
- Avis publics : seuls les avis validés sont visibles, avec la note moyenne
- Mot de passe oublié : lien **à usage unique**, valable 30 minutes, envoyé par e-mail
- Sécurité : contrôle des données reçues, limite de tentatives sur la connexion, en-têtes HTTP de sécurité (Helmet), CORS limité au front
- 30 tests automatiques lancés par GitHub Actions à chaque modification

## Routes
| Méthode | Route | Accès | Rôle |
|---|---|---|---|
| POST | `/register` | public | créer un compte |
| POST | `/login` | public | se connecter (renvoie un jeton) |
| GET | `/me` | connecté | profil |
| POST | `/forgot-password` | public | recevoir un lien de réinitialisation |
| POST | `/reset-password` | public (avec le lien) | choisir un nouveau mot de passe |
| GET | `/avis` | public | avis publiés et note moyenne |
| GET | `/avis/:id` | public | un avis publié |
| POST | `/avis` | connecté | déposer un avis (en attente) |
| PUT | `/avis/:id` | auteur ou admin | modifier un avis |
| DELETE | `/avis/:id` | auteur ou admin | supprimer un avis |
| GET | `/mes-avis` | connecté | mes avis et leur statut |
| GET | `/admin/avis` | admin | tous les avis (`?statut=attente`) |
| PUT | `/admin/avis/:id/valider` | admin | publier un avis |
| PUT | `/admin/avis/:id/refuser` | admin | retirer un avis |
| POST | `/demandes-admin` | connecté | demander l'accès administrateur (fonction + motif) |
| GET | `/demandes-admin/moi` | connecté | état de ma demande |
| GET | `/admin/demandes` | admin | demandes d'accès (`?statut=attente`) |
| PUT | `/admin/demandes/:id/accepter` | admin | accepter : le compte devient administrateur |
| PUT | `/admin/demandes/:id/refuser` | admin | refuser la demande |

## Technologies
Node.js, Express 5, Prisma, PostgreSQL (Neon), Argon2, JSON Web Token, Nodemailer, Helmet, Jest et Supertest, GitHub Actions, Vercel.

## Structure
```
api/
  index.js        démarrage du serveur
  app.js          configuration d'Express (sécurité, routes, erreurs)
  routes/         liste des routes et protections
  controllers/    logique des comptes et des avis
  middleware/     authentification, vérification des données, erreurs
  lib/            Prisma, Argon2, JWT, e-mails, configuration
  prisma/         schéma, migrations et données de démonstration
  docs/           description OpenAPI de l'API
  tests/          tests automatiques
```

## Base de données
Trois tables : `User` (avec un rôle `USER` ou `ADMIN`), `Review` (liée à son auteur, champ `approved`) et `PasswordResetToken` (seule l'empreinte du jeton est enregistrée).

## Lancer le projet en local
```bash
cd api
npm install
cp .env.example .env      # puis remplir DATABASE_URL et JWT_SECRET
npx prisma migrate dev    # crée les tables
npm run seed              # compte admin + avis de démonstration
npm run dev               # http://localhost:5000
npm test                  # tests automatiques
```

---

© 2026 DJAKA
