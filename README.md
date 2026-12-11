# Avis MyDigitalSchool — API

API REST de l'application d'avis MyDigitalSchool : gestion des avis (avec validation avant publication) et des comptes utilisateurs. Le front qui l'utilise est dans le dépôt [front-avis-mydigitalschool](https://github.com/sakodjakaphilomene-lgtm/front-avis-mydigitalschool).

## Fonctionnalités
- Lire tous les avis ou un avis précis
- Ajouter, modifier, supprimer un avis
- Autoriser un avis avant sa publication
- Inscription et connexion (mots de passe chiffrés avec Argon2)
- Mot de passe oublié : envoi d'un lien par e-mail (Nodemailer), puis réinitialisation

## Routes principales
| Méthode | Route | Rôle |
|---|---|---|
| GET | `/avis` | liste des avis |
| GET | `/avis/:id` | un avis |
| POST | `/add/avis` | ajouter un avis |
| PUT | `/avis/:id` | modifier un avis |
| PUT | `/autoriser/avis/:id` | autoriser un avis |
| DELETE | `/avis/:id` | supprimer un avis |
| POST | `/register` | inscription |
| POST | `/login` | connexion |
| POST | `/forgot-password` | demander un lien de réinitialisation |
| POST | `/reset-password` | changer le mot de passe |

## Technologies
Node.js, Express 5, Prisma, PostgreSQL, Argon2, Nodemailer.

## Structure
```
api/
  index.js       point d'entrée du serveur
  routes/        routes
  controllers/   logique de chaque route
  middleware/    vérifications avant les contrôleurs
  prisma/        schéma de la base de données
  lib/           envoi d'e-mails
```

## Lancer le projet en local
```bash
cd api
npm install
# créer un fichier .env avec DATABASE_URL (PostgreSQL), EMAIL_SMTP et EMAIL_PASSWORD
npm start
```

---

© 2026 DJAKA
