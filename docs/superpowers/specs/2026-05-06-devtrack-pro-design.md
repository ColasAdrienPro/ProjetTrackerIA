# DevTrack Pro (v1) — Design

**Date:** 2026-05-06  
**Source docs:** `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/UI_GUIDELINES.md`, `.cursorrules`

## Goal

Construire une application **web-only** qui mesure automatiquement le temps passé dans 4 catégories et fournit un **dashboard superviseur** avec rapports et export CSV.

Catégories v1:

- `coding`
- `web`
- `communication`
- `idle` (après 180s sans souris/clavier)

## Scope (v1)

### In-scope

- **Tracking côté navigateur**: écouteurs souris/clavier + détection d’inactivité (180s) + détection d’onglet visible/caché.
- **Découpage en intervalles** (start/end) et envoi au serveur.
- **API serveur**:
  - `POST /api/interval` (ingestion)
  - `GET /api/report` (agrégats jour + 7 jours)
  - `GET /api/export.csv` (CSV `date,category,duration_seconds`)
- **Stockage SQLite** (fichier local) avec table `intervals` et index.
- **Dashboard superviseur**:
  - totaux par catégorie (jour courant)
  - totaux par catégorie (semaine courante)
  - pie/donut chart (répartition)
  - bar chart (7 derniers jours)
  - bouton **Export CSV**
- **UI Tailwind** alignée sur `docs/UI_GUIDELINES.md`.

### Out-of-scope (v1)

- Multi-utilisateurs, multi-projets, gestion avancée.
- Mobile/desktop natif.
- Intégrations externes (Jira/Trello/etc).
- Distinction “application/site courant” précise (nécessiterait extension/agent).

## Key product constraint (web-only)

Sans extension navigateur, l’app ne peut observer que:

- l’activité **dans l’onglet où l’app est ouverte**
- l’état **visible/caché** de cet onglet

Décision v1:

- Quand l’onglet tracker devient **caché**, on ferme l’intervalle courant et on ouvre un intervalle `web` (approximation “hors onglet”).
- C’est une limitation assumée et documentée (v1).

## High-level architecture

Approche **Next.js fullstack** (UI + API) tout en respectant la séparation `client/` + `server/` indiquée dans `.cursorrules`:

- `client/` = app Next.js (pages + composants UI + modules “tracker”).
- `server/` = modules TypeScript (DB + services) consommés par les routes API Next.

## Project structure

### Client (Next.js)

- `client/src/activity-tracker.ts`
  - écouteurs `mousemove`, `mousedown`, `keydown`, `touchstart`
  - gestion idle (timer 180s)
  - gestion `visibilitychange`
  - ouverture/fermeture d’intervalles et emission vers `data-sender`
- `client/src/category-detector.ts`
  - dérive une catégorie en fonction du contexte minimal disponible:
    - `idle` si inactif
    - `web` si onglet caché (approx v1)
    - sinon `coding` / `communication` via heuristiques simples sur `document.title` + `location.hostname`
- `client/src/data-sender.ts`
  - envoi des intervalles “fermés” via `fetch('/api/interval')`
  - retry simple et file d’attente en mémoire (v1)
- Pages:
  - `/tracker` (widget développeur)
  - `/dashboard` (superviseur)

### Server (modules)

- `server/server.ts`
  - non utilisé comme point d’entrée (Next gère HTTP), mais conservé comme référence si on externalise plus tard.
  - Dans v1, on garde l’API dans `client/src/app/api/`* et on met la logique dans les services.
- `server/db.ts`
  - ouverture de la DB SQLite et helpers
- `server/interval-service.ts`
  - validation:
    - `started_at < ended_at`
    - durée max raisonnable (ex. < 24h)
    - `category` dans l’enum
  - insertion dans SQLite
  - agrégations jour / 7 jours
- `server/export-service.ts`
  - génération CSV: `date,category,duration_seconds`
- `server/schema.sql`
  - table `intervals` + index

## Data model

### Interval (API payload)

```ts
export type Category = 'coding' | 'web' | 'communication' | 'idle';

export interface IntervalPayload {
  userId: string;
  startedAt: string; // ISO
  endedAt: string;   // ISO
  category: Category;
  userAgentId: string;
}
```

### SQLite schema

Table `intervals`:

- `id` (INTEGER PRIMARY KEY)
- `user_id` (TEXT)
- `user_agent_id` (TEXT)
- `started_at` (TEXT/ISO)
- `ended_at` (TEXT/ISO)
- `category` (TEXT)

Index:

- `(user_id)`
- `(started_at)`
- `(category)`

## API design

### POST `/api/interval`

- Body: `IntervalPayload`
- Response: `{ ok: true }` ou erreur 4xx avec message.

### GET `/api/report`

- Query:
  - `userId` (optionnel, défaut `dev`)
  - `from` (ISO, optionnel)
  - `to` (ISO, optionnel)
- Response (v1):

```json
{
  "today": { "coding": 123, "web": 45, "communication": 67, "idle": 89 },
  "week":  { "coding": 1000, "web": 200, "communication": 150, "idle": 50 },
  "last7Days": [
    { "date": "2026-05-06", "coding": 123, "web": 45, "communication": 67, "idle": 89 }
  ]
}
```

### GET `/api/export.csv`

- Query: `userId` (optionnel)
- Headers: `Content-Type: text/csv`, `Content-Disposition: attachment; filename="devtrack-export.csv"`

## Dashboard UI (v1)

- Stack: Tailwind (tokens `docs/UI_GUIDELINES.md`)
- Composants:
  - Sidebar + TopBar
  - KPI cards: total today, ratio active/idle, etc. (valeurs calculées depuis report)
  - Donut chart (répartition aujourd’hui)
  - Bar chart (7 jours)
  - Tableau historique simple (optionnel v1, non bloquant)
  - Bouton Export CSV

## Tracking logic (v1)

Règles:

- Toute interaction (mouse/key) = “activité”
- Après 180s sans interaction = `idle`
- `visibilitychange`:
  - si `document.hidden === true`: ferme l’intervalle courant, ouvre `web`
  - si redevient visible: ouvre un nouvel intervalle basé sur heuristique (`coding`/`communication`/`web`)

Heuristiques `coding` vs `communication`:

- `communication`: hostname/title contient `mail`, `gmail`, `outlook`, `discord`, `slack`, `teams`
- `coding`: hostname/title contient `localhost`, `github`, `gitlab`, `vscode`, `codespaces`, `stackblitz` (simple)
- fallback: `web`

## Error handling / reliability

- Envoi intervalle: retry exponentiel simple (max 3) + conservation en mémoire si offline.
- Validation serveur: rejeter les intervalles invalides (timestamps) et renvoyer 400.

## Security (v1)

Optionnel: pas d’auth initialement. Préparer une clé API simple plus tard.

## Test strategy (v1)

- Unit tests services (`interval-service`, `export-service`).
- Tests API (routes Next) via `fetch` sur server de test ou tests unitaires des handlers.
- Tests “tracker” unitaires sur la logique de découpage d’intervalles (sans DOM complet).

