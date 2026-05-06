web application/stitch/projects/14917480857741246026/screens/e04e539d9f6b42e0a6bf92994412aa50

# Spécifications Techniques pour Cursor - DevTrack Pro

Ce document contient les structures HTML et les styles (basés sur Tailwind CSS) extraits des maquettes sélectionnées pour l'implémentation dans Cursor.

---

## 1. Interface de Suivi Développeur (Widget)

**Source :** {{DATA:SCREEN:SCREEN_6}}

**Description :** Une interface compacte pour le développeur affichant l'état actuel du suivi, le chronomètre, la répartition de la session et les alertes d'inactivité.

### Structure Clé :

- **Header :** Statut "Suivi Actif" avec indicateur visuel.
- **Main :** Titre de l'activité (ex: "Codage : Intégration API") et chronomètre HH:MM:SS.
- **Visualisation :** Barre de progression segmentée pour la répartition (Développement vs Recherche).
- **Alerte :** Bloc de notification "Inactivité Détectée" avec compte à rebours de 3 minutes.
- **Actions :** Boutons primaires ("Vérifier l'Activité") et secondaires ("Changer de Catégorie").

---

## 2. Tableau de Bord Superviseur

**Source :** {{DATA:SCREEN:SCREEN_7}}

**Description :** Dashboard complet permettant au superviseur d'analyser la productivité via des KPIs et des graphiques.

### Composants Principaux :

- **Navigation Latérale (Sidebar) :** Liens vers Vue d'ensemble, Journaux, Catégories, Stats Équipe et bouton d'exportation CSV.
- **Barre Supérieure (TopBar) :** Logo "DevTrack Pro", profil utilisateur et notifications.
- **KPI Cards :** 
  - Temps total aujourd'hui (avec indicateur de tendance).
  - Ratio Actif / Inactif (barre de ratio).
  - Sessions de travail profond (moyenne par session).
- **Graphiques :**
  - Répartition du Temps (Donut Chart).
  - Tendance d'Activité sur 7 jours (Bar Chart).
- **Historique Quotidien :** Tableau détaillé (Heure, Catégorie, Application/Site, Durée, Statut).

---

## 3. Design System (Tokens)

**Source :** {{DATA:DESIGN_SYSTEM:DESIGN_SYSTEM_1}}

- **Couleurs :**
  - Primaire : `#0F172A` (Slate/Deep Blue)
  - Succès (Productivité) : `#10B981` (Emerald)
  - Alerte (Inactivité) : `#F43F5E` (Rose)
  - Surface : `#F8F9FF`
- **Typographie :** Inter (Interface), JetBrains Mono (Données temporelles/Code).
- **Arrondi :** `8px` (ROUND_EIGHT).

---

## 4. Instructions pour Cursor

1. Utilise les classes **Tailwind CSS** pour l'intégration.
2. Implémente la détection d'inactivité côté client (JS) après 180 secondes d'inactivité (souris/clavier).
3. Structure les données selon le format CSV spécifié dans le PRD pour la fonction d'exportation.
4. Assure-toi que les composants sont responsifs (Desktop First selon les maquettes).