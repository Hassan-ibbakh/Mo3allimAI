# Mo3allimAI — Frontend

Application React (Vite) de Mo3allimAI : page d'accueil, inscription, connexion, choix du profil et page du chatbot.

En ligne : [mo3allimai.vercel.app](https://mo3allimai.vercel.app)

## Commandes

```bash
npm install        # dépendances
npm run dev        # serveur de développement : http://localhost:5173/app/
npm run lint       # ESLint
npm run build      # build de production dans dist/
```

L'application est servie sous `/app/` (`base` dans `vite.config.js`), aussi bien par le serveur FastAPI du dossier `chatbot/` que sur Vercel.

## Configuration

Copiez `.env.example` en `.env.local` et renseignez :

| Variable | Rôle |
|---|---|
| `VITE_CHATBOT_URL` | Adresse publique du serveur du chatbot (tunnel ngrok, serveur…) |

## Organisation

| Dossier | Contenu |
|---|---|
| `src/pages/` | Pages routées : accueil, inscription, connexion, profil, chatbot, 404 |
| `src/components/` | Sections de la page d'accueil, `Icon.jsx` (icônes SVG) |
| `src/utils/account.js` | Compte local stocké dans le navigateur (mot de passe haché) |
| `public/` | Favicon, images, image d'aperçu pour les réseaux sociaux |

## Déploiement

`vercel.json` construit l'application dans `dist/app`, redirige `/` vers `/app/` et renvoie toutes les routes React vers `index.html`.

```bash
vercel deploy --prod
```
