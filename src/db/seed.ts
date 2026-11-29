import type { Equipment, Exercise, ExerciseType, MuscleGroup } from './types'

type Def = [name: string, muscle: MuscleGroup, equipment: Equipment, type?: ExerciseType, secondary?: MuscleGroup[]]

const defs: Def[] = [
  // Pectoraux
  ['Développé couché (barre)', 'pectoraux', 'barre', 'weight_reps', ['triceps', 'epaules']],
  ['Développé couché (haltères)', 'pectoraux', 'halteres', 'weight_reps', ['triceps', 'epaules']],
  ['Développé incliné (barre)', 'pectoraux', 'barre', 'weight_reps', ['epaules', 'triceps']],
  ['Développé incliné (haltères)', 'pectoraux', 'halteres', 'weight_reps', ['epaules', 'triceps']],
  ['Développé décliné (barre)', 'pectoraux', 'barre', 'weight_reps', ['triceps']],
  ['Écarté couché (haltères)', 'pectoraux', 'halteres'],
  ['Écarté à la poulie (vis-à-vis)', 'pectoraux', 'poulie'],
  ['Pec deck', 'pectoraux', 'machine'],
  ['Développé à la machine', 'pectoraux', 'machine', 'weight_reps', ['triceps']],
  ['Pompes', 'pectoraux', 'poids-du-corps', 'bodyweight_reps', ['triceps', 'epaules']],
  ['Dips (pectoraux)', 'pectoraux', 'poids-du-corps', 'bodyweight_reps', ['triceps']],
  // Dos
  ['Soulevé de terre', 'dos', 'barre', 'weight_reps', ['ischios', 'fessiers', 'lombaires']],
  ['Tractions', 'dos', 'poids-du-corps', 'bodyweight_reps', ['biceps']],
  ['Tractions supination (chin-up)', 'dos', 'poids-du-corps', 'bodyweight_reps', ['biceps']],
  ['Rowing barre', 'dos', 'barre', 'weight_reps', ['biceps', 'lombaires']],
  ['Rowing haltère un bras', 'dos', 'halteres', 'weight_reps', ['biceps']],
  ['Tirage vertical (poulie haute)', 'dos', 'poulie', 'weight_reps', ['biceps']],
  ['Tirage horizontal (poulie basse)', 'dos', 'poulie', 'weight_reps', ['biceps']],
  ['Rowing T-bar', 'dos', 'barre', 'weight_reps', ['biceps']],
  ['Pull-over à la poulie', 'dos', 'poulie'],
  ['Rowing machine', 'dos', 'machine', 'weight_reps', ['biceps']],
  ['Extensions lombaires', 'lombaires', 'poids-du-corps', 'bodyweight_reps', ['fessiers']],
  // Épaules
  ['Développé militaire (barre)', 'epaules', 'barre', 'weight_reps', ['triceps']],
  ['Développé épaules (haltères)', 'epaules', 'halteres', 'weight_reps', ['triceps']],
  ['Élévations latérales (haltères)', 'epaules', 'halteres'],
  ['Élévations latérales (poulie)', 'epaules', 'poulie'],
  ['Oiseau (haltères)', 'epaules', 'halteres', 'weight_reps', ['dos']],
  ['Face pull', 'epaules', 'poulie', 'weight_reps', ['trapezes']],
  ['Shrugs (haltères)', 'trapezes', 'halteres'],
  // Bras
  ['Curl barre', 'biceps', 'barre'],
  ['Curl haltères', 'biceps', 'halteres'],
  ['Curl marteau', 'biceps', 'halteres', 'weight_reps', ['avant-bras']],
  ['Curl incliné (haltères)', 'biceps', 'halteres'],
  ['Curl pupitre', 'biceps', 'machine'],
  ['Curl à la poulie', 'biceps', 'poulie'],
  ['Extensions triceps à la poulie', 'triceps', 'poulie'],
  ['Barre au front', 'triceps', 'barre'],
  ['Extensions nuque (haltère)', 'triceps', 'halteres'],
  ['Développé couché prise serrée', 'triceps', 'barre', 'weight_reps', ['pectoraux']],
  ['Dips (triceps)', 'triceps', 'poids-du-corps', 'bodyweight_reps', ['pectoraux']],
  ['Curl poignets', 'avant-bras', 'barre'],
  // Jambes
  ['Squat (barre)', 'quadriceps', 'barre', 'weight_reps', ['fessiers', 'ischios']],
  ['Front squat', 'quadriceps', 'barre', 'weight_reps', ['fessiers']],
  ['Squat goblet', 'quadriceps', 'kettlebell', 'weight_reps', ['fessiers']],
  ['Presse à cuisses', 'quadriceps', 'machine', 'weight_reps', ['fessiers']],
  ['Hack squat', 'quadriceps', 'machine', 'weight_reps', ['fessiers']],
  ['Leg extension', 'quadriceps', 'machine'],
  ['Fentes (haltères)', 'quadriceps', 'halteres', 'weight_reps', ['fessiers']],
  ['Squat bulgare', 'quadriceps', 'halteres', 'weight_reps', ['fessiers']],
  ['Soulevé de terre roumain', 'ischios', 'barre', 'weight_reps', ['fessiers', 'lombaires']],
  ['Leg curl allongé', 'ischios', 'machine'],
  ['Leg curl assis', 'ischios', 'machine'],
  ['Hip thrust (barre)', 'fessiers', 'barre', 'weight_reps', ['ischios']],
  ['Abduction machine', 'fessiers', 'machine'],
  ['Mollets debout', 'mollets', 'machine'],
  ['Mollets assis', 'mollets', 'machine'],
  // Abdos
  ['Crunch', 'abdos', 'poids-du-corps', 'bodyweight_reps'],
  ['Relevés de jambes suspendu', 'abdos', 'poids-du-corps', 'bodyweight_reps'],
  ['Crunch à la poulie', 'abdos', 'poulie'],
  ['Gainage (planche)', 'abdos', 'poids-du-corps', 'duration'],
  ['Gainage latéral', 'abdos', 'poids-du-corps', 'duration'],
  ['Roue abdominale', 'abdos', 'autre', 'bodyweight_reps'],
  // Corps entier
  ['Kettlebell swing', 'corps-entier', 'kettlebell', 'weight_reps', ['fessiers', 'ischios']],
  ['Burpees', 'corps-entier', 'poids-du-corps', 'bodyweight_reps'],
  ['Épaulé-jeté', 'corps-entier', 'barre'],
  ['Farmer walk', 'corps-entier', 'halteres', 'duration', ['avant-bras', 'trapezes']],
  // Cardio
  ['Course à pied', 'cardio', 'aucun', 'distance_duration'],
  ['Tapis de course', 'cardio', 'machine', 'distance_duration'],
  ['Vélo', 'cardio', 'aucun', 'distance_duration'],
  ['Vélo d\'appartement', 'cardio', 'machine', 'distance_duration'],
  ['Rameur', 'cardio', 'machine', 'distance_duration', ['dos', 'quadriceps', 'ischios', 'biceps']],
  ['Elliptique', 'cardio', 'machine', 'distance_duration', ['quadriceps', 'fessiers', 'dos', 'epaules']],
  ['Natation', 'cardio', 'aucun', 'distance_duration', ['dos', 'epaules', 'pectoraux', 'triceps']],
  ['Marche', 'cardio', 'aucun', 'distance_duration'],
  ['Corde à sauter', 'cardio', 'autre', 'duration', ['mollets', 'quadriceps']],
  ['Escalier (stepper)', 'cardio', 'machine', 'duration'],
]

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const SEED_EXERCISES: Exercise[] = defs.map(([name, muscle, equipment, type = 'weight_reps', secondary]) => ({
  id: `ex-${slug(name)}`,
  name,
  muscle,
  equipment,
  type,
  secondary,
  custom: false,
}))
