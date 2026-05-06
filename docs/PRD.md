# PRD — Application de suivi de productivité en temps réel

Ce document décrit l’application de suivi en temps réel du temps passé sur un projet, destinée à être lue par Cursor et utilisée comme base de génération de code.

---

## 1. Overview

L’application est une solution web de suivi de productivité en temps réel pour un seul développeur, consultée par un superviseur.

Le but est de mesurer automatiquement :

- le temps passé à coder
- le temps passé sur le web
- le temps passé sur des outils de communication (Discord, mail, etc.)
- le temps d’inactivité (souris / clavier inactifs pendant plus de 3 minutes)

Le produit est web‑only et ne prévoit pas de versions mobile ou desktop native dans un premier temps.

---

## 2. Problem Statement

Aujourd’hui, il est difficile pour le superviseur de savoir comment le développeur répartit réellement son temps sur un projet.

Les méthodes manuelles (journal de temps, rappels mentaux) sont :

- imprécises
- chronophages
- peu fiables

Le besoin est donc :

- de suivre automatiquement l’activité
- de classer le temps dans des catégories simples
- de permettre au superviseur de visualiser rapidement la productivité

---

## 3. Target Users

### 3.1. Superviseur

- Consulte le tableau de bord.
- Analyse la productivité.
- vérifie la répartition du temps.
- exporte les données si besoin.

### 3.2. Développeur suivi

- Utilisateur dont l’activité est mesurée automatiquement.
- Ne l’interface que très rarement (principalement pour vérifier ou corriger, si besoin).

---

## 4. Goals

L’application doit permettre de :

1. Détecter automatiquement l’activité du développeur dans le navigateur.
2. Classifier le temps en 4 catégories : `codage`, `web`, `communication`, `inactivité`.
3. Déclencher l’inactivité après 3 minutes sans souris ni clavier.
4. Afficher un tableau de bord simple pour le superviseur.
5. Proposer l’historique par jour et des graphiques.
6. Exporter les données en CSV.

---

## 5. Non-Goals

Ce produit ne vise pas :

- de suivre plusieurs développeurs en parallèle.
- de proposer une gestion avancée des tâches ou des projets.
- d’intégrer des outils de gestion (Jira, Trello, etc.).
- de fournir une version mobile ou desktop native.

---

## 6. User Stories

- US1 : En tant que superviseur, je veux voir le temps total passé par catégorie afin de comprendre où est utilisé le temps.
- US2 : En tant que superviseur, je veux voir l’historique par jour afin de comparer la productivité d’un jour sur l’autre.
- US3 : En tant que superviseur, je veux voir des graphiques afin de visualiser rapidement la répartition.
- US4 : En tant que superviseur, je veux pouvoir exporter les données en CSV afin de les utiliser dans un rapport.
- US5 : En tant que développeur, je veux que mon activité soit mesurée automatiquement sans intervention manuelle.
- US6 : En tant que développeur, je veux que l’inactivité soit déclenchée après 3 minutes sans souris ni clavier.

---

## 7. Features

### F1. Détection automatique de l’activité

Description :

L’application détecte l’activité du développeur dans le navigateur.

Exigences :

- Récupérer les événements de souris et de clavier.
- Détecter les changements d’onglet et de domaine (pour distinguer web / communication).
- Détecter les activités de type “éditeur de code” (par exemple via le nom de l’onglet ou une URL spécifique).

### F2. Classification du temps

Description :

Le temps est classé en 4 catégories.

Exigences :

- Classifier chaque intervalle temps réel dans une des catégories :
  - `codage`
  - `web`
  - `communication`
  - `inactivité`
- Stocker les intervalles avec :
  - la catégorie
  - la date/heure de début
  - la durée

### F3. Détection d’inactivité

Description :

L’inactivité est déclenchée après 3 minutes sans interaction.

Exigences :

- Détecter l’absence d’événements souris et clavier pendant 180 secondes.
- Basculer le statut en `inactivité`.
- Repasser en `activité` dès qu’un événement est détecté.

### F4. Tableau de bord

Description :

Interface web pour le superviseur.

Exigences :

- Afficher le temps total par catégorie sur la journée en cours.
- Afficher le temps total par catégorie pour la semaine en cours.
- Afficher un graphique circulaire (pie chart) de la répartition.
- Afficher un graphique en barres par jour (last 7 days).

### F5. Historique et export

Description :

Données stockées et exportables.

Exigences :

- Stocker les données au niveau jour / catégorie.
- Permettre le téléchargement d’un fichier CSV contenant :
  - date
  - catégorie
  - durée
- Proposer un bouton “Export CSV” accessible depuis le tableau de bord.

