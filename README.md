# Fitrack

Application de suivi de musculation et de cardio, inspirée de Hevy. C'est une PWA installable sur
téléphone qui fonctionne hors-ligne. Toutes les données restent sur l'appareil (IndexedDB).

## Fonctionnalités

- **Séance en direct** : chrono, ajout d'exercices, séries (charge × reps, poids du corps, durée, distance),
  types de série (échauffement, dégressive, échec), colonne « Précédent » (toucher pour recopier),
  minuteur de repos automatique avec vibration et bip, notes. La séance survit à la fermeture de l'app.
- **Routines** : programmes réutilisables avec objectifs pré-remplis ; « Refaire » une séance ou
  l'enregistrer en routine.
- **Bibliothèque** d'environ 75 exercices (muscu et cardio), recherche, filtre par muscle, exercices perso.
- **Progression** par exercice : courbes (1RM estimé, charge max, volume, reps, distance, allure),
  records, meilleure charge pour chaque nombre de reps, historique.
- **Records personnels** détectés automatiquement à la fin de chaque séance.
- **Stats** : séances, volume et durée par semaine (12 semaines), semaines d'affilée,
  répartition musculaire sur 30 jours.
- **Sauvegarde** : export et import JSON.

## Développement

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tests unitaires (logique de stats/records)
npm run build      # build de production dans dist/
```

Stack : React 18, TypeScript, Vite, Tailwind CSS 4, Dexie (IndexedDB), Zustand, Recharts, vite-plugin-pwa.

## Installer sur téléphone

Déployer `dist/` sur un hébergeur statique en HTTPS (Vercel, Netlify, GitHub Pages…), ouvrir l'URL
sur le téléphone, puis « Ajouter à l'écran d'accueil ».
