# Lenify 🎵

> Remixez vos sons préférés avec l'IA

## Installation

```bash
# 1. Installe les dépendances
npm install

# 2. Configure ta clé API
# Ouvre le fichier .env.local et colle ta clé MusicGPT :
# MUSICGPT_API_KEY=ta_cle_ici

# 3. Lance le serveur de développement
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000) dans ton navigateur.

## Structure du projet

```
lenify/
├── app/
│   ├── page.tsx              → Page d'accueil (créer un remix)
│   ├── library/page.tsx      → Page "Mes Musiques"
│   ├── share/[id]/page.tsx   → Page de partage
│   ├── api/
│   │   ├── remix/route.ts    → API MusicGPT Remix
│   │   └── youtube-info/     → Récupère titre YouTube
│   └── globals.css
├── components/
│   └── Navbar.tsx
├── .env.local                ← ⚠️ Mets ta clé API ici
└── package.json
```

## Clé API

1. Va sur [docs.musicgpt.com](https://docs.musicgpt.com)
2. Crée un compte et récupère ta clé API
3. Colle-la dans `.env.local` :

```
MUSICGPT_API_KEY=ta_cle_ici
```

## Déploiement (Vercel)

```bash
npm install -g vercel
vercel
```

N'oublie pas d'ajouter `MUSICGPT_API_KEY` dans les variables d'environnement Vercel.
