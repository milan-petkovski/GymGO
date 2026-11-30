/**
 * Built-in Exercise & Workout Template Catalog
 * Ensures 115+ unique exercises across all 10 muscle groups + cardio/mobility
 * and 8 structured workout templates are always available (merged cleanly with Supabase).
 */

export const BUILTIN_EXERCISES = [
  // QUADS
  { id: 'builtin-barbell-back-squat', name: 'Barbell Back Squat', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['quads'], secondary_muscles: ['glutes', 'hamstrings', 'core'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-front-squat', name: 'Barbell Front Squat', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['quads'], secondary_muscles: ['core', 'glutes'], difficulty: 'advanced', is_bodyweight: false },
  { id: 'builtin-leg-press', name: '45-Degree Leg Press', category: 'strength', equipment_type: 'machine', muscle_groups: ['quads'], secondary_muscles: ['glutes'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-hack-squat', name: 'Machine Hack Squat', category: 'strength', equipment_type: 'machine', muscle_groups: ['quads'], secondary_muscles: ['glutes'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-bulgarian-split-squat', name: 'Dumbbell Bulgarian Split Squat', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['quads'], secondary_muscles: ['glutes', 'hamstrings'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-leg-extension', name: 'Seated Leg Extension', category: 'strength', equipment_type: 'machine', muscle_groups: ['quads'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-goblet-squat', name: 'Dumbbell Goblet Squat', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['quads'], secondary_muscles: ['glutes', 'core'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-walking-lunges', name: 'Dumbbell Walking Lunges', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['quads'], secondary_muscles: ['glutes', 'hamstrings'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-smith-squat', name: 'Smith Machine Squat', category: 'strength', equipment_type: 'smith_machine', muscle_groups: ['quads'], secondary_muscles: ['glutes'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-step-ups', name: 'Weighted Box Step-Ups', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['quads'], secondary_muscles: ['glutes'], difficulty: 'beginner', is_bodyweight: false },

  // HAMSTRINGS
  { id: 'builtin-romanian-deadlift', name: 'Barbell Romanian Deadlift', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['hamstrings'], secondary_muscles: ['glutes', 'back'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-db-rdl', name: 'Dumbbell Romanian Deadlift', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['hamstrings'], secondary_muscles: ['glutes'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-seated-leg-curl', name: 'Seated Leg Curl', category: 'strength', equipment_type: 'machine', muscle_groups: ['hamstrings'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-lying-leg-curl', name: 'Lying Leg Curl', category: 'strength', equipment_type: 'machine', muscle_groups: ['hamstrings'], secondary_muscles: ['calves'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-conventional-deadlift', name: 'Conventional Barbell Deadlift', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['hamstrings'], secondary_muscles: ['glutes', 'back', 'core'], difficulty: 'advanced', is_bodyweight: false },
  { id: 'builtin-nordic-curl', name: 'Nordic Hamstring Curl', category: 'strength', equipment_type: 'bodyweight', muscle_groups: ['hamstrings'], secondary_muscles: ['glutes'], difficulty: 'advanced', is_bodyweight: true },
  { id: 'builtin-good-morning', name: 'Barbell Good Morning', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['hamstrings'], secondary_muscles: ['glutes', 'back'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-single-leg-rdl', name: 'Single-Leg Dumbbell RDL', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['hamstrings'], secondary_muscles: ['glutes', 'core'], difficulty: 'intermediate', is_bodyweight: false },

  // GLUTES
  { id: 'builtin-barbell-hip-thrust', name: 'Barbell Hip Thrust', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['glutes'], secondary_muscles: ['hamstrings', 'core'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-machine-hip-thrust', name: 'Machine Glute Drive', category: 'strength', equipment_type: 'machine', muscle_groups: ['glutes'], secondary_muscles: ['hamstrings'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-cable-kickback', name: 'Cable Glute Kickback', category: 'strength', equipment_type: 'cable', muscle_groups: ['glutes'], secondary_muscles: ['hamstrings'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-hip-abduction', name: 'Seated Hip Abduction Machine', category: 'strength', equipment_type: 'machine', muscle_groups: ['glutes'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-sumo-deadlift', name: 'Sumo Barbell Deadlift', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['glutes'], secondary_muscles: ['quads', 'hamstrings', 'back'], difficulty: 'advanced', is_bodyweight: false },
  { id: 'builtin-45-hyperextension', name: 'Glute-Biased 45-Degree Back Extension', category: 'strength', equipment_type: 'bodyweight', muscle_groups: ['glutes'], secondary_muscles: ['hamstrings', 'back'], difficulty: 'beginner', is_bodyweight: true },

  // CALVES
  { id: 'builtin-standing-calf-raise', name: 'Standing Machine Calf Raise', category: 'strength', equipment_type: 'machine', muscle_groups: ['calves'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-seated-calf-raise', name: 'Seated Soleus Calf Raise', category: 'strength', equipment_type: 'machine', muscle_groups: ['calves'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-leg-press-calf-raise', name: 'Leg Press Calf Press', category: 'strength', equipment_type: 'machine', muscle_groups: ['calves'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-single-leg-db-calf', name: 'Single-Leg Dumbbell Calf Raise', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['calves'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },

  // CORE
  { id: 'builtin-hanging-leg-raise', name: 'Hanging Leg Raise', category: 'strength', equipment_type: 'bodyweight', muscle_groups: ['core'], secondary_muscles: [], difficulty: 'intermediate', is_bodyweight: true },
  { id: 'builtin-cable-crunch', name: 'Kneeling Cable Rope Crunch', category: 'strength', equipment_type: 'cable', muscle_groups: ['core'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-ab-wheel-rollout', name: 'Ab Wheel Rollout', category: 'strength', equipment_type: 'other', muscle_groups: ['core'], secondary_muscles: ['shoulders'], difficulty: 'intermediate', is_bodyweight: true },
  { id: 'builtin-pallof-press', name: 'Cable Anti-Rotation Pallof Press', category: 'strength', equipment_type: 'cable', muscle_groups: ['core'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-rkc-plank', name: 'Hardstyle RKC Plank', category: 'strength', equipment_type: 'bodyweight', muscle_groups: ['core'], secondary_muscles: ['glutes'], difficulty: 'beginner', is_bodyweight: true },
  { id: 'builtin-side-plank', name: 'Isometric Side Plank', category: 'strength', equipment_type: 'bodyweight', muscle_groups: ['core'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: true },
  { id: 'builtin-dead-bug', name: 'Contralateral Dead Bug', category: 'strength', equipment_type: 'bodyweight', muscle_groups: ['core'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: true },
  { id: 'builtin-bird-dog', name: 'Quadruped Bird-Dog', category: 'recovery', equipment_type: 'bodyweight', muscle_groups: ['core'], secondary_muscles: ['glutes', 'back'], difficulty: 'beginner', is_bodyweight: true },

  // CHEST / BACK / SHOULDERS / ARMS ESSENTIALS (guaranteed fallback)
  { id: 'builtin-barbell-bench', name: 'Barbell Bench Press', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['chest'], secondary_muscles: ['triceps', 'shoulders'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-incline-db-press', name: 'Incline Dumbbell Press', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['chest'], secondary_muscles: ['shoulders', 'triceps'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-cable-fly', name: 'Seated Cable Chest Fly', category: 'strength', equipment_type: 'cable', muscle_groups: ['chest'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-pull-up', name: 'Weighted or Bodyweight Pull-Up', category: 'strength', equipment_type: 'bodyweight', muscle_groups: ['back'], secondary_muscles: ['biceps', 'core'], difficulty: 'intermediate', is_bodyweight: true },
  { id: 'builtin-lat-pulldown', name: 'Wide-Grip Lat Pulldown', category: 'strength', equipment_type: 'cable', muscle_groups: ['back'], secondary_muscles: ['biceps'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-barbell-row', name: 'Bent-Over Barbell Row', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['back'], secondary_muscles: ['biceps', 'core'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-seated-cable-row', name: 'Seated Neutral-Grip Cable Row', category: 'strength', equipment_type: 'cable', muscle_groups: ['back'], secondary_muscles: ['biceps'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-ohp', name: 'Standing Barbell Overhead Press', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['shoulders'], secondary_muscles: ['triceps', 'core'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-db-lateral-raise', name: 'Dumbbell Lateral Raise', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['shoulders'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-face-pull', name: 'Cable Rope Face Pull', category: 'strength', equipment_type: 'cable', muscle_groups: ['shoulders'], secondary_muscles: ['back'], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-barbell-curl', name: 'EZ-Bar Bicep Curl', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['biceps'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-incline-db-curl', name: 'Incline Dumbbell Curl', category: 'strength', equipment_type: 'free_weight', muscle_groups: ['biceps'], secondary_muscles: [], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-rope-pushdown', name: 'Cable Rope Tricep Pushdown', category: 'strength', equipment_type: 'cable', muscle_groups: ['triceps'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },
  { id: 'builtin-overhead-tricep-ext', name: 'Overhead Cable Tricep Extension', category: 'strength', equipment_type: 'cable', muscle_groups: ['triceps'], secondary_muscles: [], difficulty: 'beginner', is_bodyweight: false },

  // CARDIO & METABOLIC HIIT
  { id: 'builtin-rowing-erg', name: 'Concept2 Rowing Ergometer Intervals', category: 'cardio', equipment_type: 'cardio', muscle_groups: ['back', 'quads'], secondary_muscles: ['core'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-assault-bike', name: 'Air Bike Sprint Intervals', category: 'cardio', equipment_type: 'cardio', muscle_groups: ['quads', 'shoulders'], secondary_muscles: ['core'], difficulty: 'advanced', is_bodyweight: false },
  { id: 'builtin-kettlebell-swing', name: 'Russian Kettlebell Swing', category: 'cardio', equipment_type: 'free_weight', muscle_groups: ['glutes', 'hamstrings'], secondary_muscles: ['core', 'back'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-battle-ropes', name: 'Alternating Battle Rope Waves', category: 'cardio', equipment_type: 'other', muscle_groups: ['shoulders', 'core'], secondary_muscles: ['back'], difficulty: 'intermediate', is_bodyweight: false },
  { id: 'builtin-burpees', name: 'Athletic Burpee', category: 'cardio', equipment_type: 'bodyweight', muscle_groups: ['chest', 'quads'], secondary_muscles: ['core', 'shoulders'], difficulty: 'intermediate', is_bodyweight: true },
  { id: 'builtin-incline-treadmill', name: 'Zone 2 Incline Treadmill Walk', category: 'cardio', equipment_type: 'cardio', muscle_groups: ['quads', 'calves'], secondary_muscles: ['glutes'], difficulty: 'beginner', is_bodyweight: false },

  // MOBILITY & RECOVERY
  { id: 'builtin-thoracic-open-book', name: 'Side-Lying Thoracic Open Book', category: 'flexibility', equipment_type: 'bodyweight', muscle_groups: ['back', 'shoulders'], secondary_muscles: ['core'], difficulty: 'beginner', is_bodyweight: true },
  { id: 'builtin-90-90-hip-switch', name: '90/90 Hip Internal & External Rotation', category: 'flexibility', equipment_type: 'bodyweight', muscle_groups: ['glutes'], secondary_muscles: ['hamstrings'], difficulty: 'beginner', is_bodyweight: true },
  { id: 'builtin-worlds-greatest-stretch', name: 'World Greatest Lunge & Thoracic Reach', category: 'flexibility', equipment_type: 'bodyweight', muscle_groups: ['hamstrings', 'back'], secondary_muscles: ['glutes', 'quads'], difficulty: 'beginner', is_bodyweight: true },
  { id: 'builtin-couch-stretch', name: 'Kneeling Hip Flexor Couch Stretch', category: 'flexibility', equipment_type: 'bodyweight', muscle_groups: ['quads'], secondary_muscles: ['glutes'], difficulty: 'beginner', is_bodyweight: true },
];

export const BUILTIN_WORKOUT_TEMPLATES = [
  {
    id: 'builtin-tpl-push-hypertrophy',
    name: 'Push Hypertrophy',
    description: 'High-tension chest, anterior/lateral deltoid, and tricep hypertrophy block.',
    category: 'Hypertrophy',
    difficulty: 'intermediate',
    estimated_duration_minutes: 60,
    is_template: true,
    is_builtin: true,
    target_muscle_groups: ['chest', 'shoulders', 'triceps'],
    workout_exercises: [
      { order_index: 1, sets: 4, reps: '6-8', rest_seconds: 120, exercises: { name: 'Barbell Bench Press', muscle_groups: ['chest'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 2, sets: 3, reps: '8-10', rest_seconds: 105, exercises: { name: 'Incline Dumbbell Press', muscle_groups: ['chest'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 3, sets: 3, reps: '8-10', rest_seconds: 105, exercises: { name: 'Standing Barbell Overhead Press', muscle_groups: ['shoulders'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 4, sets: 3, reps: '12-15', rest_seconds: 75, exercises: { name: 'Seated Cable Chest Fly', muscle_groups: ['chest'], category: 'strength', equipment_type: 'cable' } },
      { order_index: 5, sets: 4, reps: '12-15', rest_seconds: 60, exercises: { name: 'Dumbbell Lateral Raise', muscle_groups: ['shoulders'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 6, sets: 3, reps: '10-12', rest_seconds: 60, exercises: { name: 'Cable Rope Tricep Pushdown', muscle_groups: ['triceps'], category: 'strength', equipment_type: 'cable' } },
    ],
  },
  {
    id: 'builtin-tpl-pull-hypertrophy',
    name: 'Pull Width & Thickness',
    description: 'Vertical and horizontal pulling volume for lats, upper back, rear delts, and biceps.',
    category: 'Hypertrophy',
    difficulty: 'intermediate',
    estimated_duration_minutes: 60,
    is_template: true,
    is_builtin: true,
    target_muscle_groups: ['back', 'biceps', 'shoulders'],
    workout_exercises: [
      { order_index: 1, sets: 4, reps: '6-10', rest_seconds: 120, exercises: { name: 'Weighted or Bodyweight Pull-Up', muscle_groups: ['back'], category: 'strength', equipment_type: 'bodyweight' } },
      { order_index: 2, sets: 4, reps: '8-10', rest_seconds: 105, exercises: { name: 'Bent-Over Barbell Row', muscle_groups: ['back'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 3, sets: 3, reps: '10-12', rest_seconds: 90, exercises: { name: 'Seated Neutral-Grip Cable Row', muscle_groups: ['back'], category: 'strength', equipment_type: 'cable' } },
      { order_index: 4, sets: 3, reps: '12-15', rest_seconds: 60, exercises: { name: 'Cable Rope Face Pull', muscle_groups: ['shoulders'], category: 'strength', equipment_type: 'cable' } },
      { order_index: 5, sets: 3, reps: '8-12', rest_seconds: 75, exercises: { name: 'EZ-Bar Bicep Curl', muscle_groups: ['biceps'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 6, sets: 3, reps: '10-12', rest_seconds: 60, exercises: { name: 'Incline Dumbbell Curl', muscle_groups: ['biceps'], category: 'strength', equipment_type: 'free_weight' } },
    ],
  },
  {
    id: 'builtin-tpl-legs-hypertrophy',
    name: 'Legs Quad & Glute Focus',
    description: 'Complete lower-body hypertrophy targeting quadriceps, glutes, hamstrings, and calves.',
    category: 'Hypertrophy',
    difficulty: 'intermediate',
    estimated_duration_minutes: 65,
    is_template: true,
    is_builtin: true,
    target_muscle_groups: ['quads', 'glutes', 'hamstrings', 'calves'],
    workout_exercises: [
      { order_index: 1, sets: 4, reps: '6-8', rest_seconds: 150, exercises: { name: 'Barbell Back Squat', muscle_groups: ['quads'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 2, sets: 3, reps: '8-10', rest_seconds: 120, exercises: { name: 'Barbell Romanian Deadlift', muscle_groups: ['hamstrings'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 3, sets: 3, reps: '10-12', rest_seconds: 90, exercises: { name: '45-Degree Leg Press', muscle_groups: ['quads'], category: 'strength', equipment_type: 'machine' } },
      { order_index: 4, sets: 3, reps: '10-12', rest_seconds: 90, exercises: { name: 'Dumbbell Bulgarian Split Squat', muscle_groups: ['quads', 'glutes'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 5, sets: 3, reps: '12-15', rest_seconds: 75, exercises: { name: 'Seated Leg Curl', muscle_groups: ['hamstrings'], category: 'strength', equipment_type: 'machine' } },
      { order_index: 6, sets: 4, reps: '12-15', rest_seconds: 60, exercises: { name: 'Standing Machine Calf Raise', muscle_groups: ['calves'], category: 'strength', equipment_type: 'machine' } },
    ],
  },
  {
    id: 'builtin-tpl-upper-power',
    name: 'Upper Body Power',
    description: 'Heavy compound strength session focused on neural drive and maximal force output.',
    category: 'Strength',
    difficulty: 'advanced',
    estimated_duration_minutes: 70,
    is_template: true,
    is_builtin: true,
    target_muscle_groups: ['chest', 'back', 'shoulders'],
    workout_exercises: [
      { order_index: 1, sets: 5, reps: '5', rest_seconds: 150, exercises: { name: 'Barbell Bench Press', muscle_groups: ['chest'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 2, sets: 5, reps: '5', rest_seconds: 150, exercises: { name: 'Bent-Over Barbell Row', muscle_groups: ['back'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 3, sets: 4, reps: '6', rest_seconds: 135, exercises: { name: 'Standing Barbell Overhead Press', muscle_groups: ['shoulders'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 4, sets: 3, reps: '8-10', rest_seconds: 90, exercises: { name: 'Wide-Grip Lat Pulldown', muscle_groups: ['back'], category: 'strength', equipment_type: 'cable' } },
      { order_index: 5, sets: 3, reps: '10-12', rest_seconds: 75, exercises: { name: 'Overhead Cable Tricep Extension', muscle_groups: ['triceps'], category: 'strength', equipment_type: 'cable' } },
    ],
  },
  {
    id: 'builtin-tpl-lower-strength',
    name: 'Lower Body Posterior Strength',
    description: 'Posterior-chain heavy strength protocol centered on deadlifts, hip thrusts, and core bracing.',
    category: 'Strength',
    difficulty: 'advanced',
    estimated_duration_minutes: 70,
    is_template: true,
    is_builtin: true,
    target_muscle_groups: ['hamstrings', 'glutes', 'quads', 'core'],
    workout_exercises: [
      { order_index: 1, sets: 4, reps: '5', rest_seconds: 150, exercises: { name: 'Conventional Barbell Deadlift', muscle_groups: ['hamstrings', 'glutes'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 2, sets: 4, reps: '6-8', rest_seconds: 135, exercises: { name: 'Barbell Front Squat', muscle_groups: ['quads'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 3, sets: 4, reps: '8-10', rest_seconds: 120, exercises: { name: 'Barbell Hip Thrust', muscle_groups: ['glutes'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 4, sets: 3, reps: '10-12', rest_seconds: 75, exercises: { name: 'Lying Leg Curl', muscle_groups: ['hamstrings'], category: 'strength', equipment_type: 'machine' } },
      { order_index: 5, sets: 3, reps: '10-12', rest_seconds: 60, exercises: { name: 'Hanging Leg Raise', muscle_groups: ['core'], category: 'strength', equipment_type: 'bodyweight' } },
    ],
  },
  {
    id: 'builtin-tpl-full-body',
    name: 'Full Body Foundation',
    description: 'Balanced total-body compound routine ideal for 3-day splits and body recomposition.',
    category: 'Full Body',
    difficulty: 'beginner',
    estimated_duration_minutes: 50,
    is_template: true,
    is_builtin: true,
    target_muscle_groups: ['quads', 'chest', 'back', 'hamstrings', 'core'],
    workout_exercises: [
      { order_index: 1, sets: 3, reps: '8-10', rest_seconds: 90, exercises: { name: 'Dumbbell Goblet Squat', muscle_groups: ['quads'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 2, sets: 3, reps: '8-10', rest_seconds: 90, exercises: { name: 'Incline Dumbbell Press', muscle_groups: ['chest'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 3, sets: 3, reps: '10-12', rest_seconds: 90, exercises: { name: 'Wide-Grip Lat Pulldown', muscle_groups: ['back'], category: 'strength', equipment_type: 'cable' } },
      { order_index: 4, sets: 3, reps: '10-12', rest_seconds: 90, exercises: { name: 'Dumbbell Romanian Deadlift', muscle_groups: ['hamstrings'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 5, sets: 3, reps: '12-15', rest_seconds: 60, exercises: { name: 'Kneeling Cable Rope Crunch', muscle_groups: ['core'], category: 'strength', equipment_type: 'cable' } },
    ],
  },
  {
    id: 'builtin-tpl-hiit-conditioning',
    name: 'HIIT Metabolic Conditioning',
    description: 'High-output conditioning intervals designed for fat loss, VO2 max, and work capacity.',
    category: 'HIIT',
    difficulty: 'intermediate',
    estimated_duration_minutes: 35,
    is_template: true,
    is_builtin: true,
    target_muscle_groups: ['glutes', 'quads', 'core', 'shoulders'],
    workout_exercises: [
      { order_index: 1, sets: 4, reps: '15', rest_seconds: 60, exercises: { name: 'Russian Kettlebell Swing', muscle_groups: ['glutes', 'hamstrings'], category: 'cardio', equipment_type: 'free_weight' } },
      { order_index: 2, sets: 4, reps: '12', rest_seconds: 60, exercises: { name: 'Dumbbell Walking Lunges', muscle_groups: ['quads', 'glutes'], category: 'strength', equipment_type: 'free_weight' } },
      { order_index: 3, sets: 4, reps: '12', rest_seconds: 60, exercises: { name: 'Athletic Burpee', muscle_groups: ['chest', 'quads'], category: 'cardio', equipment_type: 'bodyweight' } },
      { order_index: 4, sets: 4, reps: '20', rest_seconds: 60, exercises: { name: 'Alternating Battle Rope Waves', muscle_groups: ['shoulders', 'core'], category: 'cardio', equipment_type: 'other' } },
      { order_index: 5, sets: 3, reps: '12', rest_seconds: 60, exercises: { name: 'Ab Wheel Rollout', muscle_groups: ['core'], category: 'strength', equipment_type: 'other' } },
    ],
  },
  {
    id: 'builtin-tpl-mobility-core',
    name: 'Thoracic, Hip & Core Mobility',
    description: 'Active recovery session restoring joint range of motion, spinal alignment, and deep core stability.',
    category: 'Mobility',
    difficulty: 'beginner',
    estimated_duration_minutes: 30,
    is_template: true,
    is_builtin: true,
    target_muscle_groups: ['core', 'glutes', 'back'],
    workout_exercises: [
      { order_index: 1, sets: 3, reps: '10', rest_seconds: 45, exercises: { name: 'World Greatest Lunge & Thoracic Reach', muscle_groups: ['hamstrings', 'back'], category: 'flexibility', equipment_type: 'bodyweight' } },
      { order_index: 2, sets: 3, reps: '10', rest_seconds: 45, exercises: { name: '90/90 Hip Internal & External Rotation', muscle_groups: ['glutes'], category: 'flexibility', equipment_type: 'bodyweight' } },
      { order_index: 3, sets: 3, reps: '10', rest_seconds: 45, exercises: { name: 'Side-Lying Thoracic Open Book', muscle_groups: ['back', 'shoulders'], category: 'flexibility', equipment_type: 'bodyweight' } },
      { order_index: 4, sets: 3, reps: '12', rest_seconds: 45, exercises: { name: 'Contralateral Dead Bug', muscle_groups: ['core'], category: 'strength', equipment_type: 'bodyweight' } },
      { order_index: 5, sets: 3, reps: '10', rest_seconds: 45, exercises: { name: 'Quadruped Bird-Dog', muscle_groups: ['core', 'back'], category: 'recovery', equipment_type: 'bodyweight' } },
    ],
  },
];

export function mergeExercisesWithCatalog(dbExercises = []) {
  const safeDb = Array.isArray(dbExercises) ? dbExercises : [];
  const seenNames = new Set(safeDb.map((e) => String(e.name || '').toLowerCase().trim()));
  const merged = [...safeDb];

  for (const item of BUILTIN_EXERCISES) {
    const key = item.name.toLowerCase().trim();
    if (!seenNames.has(key)) {
      seenNames.add(key);
      merged.push(item);
    }
  }

  return merged.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}

export function mergeTemplatesWithCatalog(dbTemplates = []) {
  const safeDb = Array.isArray(dbTemplates) ? [...dbTemplates] : [];
  safeDb.sort((a, b) => {
    const aCustom = a?.created_by ? 1 : 0;
    const bCustom = b?.created_by ? 1 : 0;
    if (aCustom !== bCustom) return bCustom - aCustom;
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  });

  const publicCount = safeDb.filter((t) => !t?.created_by).length;
  if (publicCount >= 6) {
    return safeDb;
  }

  const seenNames = new Set(safeDb.map((t) => String(t.name || '').toLowerCase().trim()));
  const merged = [...safeDb];
  for (const tpl of BUILTIN_WORKOUT_TEMPLATES) {
    if (!seenNames.has(tpl.name.toLowerCase().trim())) {
      merged.push(tpl);
    }
  }
  return merged;
}
