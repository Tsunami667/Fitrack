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

- **Photos d'exercices** : [free-exercise-db](https://github.com/yuhonas/free-exercise-db), issues de
  [exercises.json](https://github.com/wrkout/exercises.json), domaine public (Unlicense).
- Exceptions, via Wikimedia Commons (crédit affiché sous la photo dans l'app) :
  - Burpees : Taco fleur, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) ([1](https://commons.wikimedia.org/wiki/File:Burpee_2_Squat.jpg), [2](https://commons.wikimedia.org/wiki/File:Burpee_5_Thrust.jpg)).
  - Natation : Agência Brasil, [CC BY 3.0 BR](https://creativecommons.org/licenses/by/3.0/br/deed.en) ([source](https://commons.wikimedia.org/wiki/File:Swimming_4x100m_freestyle_relay_2017-08-07_02.jpg)).
  - Vélo : Jan Brennenstuhl, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) ([source](https://commons.wikimedia.org/wiki/File:Standert_Road_Bike_8bar_Criterium_(223088323).jpeg)).
  - Ces images ont été redimensionnées et converties en WebP ; les deux photos de burpees restent sous CC BY-SA 4.0.
- **Schémas musculaires** : tracés de [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter)
  (MIT, © 2022 ELABBASSI Hicham), licence reproduite dans `src/components/bodyData.ts`.
- Liste des photos : `src/db/photos.ts`.
