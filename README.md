# Mo3allimAI

Assistant pédagogique pour apprendre l'**arabe** et découvrir la **culture marocaine**.
Il répond à partir de **vos propres cours** (PDF et DOCX) grâce à une recherche documentaire (RAG), et s'appuie sur un modèle de langage qui tourne **en local** avec Ollama.

**Site en ligne : [mo3allimai.vercel.app](https://mo3allimai.vercel.app)** · Projet réalisé en partenariat avec l'[Université Ibn Tofaïl](https://www.uit.ac.ma/).

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Comment ça marche](#comment-ça-marche)
- [Technologies](#technologies)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Lancement](#lancement)
- [Déploiement du site](#déploiement-du-site)
- [Configuration](#configuration)
- [API](#api)
- [Structure du projet](#structure-du-projet)
- [Limites connues](#limites-connues)
- [Équipe](#équipe)

---

## Fonctionnalités

- **Réponses basées sur vos cours** : les documents sont découpés, indexés, puis les passages les plus pertinents sont fournis au modèle.
- **Périmètre contrôlé** : un classificateur vérifie que la question concerne l'arabe ou la culture marocaine, sinon l'assistant décline poliment.
- **Personnalisation** : langue des réponses (fr, en, es, it, de, nl), profil (enseignant ou apprenant), niveau (débutant, intermédiaire, avancé) et centres d'intérêt.
- **Réponses en streaming** : le texte s'affiche au fur et à mesure de la génération.
- **Contrôle qualité** : une vérification après coup signale les erreurs d'arabe, d'accords en français ou de fausses traductions.
- **Filtres de sécurité** : suppression des fuites de sources (noms de fichiers, pages), de la translittération parasite et de l'arabe incohérent, correction automatique des élisions françaises.
- **Synthèse vocale** : lecture des réponses en arabe et en français (Piper hors ligne, avec repli sur gTTS).
- **Recommandations** de thèmes selon le profil, le niveau et l'historique.

---

## Comment ça marche

![Pipeline de Mo3allimAI](docs/pipeline_mo3allimai.png)

**Branche connaissances (en amont, une fois)**
1. Les cours (PDF/DOCX) sont découpés en extraits (chunks).
2. Chaque extrait est transformé en vecteur avec `bge-m3`.
3. Les vecteurs sont stockés dans ChromaDB, la base de connaissances.

**À chaque question**
1. Un classificateur vérifie que la question concerne l'arabe ou le Maroc. Sinon, une réponse fixe « hors périmètre » est renvoyée.
2. La question est transformée en vecteur avec `bge-m3`.
3. Une recherche par similarité (cosinus) récupère les 2 extraits les plus proches dans ChromaDB.
4. `qwen3:8b` génère la réponse à partir des extraits, du prompt système et du contexte personnalisé (langue, niveau, centres d'intérêt).
5. Une vérification contrôle l'arabe, les accords en français et les traductions, puis la réponse est affichée.

---

## Technologies

| Couche | Outils |
|---|---|
| Backend | Python, FastAPI, Uvicorn |
| LLM et embeddings | Ollama : `qwen3:8b` (chat) et `bge-m3` (embeddings) |
| Base vectorielle | ChromaDB |
| Lecture des cours | PyMuPDF (PDF), python-docx (DOCX) |
| Synthèse vocale | Piper TTS, gTTS, ffmpeg (via imageio-ffmpeg) |
| Frontend | React 19, React Router, Vite |

---

## Prérequis

- Python 3.10 ou plus
- Node.js 18 ou plus (pour le frontend React)
- [Ollama](https://ollama.com) installé et lancé

Téléchargez les deux modèles :

```bash
ollama pull qwen3:8b
ollama pull bge-m3
```

---

## Installation

```bash
git clone https://github.com/Hassan-ibbakh/Mo3allimAI.git
cd Mo3allimAI
```

**Backend**

```bash
cd chatbot
python -m venv venv
source venv/bin/activate        # Windows : venv\Scripts\activate
pip install -r requirements.txt
```

**Frontend**

```bash
cd ../frontend
npm install
npm run build
```

Une fois le build terminé, le serveur FastAPI sert automatiquement l'interface React sous `/app`.

---

## Lancement

**1. Ajouter vos cours**

Créez un dossier `cours/` dans `chatbot/` et placez-y vos fichiers `.pdf` et `.docx`.

**2. Indexer les cours**

```bash
cd chatbot
python ingest.py                 # ingestion normale
python ingest.py --reset         # vide l'index avant de tout réindexer
python ingest.py --cours-dir ./mon_dossier   # dossier source personnalisé
```

Les pages scannées ou illisibles sont détectées et ignorées automatiquement.

**3. Démarrer le serveur**

```bash
uvicorn chat_server:app --host 0.0.0.0 --port 8000
```

**4. Ouvrir l'application**

| Adresse | Contenu |
|---|---|
| `http://localhost:8000/` | Chatbot autonome |
| `http://localhost:8000/app` | Application React (accueil, connexion, choix du profil, chatbot) |
| `http://localhost:8000/api/health` | État d'Ollama, modèles et nombre de passages indexés |

**Développement du frontend** (rechargement à chaud) :

```bash
cd frontend
npm run dev
```

---

## Déploiement du site

Le frontend est déployé sur **Vercel** : [mo3allimai.vercel.app](https://mo3allimai.vercel.app).

- La configuration est dans `frontend/vercel.json` : le build est placé sous `/app` (comme sur le serveur FastAPI), la racine `/` redirige vers `/app/`, et toutes les routes React renvoient vers `index.html`.
- Le chatbot (FastAPI + Ollama) tourne sur une machine locale exposée par un tunnel (ngrok). Son adresse est lue au build dans la variable `VITE_CHATBOT_URL` (voir `frontend/.env.example`). Sur Vercel : *Settings → Environment Variables*.

```bash
cd frontend
vercel deploy --prod
```

---

## Configuration

Les modèles et l'adresse d'Ollama se règlent par variables d'environnement :

| Variable | Valeur par défaut | Rôle |
|---|---|---|
| `OLLAMA_HOST` | `http://localhost:11434` | Adresse du serveur Ollama |
| `CHAT_MODEL` | `qwen3:8b` | Modèle de conversation |
| `EMBED_MODEL` | `bge-m3:latest` | Modèle d'embeddings |
| `CHAT_THINK` | *(non défini)* | `false` coupe la « réflexion » cachée de qwen3 : réponses bien plus rapides sur un PC sans carte graphique |

Sur un petit PC (8 Go de mémoire, sans carte graphique), utilisez un modèle léger et coupez la réflexion, par exemple `CHAT_MODEL=qwen3:1.7b CHAT_THINK=false`. La qualité des réponses en arabe est alors nettement moins bonne qu'avec `qwen3:8b`.

Côté frontend :

| Variable | Rôle |
|---|---|
| `VITE_CHATBOT_URL` | Adresse publique du serveur du chatbot, chargée dans la page `/chatbot` |

Exemple :

```bash
CHAT_MODEL=qwen3:8b OLLAMA_HOST=http://localhost:11434 uvicorn chat_server:app --port 8000
```

Paramètres d'indexation (dans `ingest.py`) : découpage en passages de 900 caractères avec 150 de chevauchement. Le serveur récupère les 2 passages les plus proches pour chaque question.

---

## API

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/health` | Vérifie Ollama, les modèles et l'index |
| `GET` | `/api/topics` | Liste des centres d'intérêt disponibles |
| `GET` | `/api/recommend` | Recommandations selon profil, niveau et historique |
| `POST` | `/api/chat` | Question au chatbot, réponse en streaming (SSE) |
| `POST` | `/api/tts` | Synthèse vocale, renvoie un fichier WAV |

Exemple de requête pour `/api/chat` :

```json
{
  "message": "Comment dit-on « bonjour » en arabe ?",
  "history": [],
  "language": "fr",
  "profile": "learner",
  "level": "debutant",
  "interests": ["sport"]
}
```

Le flux SSE renvoie des événements `token` (morceaux de texte), éventuellement `correction` (note de vérification), `error`, puis `done`.

Limites appliquées par le serveur (exposé publiquement via le tunnel) : message de 4 000 caractères au plus, historique limité aux 40 derniers messages `user`/`assistant` (les autres rôles sont ignorés), texte de synthèse vocale de 8 000 caractères au plus. Une requête trop longue reçoit une erreur `422`.

---

## Structure du projet

```
Mo3allimAI/
├── docs/                    Schéma du pipeline
├── chatbot/                 Backend Python
│   ├── chat_server.py       Serveur FastAPI, prompts, filtres, routes
│   ├── ingest.py            Indexation des cours dans ChromaDB
│   ├── ollama_utils.py      Appels à l'API Ollama (chat, embeddings)
│   ├── tts_utils.py         Synthèse vocale (Piper, gTTS)
│   ├── interests_config.py  Centres d'intérêt et mots-clés
│   ├── personalization.js   Personnalisation côté navigateur
│   ├── static/              Chatbot autonome (page servie sur « / »)
│   ├── landingpage/         Page de présentation statique
│   └── requirements.txt
└── frontend/                Application React (Vite)
    ├── src/pages/           Accueil, connexion, inscription, profil, chatbot, 404
    ├── src/components/      Sections de la page d'accueil, icônes (Icon.jsx)
    ├── src/utils/account.js Compte local (mot de passe haché)
    ├── public/              Images, favicon, image d'aperçu (og-image.jpg)
    └── vercel.json          Configuration du déploiement Vercel
```

---

## Limites connues

- La qualité de l'arabe généré dépend du modèle local utilisé. Les erreurs de langue viennent des capacités du modèle, pas du code : les filtres et la vérification a posteriori en réduisent l'impact sans l'éliminer.
- Les réponses sont plus pertinentes quand les cours indexés sont des fichiers texte propres (les scans sont ignorés).
- Le repli gTTS nécessite une connexion Internet.
- Les comptes sont gérés uniquement dans le navigateur (`localStorage`) : un compte par appareil, sans synchronisation. Le mot de passe y est stocké sous forme de hachage SHA-256 salé, jamais en clair, mais il ne s'agit pas d'une authentification serveur.
- Le chatbot n'est joignable que lorsque le serveur local et le tunnel ngrok sont lancés.

---

## Équipe

- **Conception et développement** : LATIFI Noura, LAAFAR Othman, LASSANA Kouma, IBBAKH Hassan
- **Encadrement** : Nabil EL MOUTAWAKIL EL ALAMI — CEO de [M2N Link Solutions](https://m2nlinksolutions.com), président de l'[AMIIA](https://www.amiia.ma/)
- **Partenaire académique** : [Université Ibn Tofaïl](https://www.uit.ac.ma/), Kénitra
