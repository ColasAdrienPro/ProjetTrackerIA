# DevTrack Pro (v1)

Application web de suivi de productivité en temps réel (v1).

## Démarrer

Prérequis: Node.js.

```powershell
cd client
npm install
npm run dev
```

Ouvre:
- `http://localhost:3000/tracker` (développeur)
- `http://localhost:3000/dashboard` (superviseur)

## API

- `POST /api/interval`
- `GET /api/report`
- `GET /api/export.csv`

## Limitation (v1)

Web-only: sans extension navigateur, le suivi est fiable uniquement dans l’onglet où l’app est ouverte. Quand l’onglet est caché, v1 approxime “hors onglet” en `web`.

