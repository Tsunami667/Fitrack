# Fitrack

Application de suivi de musculation et de cardio, inspirée de Hevy. C'est une PWA installable sur
téléphone qui fonctionne hors-ligne. Toutes les données restent sur l'appareil (IndexedDB).

## Fonctionnalités

Inspirée de Hevy, **entièrement gratuite** (y compris ce qui est payant chez Hevy).

- **Séance en direct** : chrono, séries (charge × reps, poids du corps, durée, distance), types de série
  (échauffement, dégressive, échec), colonne « Précédent », minuteur de repos automatique, notes.
  La séance survit à la fermeture de l'app.
- **Supersets** : exercices enchaînés, le repos ne démarre qu'après le dernier du groupe.
- **Records en direct** : trophée sur la série dès qu'un record est battu.
- **RPE** par série (optionnel).
- **Calculateur de disques** pour les exercices à la barre.
- **Routines** : programmes réutilisables, duplication, « Refaire » une séance ou l'enregistrer en routine.
- **Historique** en liste ou en **calendrier** ; **modification** des séances passées.
- **Bibliothèque** d'environ 75 exercices (muscu et cardio) et exercices perso illimités, avec **photos du mouvement** (départ / arrivée en alternance) et **carte des muscles ciblés** (principal en rouge, secondaires en rouge clair).
- **Progression** par exercice : courbes filtrables (3 mois, 1 an, tout), records, meilleure charge par nombre de reps.
- **Mesures corporelles** : poids, masse grasse, mensurations, avec courbes.
- **Stats** : séances, volume et durée par semaine, semaines d'affilée, répartition musculaire.
- **Sauvegarde** : copier-coller dans une note ou fichier JSON.
- **Unités au choix** : kg ou lb, km ou miles, cm ou pouces (changeables à tout moment, sans perte).
- **Thème** sombre et sobre par défaut (style Hevy), thème clair disponible.

## Développement

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tests unitaires (logique de stats/records)
npm run build      # build de production dans dist/
```

Déploiement : voir `LISEZ-MOI.txt` (GitHub Pages, automatique à chaque push sur `main`).

Stack : React 18, TypeScript, Vite, Tailwind CSS 4, Dexie (IndexedDB), Zustand, Recharts, vite-plugin-pwa.

## Installer sur téléphone

Une fois en ligne (GitHub Pages, voir `LISEZ-MOI.txt`), ouvrir l'URL
sur le téléphone puis « Ajouter à l'écran d'accueil ».

## Crédits

Photos d'exercices : [free-exercise-db](https://github.com/yuhonas/free-exercise-db), issues de
[exercises.json](https://github.com/wrkout/exercises.json), publiées dans le domaine public (Unlicense).
Elles sont compressées en WebP dans `public/exercises/` ; la liste des exercices illustrés est dans `src/db/photos.ts`.