### F6. Alerte et notifications

Description :

Signaler les situations inhabituelles.

Exigences (optionnelles pour v1) :

- Alerte si beaucoup de temps est passé en inactivité sur une journée.
- Notification lorsque le développeur commence à travailler (reprise après longue inactivité).

---

## 8. User Flow

### 8.1. Flow développeur

1. Le développeur ouvre l’application ou l’outil dans le navigateur.
2. L’application démarre la détection automatique.
3. À chaque seconde, le système :
  - vérifie les événements souris/klavier
  - met à jour la catégorie en cours
4. Après 180 secondes sans événement, le statut passe en `inactivité`.
5. Quand une interaction est détectée, le statut revient en `activité` et la catégorie est mise à jour.

### 8.2. Flow superviseur

1. Le superviseur ouvre l’URL du tableau de bord.
2. Il se connecte (si auth est implémentée).
3. Le tableau de bord affiche :
  - temps total par catégorie
  - graphiques
  - historique
4. Le superviseur peut cliquer sur “Export CSV” pour télécharger les données.
5. Le superviseur peut changer de vue (jour, semaine, mois).

---

## 9. Technical Considerations

### 9.1. Plateforme

- Application web only.
- Frontend : site utilisateur (tableau de bord) + mini‑app de suivi dans le navigateur.
- Pas de version mobile native.

### 9.2. Détection d’activité

- Utiliser les événements `mousemove`, `mousedown`, `keydown`, etc.
- Utiliser la détection de changement d’onglet/domaine (via API ou logique application).
- Garder la logique côté client pour le suivi, côté serveur pour le stockage.

### 9.3. Stockage

- Stocker les données de temps par :
  - date
  - catégorie
  - durée
- Privilégier une base de données simple (SQLite, PostgreSQL) ou le stockage local.
- Prévoir une API pour la lecture depuis le tableau de bord.

### 9.4. Export CSV

- API ou endpoint pour exporter les données.
- Format CSV avec entêtes :
  - `date`
  - `category`
  - `duration_seconds`

### 9.5. Sécurité

- Accès au tableau de bord uniquement pour le superviseur.
- Si plusieurs projets sont ajoutés plus tard, prévoir un système de compte/projet.

---

## 10. Acceptance Criteria

### F1. Détection automatique

- [AC‑F1‑1] L’application détecte les événements souris/klavier.
- [AC‑F1‑2] L’application détecte les changements d’onglet/domaine.
- [AC‑F1‑3] L’application commence le suivi dès que la page est ouverte.

### F2. Classification

- [AC‑F2‑1] Chaque intervalle est associé à une catégorie `codage`, `web`, `communication`, `inactivité`).
- [AC‑F2‑2] La catégorie est choisie automatiquement en fonction du contexte.
- [AC‑F2‑3] Les données sont stockées avec timestamp et durée.

### F3. Inactivité

- [AC‑F3‑1] Un timout de 3 minutes est configuré.
- [AC‑F3‑2] Après 180 secondes sans événement, le statut passe en `inactivité`.
- [AC‑F3‑3] Dès qu’un événement est détecté, le statut repasse en `activité`.

### F4. Tableau de bord

- [AC‑F4‑1] Le tableau de bord affiche le temps total par catégorie.
- [AC‑F4‑2] Le tableau de bord affiche un graphique pie chart.
- [AC‑F4‑3] Le tableau de bord affiche un graphique en barres par jour (7 jours).

### F5. Export CSV

- [AC‑F5‑1] Un bouton “Export CSV” est présent.
- [AC‑F5‑2] Le fichier CSV contient les colonnes `date`, `category`, `duration_seconds`.
- [AC‑F5‑3] Le téléchargement fonctionne sans erreur.

---

## 11. Success Metrics

- [M1] Temps correctement classé par catégorie (précision > 80 % selon les cas simples).
- [M2] Le tableau de bord est consulté au moins une fois par jour par le superviseur.
- [M3] Le bouton “Export CSV” est utilisé au moins une fois par semaine.
- [M4] Diminution du temps “non expliqué” (inactivité ou catégorie non détectée).
- [M5] Meilleure visibilité sur la productivité quotidienne du développeur.

---

## 12. Open Questions

- Q1 : Comment distinguer précisément `codage` et `web` dans le navigateur (par exemple VS Code en ligne vs. tout autre site) ?
- Q2 : Est‑ce que le superviseur doit pouvoir modifier manuellement certaines périodes si la détection se trompe ?
- Q3 : Souhaites‑tu ajouter un mode “pause” ou “break” géré manuellement à l’avenir ?