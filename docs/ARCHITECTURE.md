## 1. Vue d’ensemble de l’architecture

L’application suit le modèle classique **client–serveur** web.

### 1.1 Schéma global

[Browser] [Serveur + Base de données]  
│ │  
│ 1. Événements souris/clavier │  
│ 2. Données de suivi envoyées │  
│ 3. API pour rapports / export CSV │  
│ │  
│ ←──────────────────────→ │  
│ HTTP / WebSockets │  
│ │  
└────────────────────────────────────────┘

### 1.2 Composants principaux

- Client navigateur (suivi automatique + tableau de bord).
- API serveur (enregistrement du temps, lectures, export CSV).
- Base de données (stockage des périodes d’activité).
- Frontend “dashboard” pour le superviseur.

---

## 2. Architecture client (navigateur)

Responsable : suivre l’activité en temps réel, classer, envoyer les données au serveur.

### 2.1 Modules principaux

- `activity-tracker.ts`  
  - Capture les événements `mousemove`, `mousedown`, `keydown`, etc.
  - Déclenche le timeout d’inactivité (3 minutes).
  - Maintient l’état courant : `état` + `catégorie` + `timestamp début`.
- `category-detector.ts`  
  - Détermine la catégorie `codage`, `web`, `communication`, `inactivité`) à partir :
    - du titre de l’onglet,
    - de l’URL,
    - de l’activité (ou inactivité).
  - Produit un objet `Interval` :  
    ```ts

    { 

      startedAt: Date,

      endedAt: Date,

      category: 'coding' | 'web' | 'communication' | 'idle',

      userAgentId: string

    }

    ```
- `data-sender.ts`  
  - Envoie les intervalles fermés au serveur (HTTP ou WebSocket).
  - Gère les erreurs réseau et les file d’attente locales si besoin.
- `dashboard.tsx` (superviseur)  
  - Consulte l’API pour charger les données.
  - Affiche tableaux, graphiques et export CSV.

---

## 3. Architecture serveur

Le serveur expose une API pour stocker, lire et exporter les données.

### 3.1 Tech stack (exemples)

- Backend : Node.js (Express / Fastify) ou Deno / Bun.
- Base de données : PostgreSQL ou SQLite (simple, adapté à un seul développeur).
- Langage : TypeScript recommandé pour la cohérence avec le frontend.

### 3.2 Composants principaux

- `server.ts`  
  - Point d’entrée HTTP / WebSocket.
  - Routes :
    - `POST /api/interval` pour enregistrer un intervalle.
    - `GET /api/report` pour récupérer les données par jour/catégorie.
    - `GET /api/export.csv` pour le téléchargement CSV.
- `interval-service.ts`  
  - Valide et normalise les intervalles.
  - Enregistre dans la base de données.
  - Propose des agrégations par :
    - date
    - catégorie
    - développeur.
- `export-service.ts`  
  - Génère le CSV avec colonnes :
    - `date`
    - `category`
    - `duration_seconds`
  - Envoie un `Content-Type: text/csv` avec le bon nom de fichier.
- `auth-service.ts` (optionnel pour v1)  
  - Middleware simple (JWT, cookie, ou clé API) pour limiter l’accès au tableau de bord.

---

## 4. Base de données schema

Un schéma simple suffit pour un seul développeur suivi.

### 4.1 Table `users` (optionnel)

```sql

CREATE TABLE users (

  id           TEXT PRIMARY KEY,

  email        TEXT NOT NULL,

  role         TEXT NOT NULL CHECK (role IN ('developer', 'supervisor'))

);

```

### 4.2 Table `intervals`

```sql

CREATE TABLE intervals (

  id                 SERIAL PRIMARY KEY,

  user_id            TEXT NOT NULL, -- référence developers

  started_at         TIMESTAMP NOT NULL,

  ended_at           TIMESTAMP NOT NULL,

  category           TEXT NOT NULL  -- 'coding', 'web', 'communication', 'idle'

);

```

### 4.3 Indices utiles

```sql

CREATE INDEX idx_intervals_user_id          ON intervals(user_id);

CREATE INDEX idx_intervals_started_at       ON intervals(started_at);

CREATE INDEX idx_intervals_category         ON intervals(category);

```

---

## 5. Flux de données en temps réel

### 5.1 Détection et classification (client)

1. Le navigateur charge l’application de suivi.
2. Le `activity-tracker` démarre les écouteurs d’événements.
3. Tant qu’il y a une interaction, l’état reste `activité`.
4. Après 180 secondes sans événement, `interval` est fermé et envoyé au serveur, avec `category = 'idle'`.
5. Quand une interaction reprend, un nouveau `interval` est ouvert avec la catégorie adaptée `coding`, `web`, `communication`).

### 5.2 Persistant et agrégation (serveur)

1. Le serveur reçoit l`interval` via `POST /api/interval`.
2. Le `interval-service` valide les timestamps.
3. L’enregistrement est inséré dans la table `intervals`.
4. Pour le dashboard, les données agrégées sont calculées via requêtes :
  - `SELECT SUM(ended_at - started_at) ... GROUP BY date, category`.
  - Ces agrégats sont renvoyés au frontend.

---

## 6. Dashboard / Superviseur

Le frontend dashboard est une SPA web simple.

### 6.1 Pages principales

- `/dashboard`  
  - Affiche les temps totaux par catégorie pour la journée.
  - Affiche un graphique circulaire (pie chart).
  - Affiche un graphique en barres des 7 derniers jours.
- `/history`  
  - Vue détaillée par jour.
  - Option de filtre par catégorie.
- `/export`  
  - Bouton “Export CSV” → appelle `GET /api/export.csv`.

### 6.2 Librairies conseillées

- Frontend : React / Vite ou Astro (simple, léger).
- Graphiques : Chart.js ou Recharts.
- CDN ou package manager pour gérer les dépendances.

---

## 7. Contraintes et bonnes pratiques

- L’application est **web only** ; pas de mobile native ni de desktop agent.
- La détection doit rester **non intrusive** : éviter de spammer le serveur avec trop de requêtes.
- Privilégier les envois groupés d’intervalles (ex. toutes les 5–10 minutes) si le trafic devient élevé.
- Loguer les erreurs côte serveur pour déboguer les problèmes de suivi.
- Garder un horodatage précis (UTC) pour comparer les jours.

---

## 8. Points d’extension futurs

- Suivi de plusieurs développeurs (ajouter une table `developers` et ajuster `user_id`).
- Intégration avec des outils externes (Jira, Trello, GitHub, etc.).
- Mode “pause/break” géré manuellement par le développeur.
- Webhooks ou alertes (ex. Slack) pour certaines situations (trop d’inactivité, temps élevé).

---

## 9. Comment utiliser ce fichier avec Cursor

- Ouvre `architecture.md` dans Cursor.
- Identifie chaque section comme une cible pour :
  - générer le code `PRD → code`).
  - compléter le schéma de base de données.
  - implémenter les handlers API `POST /api/interval`).
- Utilise les modules nommés `activity-tracker.ts`, `interval-service.ts`, etc.) pour créer les fichiers source correspondants.