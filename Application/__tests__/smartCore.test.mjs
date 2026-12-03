import test from 'node:test';
import assert from 'node:assert/strict';

import {
  estimate1RM,
  calculateProgressiveOverload,
  getRecommendedRestSeconds,
  calculateMuscleRecovery,
  calculateStreak,
  calculateNutritionTargets,
  estimateStepCalories,
  generateSmartRoutine,
  MUSCLE_GROUPS,
} from '../services/smartEngine.js';
import {
  FOOD_DATABASE,
  FOOD_DATABASE_COUNT,
  searchFoods,
  calculateFoodMacros,
  estimateCustomMealNutrition,
} from '../data/foodDatabase.js';
import {
  BUILTIN_EXERCISES,
  BUILTIN_WORKOUT_TEMPLATES,
  mergeExercisesWithCatalog,
  mergeTemplatesWithCatalog,
} from '../data/workoutCatalog.js';

test('estimate1RM calculates deterministic hybrid 1RM and handles invalid inputs safely', () => {
  assert.equal(estimate1RM(0, 10), 0);
  assert.equal(estimate1RM(100, 0), 0);
  assert.equal(estimate1RM(-50, 5), 0);
  assert.equal(estimate1RM(100, 1), 100);
  const rm8 = estimate1RM(100, 8);
  assert.ok(rm8 > 120 && rm8 < 130, `Expected realistic 8RM->1RM, got ${rm8}`);
});

test('calculateProgressiveOverload recommends weight increase at top of rep range and deload on regression', () => {
  const baseline = calculateProgressiveOverload([], '8-12', 'free_weight', true);
  assert.equal(baseline.recommendation.action, 'baseline');

  const hitTop = calculateProgressiveOverload(
    [
      {
        started_at: '2026-11-28T17:00:00Z',
        sets: [
          { weight_kg: 80, reps_completed: 12, is_warmup: false },
          { weight_kg: 80, reps_completed: 12, is_warmup: false },
          { weight_kg: 80, reps_completed: 12, is_warmup: false },
        ],
      },
    ],
    '8-12',
    'free_weight',
    true
  );
  assert.equal(hitTop.recommendation.action, 'increase_weight');
  assert.equal(hitTop.recommendation.suggestedWeightKg, 82.5);
  assert.equal(hitTop.recommendation.suggestedReps, 8);

  const midRange = calculateProgressiveOverload(
    [
      {
        started_at: '2026-11-28T17:00:00Z',
        sets: [{ weight_kg: 60, reps_completed: 9, is_warmup: false }],
      },
    ],
    '8-12',
    'cable',
    false
  );
  assert.equal(midRange.recommendation.action, 'increase_reps');
  assert.equal(midRange.recommendation.suggestedWeightKg, 60);
  assert.equal(midRange.recommendation.suggestedReps, 10);
});

test('getRecommendedRestSeconds adapts to rep brackets, movement type, and cardio', () => {
  assert.equal(getRecommendedRestSeconds('3-5', 'strength', true), 150);
  assert.equal(getRecommendedRestSeconds('8-12', 'strength', true), 90);
  assert.equal(getRecommendedRestSeconds('12-15', 'strength', false), 60);
  assert.equal(getRecommendedRestSeconds(15, 'cardio', false), 60);
});

test('calculateMuscleRecovery models 96h decay and recovers over future referenceTimeMs', () => {
  const nowMs = Date.parse('2026-12-01T18:00:00Z');
  const sessions = [
    {
      started_at: '2026-12-01T16:00:00Z',
      workout_session_exercises: [
        {
          exercises: { name: 'Barbell Bench Press', muscle_groups: ['chest'] },
          exercise_sets: [
            { weight_kg: 100, reps_completed: 10 },
            { weight_kg: 100, reps_completed: 10 },
            { weight_kg: 100, reps_completed: 9 },
            { weight_kg: 100, reps_completed: 8 },
          ],
        },
      ],
    },
  ];

  const immediate = calculateMuscleRecovery(sessions, nowMs);
  assert.ok(immediate.chest < 75, `Expected chest fatigued (<75%), got ${immediate.chest}`);
  assert.equal(immediate.quads, 100);

  const after72h = calculateMuscleRecovery(sessions, nowMs + 72 * 3600 * 1000);
  assert.ok(after72h.chest > immediate.chest && after72h.chest >= 85);
  for (const m of MUSCLE_GROUPS) {
    assert.ok(immediate[m] >= 0 && immediate[m] <= 100);
  }
});

test('generateSmartRoutine avoids fatigued muscles and respects referenceTimeMs', () => {
  const nowMs = Date.parse('2026-12-01T18:00:00Z');
  const heavyPushSession = {
    started_at: '2026-12-01T15:00:00Z',
    template_id: BUILTIN_WORKOUT_TEMPLATES[0].id,
    name: BUILTIN_WORKOUT_TEMPLATES[0].name,
    workout_session_exercises: [
      {
        exercises: { name: 'Barbell Bench Press', muscle_groups: ['chest', 'shoulders', 'triceps'] },
        exercise_sets: [
          { weight_kg: 90, reps_completed: 10 },
          { weight_kg: 90, reps_completed: 10 },
          { weight_kg: 90, reps_completed: 10 },
          { weight_kg: 90, reps_completed: 10 },
        ],
      },
    ],
  };

  const routine = generateSmartRoutine({
    goalType: 'muscle_gain',
    templates: BUILTIN_WORKOUT_TEMPLATES,
    recentSessions: [heavyPushSession],
    referenceTimeMs: nowMs,
  });

  assert.ok(routine.recommendedTemplate?.name);
  assert.notEqual(routine.recommendedTemplate.id, BUILTIN_WORKOUT_TEMPLATES[0].id);
  assert.ok(typeof routine.splitName === 'string' && routine.splitName.length > 0);
});

test('calculateStreak counts consecutive workout days accurately across local midnight', () => {
  const now = new Date(2026, 11, 1, 14, 0, 0);
  const sessions = [
    { started_at: new Date(2026, 11, 1, 10, 0, 0).toISOString() },
    { started_at: new Date(2026, 10, 30, 18, 0, 0).toISOString() },
    { started_at: new Date(2026, 10, 29, 17, 30, 0).toISOString() },
  ];
  assert.equal(calculateStreak(sessions, now), 3);
  assert.equal(calculateStreak([], now), 0);
});

test('calculateNutritionTargets computes Mifflin-St Jeor TDEE, macro splits, and water targets', () => {
  const res = calculateNutritionTargets(
    {
      gender: 'male',
      weight_kg: 82,
      height_cm: 182,
      date_of_birth: '2004-05-15',
      activity_level: 'moderate',
    },
    'muscle_gain',
    []
  );
  assert.ok(res.calorieGoal >= 2500 && res.calorieGoal <= 3600);
  assert.equal(res.stepCalories, 0);
  assert.equal(res.baseCalorieGoal, res.calorieGoal);
  assert.ok(res.macroGoals.protein >= 140);
  assert.ok(res.waterGoalMl >= 2500);

  const stepBurn = estimateStepCalories(5000, 70);
  assert.equal(stepBurn, 200);
  assert.equal(estimateStepCalories(0, 70), 0);

  const withSteps = calculateNutritionTargets(
    {
      gender: 'male',
      weight_kg: 82,
      height_cm: 182,
      date_of_birth: '2004-05-15',
      activity_level: 'moderate',
    },
    'muscle_gain',
    [],
    { todaySteps: 6000 }
  );
  assert.ok(withSteps.stepCalories > 200);
  assert.equal(withSteps.calorieGoal, withSteps.baseCalorieGoal + withSteps.stepCalories);
});

test('foodDatabase has 566+ verified items, bilingual search (SR/EN), and custom meal estimation', () => {
  assert.ok(FOOD_DATABASE_COUNT >= 566, `Expected >= 566 foods, got ${FOOD_DATABASE_COUNT}`);
  assert.equal(FOOD_DATABASE.length, FOOD_DATABASE_COUNT);

  for (const item of FOOD_DATABASE) {
    assert.ok(item.id && item.name && item.per100g);
    assert.ok(
      item.per100g.calories >= 0 &&
        item.per100g.protein >= 0 &&
        item.per100g.carbs >= 0 &&
        item.per100g.fats >= 0
    );
  }

  const srResults = searchFoods('ćevapi');
  assert.ok(srResults.length > 0, 'Expected Serbian diacritic search for ćevapi to match');
  const asciiResults = searchFoods('cevapi');
  assert.ok(asciiResults.length > 0, 'Expected diacritic-insensitive search for cevapi to match');

  const portion = calculateFoodMacros(srResults[0], 200);
  assert.equal(portion.grams, 200);
  assert.ok(portion.calories > 0);

  const customEst = estimateCustomMealNutrition('Grilled chicken with rice', 'medium', 'balanced');
  assert.ok(customEst.calories > 200 && customEst.protein > 15);
});

test('workoutCatalog deduplicates exercises and templates without losing built-in items', () => {
  assert.ok(BUILTIN_EXERCISES.length >= 40);
  assert.ok(BUILTIN_WORKOUT_TEMPLATES.length >= 6);

  const mergedEx = mergeExercisesWithCatalog([
    { id: 'db-uuid-1', name: 'Barbell Bench Press', muscle_groups: ['chest'] },
  ]);
  const benchMatches = mergedEx.filter(
    (e) => e.name.toLowerCase() === 'barbell bench press'
  );
  assert.equal(benchMatches.length, 1);
  assert.equal(benchMatches[0].id, 'db-uuid-1');

  const mergedTpl = mergeTemplatesWithCatalog([]);
  assert.equal(mergedTpl.length, BUILTIN_WORKOUT_TEMPLATES.length);
});
