/**
 * GymGO Deterministic Sports-Science Smart Engine
 * Pure algorithmic functions for 1RM estimation, double-progression overload,
 * adaptive Mifflin-St Jeor nutrition, 96h muscle recovery curves, smart routine
 * selection, streak calculation, and chart-ready performance analytics.
 */

const MS_PER_HOUR = 3600 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'biceps',
  'triceps',
  'core',
  'calves',
];

const LARGE_MUSCLES = new Set(['chest', 'back', 'quads', 'hamstrings', 'glutes']);

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  lightly_active: 1.375,
  moderate: 1.55,
  moderately_active: 1.55,
  active: 1.725,
  very_active: 1.9,
  extra_active: 1.9,
};

const WEEKLY_WORKOUT_TARGETS = {
  sedentary: 2,
  light: 3,
  lightly_active: 3,
  moderate: 4,
  moderately_active: 4,
  active: 5,
  very_active: 6,
  extra_active: 6,
};

function roundToStep(value, step) {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) return 0;
  return Math.round(value / step) * step;
}

function parseTimestamp(item) {
  if (!item) return null;
  if (item instanceof Date) {
    const t = item.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof item === 'number') {
    return Number.isFinite(item) ? item : null;
  }
  if (typeof item === 'string') {
    const t = new Date(item).getTime();
    return Number.isFinite(t) ? t : null;
  }
  const raw =
    item.completed_at ??
    item.ended_at ??
    item.performed_at ??
    item.measured_at ??
    item.recorded_at ??
    item.started_at ??
    item.workout_date ??
    item.session_date ??
    item.date ??
    item.created_at ??
    item.timestamp ??
    null;
  if (!raw) return null;
  const t = new Date(raw).getTime();
  return Number.isFinite(t) ? t : null;
}

function toLocalDateKey(ts) {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatShortDate(ts) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const d = new Date(ts);
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

/**
 * Hybrid Epley + Brzycki 1RM estimator rounded to nearest 0.5 kg.
 * - reps === 1: exact weightKg
 * - reps 2..10: average of Epley and Brzycki
 * - reps > 10: Epley
 */
export function estimate1RM(weightKg, reps) {
  const w = Number(weightKg);
  const r = Math.round(Number(reps));
  if (!Number.isFinite(w) || !Number.isFinite(r) || w <= 0 || r <= 0) {
    return 0;
  }
  if (r === 1) {
    return roundToStep(w, 0.5);
  }
  const epley = w * (1 + r / 30);
  if (r <= 10) {
    const brzycki = w * (36 / (37 - r));
    return roundToStep((epley + brzycki) / 2, 0.5);
  }
  return roundToStep(epley, 0.5);
}

/**
 * Parses rep strings such as "8-12", "10", "12-15" into { min, max, target }.
 */
export function parseRepRange(repStr) {
  if (typeof repStr === 'number' && Number.isFinite(repStr) && repStr > 0) {
    const val = Math.round(repStr);
    return { min: val, max: val, target: val };
  }
  const text = String(repStr ?? '').trim();
  const rangeMatch = text.match(/(\d+)\s*(?:-|to|\/)\s*(\d+)/i);
  if (rangeMatch) {
    const a = parseInt(rangeMatch[1], 10);
    const b = parseInt(rangeMatch[2], 10);
    const min = Math.max(1, Math.min(a, b));
    const max = Math.max(min, Math.max(a, b));
    return {
      min,
      max,
      target: Math.round((min + max) / 2),
    };
  }
  const singleMatch = text.match(/(\d+)/);
  if (singleMatch) {
    const val = Math.max(1, parseInt(singleMatch[1], 10));
    return { min: val, max: val, target: val };
  }
  return { min: 8, max: 12, target: 10 };
}

/**
 * Recommended rest interval in seconds based on rep range, category, and compound status.
 * - 150s for 1-5 reps
 * - 105s for 6-9 compound
 * - 90s for 8-12 hypertrophy
 * - 60s for 13+ / isolation / HIIT
 */
export function getRecommendedRestSeconds(reps, category = 'strength', isCompound = true) {
  const r = typeof reps === 'string' ? parseRepRange(reps).target : Number(reps) || 10;
  const cat = String(category || 'strength').toLowerCase();

  if (cat.includes('hiit') || cat.includes('cardio') || cat.includes('circuit') || cat.includes('conditioning')) {
    return 60;
  }
  if (r >= 1 && r <= 5) {
    return 150;
  }
  if (r >= 13) {
    return 60;
  }
  if (!isCompound || cat.includes('isolation')) {
    return 60;
  }
  if (cat.includes('hypertrophy') && r >= 8 && r <= 12) {
    return 90;
  }
  if (r >= 6 && r <= 9 && isCompound) {
    return 105;
  }
  if (r >= 8 && r <= 12) {
    return 90;
  }
  return 90;
}

function normalizeSetItem(rawSet) {
  if (!rawSet || typeof rawSet !== 'object') return null;
  if (rawSet.is_warmup === true || rawSet.warmup === true || rawSet.type === 'warmup') {
    return null;
  }
  const weight = Number(rawSet.weight_kg ?? rawSet.weightKg ?? rawSet.weight ?? 0);
  const reps = Math.round(Number(rawSet.reps_completed ?? rawSet.repsCompleted ?? rawSet.reps ?? 0));
  if (!Number.isFinite(reps) || reps <= 0) return null;
  const safeWeight = Number.isFinite(weight) && weight >= 0 ? weight : 0;
  return {
    weight_kg: safeWeight,
    reps_completed: reps,
    sessionKey: rawSet.session_id ?? rawSet.workout_id ?? rawSet.sessionId ?? null,
    timestamp: parseTimestamp(rawSet),
  };
}

function groupSetsIntoChronologicalSessions(historySets) {
  if (!Array.isArray(historySets) || historySets.length === 0) return [];

  // Handle nested session arrays or [{ sets: [...] }]
  if (Array.isArray(historySets[0]) || (historySets[0] && Array.isArray(historySets[0].sets))) {
    const sessions = historySets
      .map((entry, idx) => {
        const rawSets = Array.isArray(entry) ? entry : entry.sets;
        const sets = (rawSets || []).map(normalizeSetItem).filter(Boolean);
        const ts = Array.isArray(entry)
          ? sets.find((s) => s.timestamp !== null)?.timestamp ?? null
          : parseTimestamp(entry) ?? sets.find((s) => s.timestamp !== null)?.timestamp ?? null;
        return { sets, timestamp: ts, orderIndex: idx };
      })
      .filter((s) => s.sets.length > 0);

    const hasTimestamps = sessions.every((s) => s.timestamp !== null);
    if (hasTimestamps) {
      sessions.sort((a, b) => a.timestamp - b.timestamp);
    }
    return sessions.map((s) => s.sets);
  }

  // Flat array of set objects
  const normalized = historySets.map(normalizeSetItem).filter(Boolean);
  if (normalized.length === 0) return [];

  const hasSessionKeys = normalized.some((s) => s.sessionKey !== null);
  const distinctDates = new Set(
    normalized.filter((s) => s.timestamp !== null).map((s) => toLocalDateKey(s.timestamp))
  );

  if (!hasSessionKeys && distinctDates.size <= 1) {
    return [normalized];
  }

  const bucketMap = new Map();
  normalized.forEach((setItem, idx) => {
    const key =
      setItem.sessionKey !== null
        ? `id:${setItem.sessionKey}`
        : setItem.timestamp !== null
          ? `date:${toLocalDateKey(setItem.timestamp)}`
          : `idx:${idx}`;
    if (!bucketMap.has(key)) {
      bucketMap.set(key, { sets: [], timestamp: setItem.timestamp, firstIdx: idx });
    }
    const bucket = bucketMap.get(key);
    bucket.sets.push(setItem);
    if (bucket.timestamp === null && setItem.timestamp !== null) {
      bucket.timestamp = setItem.timestamp;
    }
  });

  const buckets = Array.from(bucketMap.values());
  if (buckets.every((b) => b.timestamp !== null)) {
    buckets.sort((a, b) => a.timestamp - b.timestamp);
  } else {
    buckets.sort((a, b) => a.firstIdx - b.firstIdx);
  }
  return buckets.map((b) => b.sets);
}

function computeSessionMetrics(sets) {
  let volume = 0;
  let totalReps = 0;
  let best1RM = 0;
  let bestSet = null;

  for (const s of sets) {
    const setVol = s.weight_kg * s.reps_completed;
    volume += setVol;
    totalReps += s.reps_completed;
    const est = estimate1RM(s.weight_kg, s.reps_completed);
    if (
      !bestSet ||
      est > best1RM ||
      (est === best1RM && s.reps_completed > bestSet.reps_completed)
    ) {
      best1RM = est;
      bestSet = {
        weight_kg: s.weight_kg,
        reps_completed: s.reps_completed,
        weightKg: s.weight_kg,
        reps: s.reps_completed,
        est1RM: est,
      };
    }
  }

  const performanceScore = best1RM > 0 ? best1RM * 1000 + volume : totalReps;
  return { volume, totalReps, best1RM, bestSet, performanceScore };
}

/**
 * Double-progression overload engine with automatic 2-session drop deload detection.
 */
export function calculateProgressiveOverload(
  historySets,
  targetRepRange = '8-12',
  equipmentType = 'free_weight',
  isCompound = true
) {
  const range = parseRepRange(targetRepRange);
  const categoryHint = range.max <= 5 ? 'strength' : range.max <= 12 ? 'hypertrophy' : 'endurance';
  const restSeconds = getRecommendedRestSeconds(range.target, categoryHint, isCompound);

  const sessions = groupSetsIntoChronologicalSessions(historySets);
  if (sessions.length === 0) {
    return {
      best1RM: 0,
      lastBestSet: null,
      volumeTrend: 'baseline',
      volumeDeltaPct: 0,
      recommendation: {
        suggestedWeightKg: 0,
        suggestedReps: range.min,
        action: 'baseline',
        badgeText: `Target ${range.min}-${range.max} reps`,
        reason: 'Establish your starting working weight with controlled form.',
        restSeconds,
      },
    };
  }

  const metricsPerSession = sessions.map(computeSessionMetrics);
  const lastSessionSets = sessions[sessions.length - 1];
  const lastMetrics = metricsPerSession[metricsPerSession.length - 1];

  let allTimeBest1RM = 0;
  for (const m of metricsPerSession) {
    if (m.best1RM > allTimeBest1RM) allTimeBest1RM = m.best1RM;
  }

  let volumeTrend = 'stable';
  let volumeDeltaPct = 0;
  if (metricsPerSession.length >= 2) {
    const prevMetrics = metricsPerSession[metricsPerSession.length - 2];
    const baseMetric = prevMetrics.volume > 0 ? prevMetrics.volume : prevMetrics.totalReps;
    const currMetric = lastMetrics.volume > 0 ? lastMetrics.volume : lastMetrics.totalReps;
    if (baseMetric > 0) {
      volumeDeltaPct = Math.round(((currMetric - baseMetric) / baseMetric) * 1000) / 10;
      if (volumeDeltaPct > 2) volumeTrend = 'up';
      else if (volumeDeltaPct < -2) volumeTrend = 'down';
    }
  }

  const eq = String(equipmentType || 'free_weight').toLowerCase();
  const workingWeight = Math.max(...lastSessionSets.map((s) => s.weight_kg));
  const isBodyweight =
    eq.includes('bodyweight') ||
    eq === 'body_weight' ||
    eq === 'bw' ||
    eq.includes('calisthenic') ||
    workingWeight === 0;

  // Check 2 consecutive sessions of performance decline
  let droppedTwoConsecutive = false;
  if (metricsPerSession.length >= 3) {
    const mPrev2 = metricsPerSession[metricsPerSession.length - 3];
    const mPrev1 = metricsPerSession[metricsPerSession.length - 2];
    const mCurr = metricsPerSession[metricsPerSession.length - 1];
    if (
      mPrev1.performanceScore < mPrev2.performanceScore &&
      mCurr.performanceScore < mPrev1.performanceScore
    ) {
      droppedTwoConsecutive = true;
    }
  }

  if (droppedTwoConsecutive) {
    if (isBodyweight) {
      const avgReps =
        lastSessionSets.reduce((sum, s) => sum + s.reps_completed, 0) / lastSessionSets.length;
      const deloadReps = Math.max(1, Math.min(range.min, Math.round(avgReps * 0.85)));
      return {
        best1RM: allTimeBest1RM,
        lastBestSet: lastMetrics.bestSet,
        volumeTrend,
        volumeDeltaPct,
        recommendation: {
          suggestedWeightKg: 0,
          suggestedReps: deloadReps,
          action: 'deload',
          badgeText: `Deload to ${deloadReps} reps`,
          reason: 'Performance dipped across 2 consecutive sessions. Reduce volume briefly to dissipate fatigue.',
          restSeconds,
        },
      };
    }

    const deloadWeight = Math.max(1.25, roundToStep(workingWeight * 0.9, 1.25));
    return {
      best1RM: allTimeBest1RM,
      lastBestSet: lastMetrics.bestSet,
      volumeTrend,
      volumeDeltaPct,
      recommendation: {
        suggestedWeightKg: Number(deloadWeight.toFixed(2)),
        suggestedReps: range.min,
        action: 'deload',
        badgeText: `Deload ${Number(deloadWeight.toFixed(2))} kg`,
        reason: 'Performance dropped for 2 consecutive sessions. Apply a 10% deload to restore neural recovery.',
        restSeconds,
      },
    };
  }

  const allSetsHitTopOfRange =
    lastSessionSets.length > 0 && lastSessionSets.every((s) => s.reps_completed >= range.max);

  if (allSetsHitTopOfRange) {
    if (isBodyweight) {
      const maxCompleted = Math.max(...lastSessionSets.map((s) => s.reps_completed));
      const nextReps = maxCompleted + 2;
      return {
        best1RM: allTimeBest1RM,
        lastBestSet: lastMetrics.bestSet,
        volumeTrend,
        volumeDeltaPct,
        recommendation: {
          suggestedWeightKg: 0,
          suggestedReps: nextReps,
          action: 'increase_reps',
          badgeText: '+2 reps',
          reason: `All working sets reached ${range.max}+ reps. Add +2 reps per set to continue overload.`,
          restSeconds,
        },
      };
    }

    let weightIncrement = 1.25;
    if (
      isCompound &&
      (eq.includes('barbell') ||
        eq.includes('machine') ||
        eq.includes('smith') ||
        eq === 'free_weight' ||
        eq.includes('plate') ||
        eq.includes('trap'))
    ) {
      weightIncrement = 2.5;
    } else if (eq.includes('dumbbell') || eq.includes('kettlebell')) {
      weightIncrement = 2.0;
    }

    const nextWeight = Number((workingWeight + weightIncrement).toFixed(2));
    return {
      best1RM: allTimeBest1RM,
      lastBestSet: lastMetrics.bestSet,
      volumeTrend,
      volumeDeltaPct,
      recommendation: {
        suggestedWeightKg: nextWeight,
        suggestedReps: range.min,
        action: 'increase_weight',
        badgeText: `+${weightIncrement} kg`,
        reason: `Completed all sets at >= ${range.max} reps. Increase load by +${weightIncrement} kg and reset to ${range.min} reps.`,
        restSeconds,
      },
    };
  }

  const topWeightSets = lastSessionSets.filter((s) => s.weight_kg === workingWeight);
  const avgTopReps =
    topWeightSets.reduce((sum, s) => sum + s.reps_completed, 0) / topWeightSets.length;

  if (avgTopReps < range.min - 1) {
    return {
      best1RM: allTimeBest1RM,
      lastBestSet: lastMetrics.bestSet,
      volumeTrend,
      volumeDeltaPct,
      recommendation: {
        suggestedWeightKg: workingWeight,
        suggestedReps: range.min,
        action: 'maintain',
        badgeText: `Hold ${workingWeight} kg`,
        reason: `Consolidate technique at ${workingWeight} kg until all sets reach ${range.min} reps.`,
        restSeconds,
      },
    };
  }

  const nextReps = Math.min(range.max, Math.max(range.min, Math.floor(avgTopReps) + 1));
  return {
    best1RM: allTimeBest1RM,
    lastBestSet: lastMetrics.bestSet,
    volumeTrend,
    volumeDeltaPct,
    recommendation: {
      suggestedWeightKg: workingWeight,
      suggestedReps: nextReps,
      action: 'increase_reps',
      badgeText: '+1 rep',
      reason: `Keep ${workingWeight > 0 ? `${workingWeight} kg` : 'bodyweight'} and push for ${nextReps} reps per set.`,
      restSeconds,
    },
  };
}

function resolveAge(profile) {
  const explicitAge = Number(profile?.age);
  if (Number.isFinite(explicitAge) && explicitAge >= 12 && explicitAge <= 100) {
    return explicitAge;
  }
  const dob = profile?.birth_date ?? profile?.date_of_birth ?? profile?.dob ?? null;
  if (dob) {
    const dobTs = new Date(dob).getTime();
    if (Number.isFinite(dobTs)) {
      const years = Math.floor((Date.now() - dobTs) / (365.25 * MS_PER_DAY));
      if (years >= 12 && years <= 100) return years;
    }
  }
  return 26;
}

/**
 * Deterministic walking calorie burn estimate from step count and body weight.
 * ~0.04 kcal/step at 70 kg, scaled linearly by weight (~40 kcal per 1,000 steps at 70 kg).
 */
export function estimateStepCalories(steps, weightKg = 75) {
  const safeSteps = Math.max(0, Number(steps) || 0);
  if (safeSteps <= 0) return 0;
  const safeWeight = Math.max(35, Math.min(250, Number(weightKg) || 75));
  return Math.round(safeSteps * 0.04 * (safeWeight / 70));
}

/**
 * Calculates Mifflin-St Jeor BMR, TDEE, macro splits, hydration goal, and
 * smooth adaptive TDEE calibration when >= 3 weight logs span >= 10 days.
 * Optionally adds daily step-burned calories to the active daily calorie target.
 */
export function calculateNutritionTargets(
  profile = {},
  goalType = 'muscle_gain',
  recentMeasurements = [],
  options = {}
) {
  const weightKg = Math.max(35, Number(profile?.weight_kg ?? profile?.weightKg ?? profile?.weight) || 75);
  const heightCm = Math.max(120, Number(profile?.height_cm ?? profile?.heightCm ?? profile?.height) || 175);
  const age = resolveAge(profile);
  const genderRaw = String(profile?.gender ?? profile?.sex ?? 'male').toLowerCase();
  const isFemale = genderRaw === 'female' || genderRaw === 'f' || genderRaw === 'woman';

  const activityKey = String(profile?.activity_level ?? profile?.activityLevel ?? 'moderate')
    .toLowerCase()
    .trim();
  const multiplier = ACTIVITY_MULTIPLIERS[activityKey] || 1.55;

  const rawBmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (isFemale ? -161 : 5);
  const bmr = Math.round(rawBmr);
  const tdee = Math.round(rawBmr * multiplier);

  const normalizedGoal = String(goalType || profile?.goal || profile?.goal_type || 'muscle_gain')
    .toLowerCase()
    .trim();

  let calorieDelta = 300;
  let proteinPerKg = 2.0;
  let fatCalorieRatio = 0.25;
  let expectedWeeklyKg = 0.27;
  let goalLabel = 'Muscle Gain';

  if (
    normalizedGoal === 'weight_loss' ||
    normalizedGoal === 'fat_loss' ||
    normalizedGoal === 'lose_weight' ||
    normalizedGoal === 'cut'
  ) {
    calorieDelta = -450;
    proteinPerKg = 2.2;
    fatCalorieRatio = 0.25;
    expectedWeeklyKg = -0.41;
    goalLabel = 'Weight Loss';
  } else if (normalizedGoal === 'strength' || normalizedGoal === 'power') {
    calorieDelta = 200;
    proteinPerKg = 2.0;
    fatCalorieRatio = 0.28;
    expectedWeeklyKg = 0.18;
    goalLabel = 'Strength & Power';
  } else if (normalizedGoal === 'endurance' || normalizedGoal === 'conditioning' || normalizedGoal === 'athletic') {
    calorieDelta = 200;
    proteinPerKg = 1.7;
    fatCalorieRatio = 0.22;
    expectedWeeklyKg = 0.15;
    goalLabel = 'Endurance & Performance';
  } else if (normalizedGoal === 'maintenance' || normalizedGoal === 'recomp') {
    calorieDelta = 0;
    proteinPerKg = 1.9;
    fatCalorieRatio = 0.25;
    expectedWeeklyKg = 0;
    goalLabel = 'Maintenance & Recomp';
  }

  // Adaptive TDEE calibration from weight trend (>= 3 entries spanning >= 10 days)
  let adaptiveAdjustment = 0;
  if (Array.isArray(recentMeasurements) && recentMeasurements.length >= 3) {
    const validWeights = recentMeasurements
      .map((m) => ({
        weight: Number(m?.weight_kg ?? m?.weightKg ?? m?.weight),
        ts: parseTimestamp(m),
      }))
      .filter((m) => Number.isFinite(m.weight) && m.weight > 25 && m.ts !== null)
      .sort((a, b) => a.ts - b.ts);

    if (validWeights.length >= 3) {
      const spanDays = (validWeights[validWeights.length - 1].ts - validWeights[0].ts) / MS_PER_DAY;
      if (spanDays >= 10) {
        const t0 = validWeights[0].ts;
        const n = validWeights.length;
        let sumX = 0;
        let sumY = 0;
        let sumXY = 0;
        let sumXX = 0;
        for (const pt of validWeights) {
          const x = (pt.ts - t0) / MS_PER_DAY;
          const y = pt.weight;
          sumX += x;
          sumY += y;
          sumXY += x * y;
          sumXX += x * x;
        }
        const denom = n * sumXX - sumX * sumX;
        if (denom > 0) {
          const slopeKgPerDay = (n * sumXY - sumX * sumY) / denom;
          const actualWeeklyKg = slopeKgPerDay * 7;
          const weeklyErrorKg = actualWeeklyKg - expectedWeeklyKg;
          // 1 kg tissue ~ 7700 kcal -> 1100 kcal/day per kg/week; apply 50% damping for smooth stability
          const rawAdj = Math.round(-weeklyErrorKg * 550);
          adaptiveAdjustment = Math.max(-250, Math.min(250, rawAdj));
        }
      }
    }
  }

  const minCalorieFloor = isFemale ? 1400 : 1650;
  let baseCalorieGoal = tdee + calorieDelta + adaptiveAdjustment;
  if (calorieDelta < 0 || baseCalorieGoal < minCalorieFloor) {
    baseCalorieGoal = Math.max(minCalorieFloor, baseCalorieGoal);
  }
  baseCalorieGoal = Math.round(baseCalorieGoal);

  const explicitStepCalories = Number(options?.stepCalories);
  const stepCalories =
    Number.isFinite(explicitStepCalories) && explicitStepCalories > 0
      ? Math.round(explicitStepCalories)
      : estimateStepCalories(options?.todaySteps, weightKg);

  const calorieGoal = Math.round(baseCalorieGoal + stepCalories);

  const protein = Math.round(proteinPerKg * weightKg);
  const fats = Math.round((calorieGoal * fatCalorieRatio) / 9);
  const remainingCalories = Math.max(0, calorieGoal - protein * 4 - fats * 9);
  const carbs = Math.round(remainingCalories / 4);

  const isHighActivity =
    activityKey === 'active' || activityKey === 'very_active' || activityKey === 'extra_active';
  const waterGoalMl = Math.round(weightKg * 35 + (isHighActivity ? 500 : 0));

  return {
    bmr,
    tdee,
    baseCalorieGoal,
    stepCalories,
    calorieGoal,
    adaptiveAdjustment,
    waterGoalMl,
    macroGoals: {
      protein,
      carbs,
      fats,
    },
    goalLabel,
  };
}

function mapTokenToMuscles(rawText) {
  const text = String(rawText || '').toLowerCase();
  if (!text) return { primary: [], secondary: [] };

  const primary = new Set();
  const secondary = new Set();

  // Direct muscle group matches
  if (text.includes('chest') || text.includes('pec')) primary.add('chest');
  if (text.includes('back') || text.includes('lat') || text.includes('rhomboid') || text.includes('trap')) {
    primary.add('back');
  }
  if (text.includes('shoulder') || text.includes('delt')) primary.add('shoulders');
  if (text.includes('quad')) primary.add('quads');
  if (text.includes('hamstring')) primary.add('hamstrings');
  if (text.includes('glute') || text.includes('hip thrust')) primary.add('glutes');
  if (text.includes('bicep') || text.includes('brachialis')) primary.add('biceps');
  if (text.includes('tricep')) primary.add('triceps');
  if (text.includes('core') || text.includes('abs') || text.includes('abdomin') || text.includes('oblique')) {
    primary.add('core');
  }
  if (text.includes('calf') || text.includes('calves') || text.includes('soleus')) primary.add('calves');

  // Exercise movement pattern heuristics
  if (text.includes('bench') || text.includes('push-up') || text.includes('pushup') || text.includes('chest fly') || text.includes('pec deck') || text.includes('dip')) {
    primary.add('chest');
    secondary.add('triceps');
    secondary.add('shoulders');
  }
  if (text.includes('overhead press') || text.includes('shoulder press') || text.includes('military press') || text.includes('arnold press')) {
    primary.add('shoulders');
    secondary.add('triceps');
  }
  if (text.includes('lateral raise') || text.includes('front raise') || text.includes('rear delt') || text.includes('face pull') || text.includes('upright row')) {
    primary.add('shoulders');
  }
  if (text.includes('pull-up') || text.includes('pullup') || text.includes('chin-up') || text.includes('pulldown') || text.includes('row') || text.includes('pullover')) {
    primary.add('back');
    secondary.add('biceps');
  }
  if (text.includes('deadlift') || text.includes('rdl') || text.includes('good morning')) {
    primary.add('hamstrings');
    primary.add('glutes');
    secondary.add('back');
  }
  if (text.includes('squat') || text.includes('leg press') || text.includes('hack squat') || text.includes('lunge') || text.includes('split squat') || text.includes('step-up')) {
    primary.add('quads');
    primary.add('glutes');
    secondary.add('hamstrings');
  }
  if (text.includes('leg extension')) {
    primary.add('quads');
  }
  if (text.includes('leg curl')) {
    primary.add('hamstrings');
  }
  if (text.includes('curl') && !text.includes('leg curl') && !text.includes('nordic')) {
    primary.add('biceps');
  }
  if (text.includes('pushdown') || text.includes('skullcrusher') || text.includes('tricep extension') || text.includes('kickback')) {
    primary.add('triceps');
  }
  if (text.includes('plank') || text.includes('crunch') || text.includes('leg raise') || text.includes('ab wheel') || text.includes('russian twist') || text.includes('pallof')) {
    primary.add('core');
  }
  if (text.includes('legs') && primary.size === 0) {
    primary.add('quads');
    primary.add('hamstrings');
    primary.add('glutes');
  }
  if (text.includes('arms') && primary.size === 0) {
    primary.add('biceps');
    primary.add('triceps');
  }
  if (text === 'push' || text.includes('push day')) {
    primary.add('chest');
    primary.add('shoulders');
    primary.add('triceps');
  }
  if (text === 'pull' || text.includes('pull day')) {
    primary.add('back');
    primary.add('biceps');
  }
  if (text.includes('upper') && primary.size === 0) {
    primary.add('chest');
    primary.add('back');
    primary.add('shoulders');
  }
  if (text.includes('lower') && primary.size === 0) {
    primary.add('quads');
    primary.add('hamstrings');
    primary.add('glutes');
    secondary.add('calves');
  }
  if (text.includes('full body') || text.includes('full_body')) {
    primary.add('chest');
    primary.add('back');
    primary.add('quads');
    secondary.add('shoulders');
    secondary.add('glutes');
    secondary.add('core');
  }

  for (const p of primary) {
    secondary.delete(p);
  }

  return {
    primary: Array.from(primary),
    secondary: Array.from(secondary),
  };
}

function extractSessionMuscleSets(session) {
  const counts = {};
  for (const m of MUSCLE_GROUPS) counts[m] = 0;

  if (!session || typeof session !== 'object') return counts;

  const exercisesList =
    session.workout_session_exercises ||
    session.exercises ||
    session.workout_exercises ||
    session.workout_template_exercises ||
    null;

  if (Array.isArray(exercisesList) && exercisesList.length > 0) {
    for (const exItem of exercisesList) {
      const exObj = exItem?.exercise || exItem?.exercises || exItem;
      const mgStr = Array.isArray(exObj?.muscle_groups) ? exObj.muscle_groups.join(' ') : '';
      const secStr = Array.isArray(exObj?.secondary_muscles) ? exObj.secondary_muscles.join(' ') : '';
      const descriptor = [
        mgStr,
        secStr,
        exObj?.muscle_group,
        exObj?.target_muscle,
        exObj?.primary_muscle,
        exObj?.name,
        exItem?.exercise_name,
        exItem?.name,
        exItem?.muscle_group,
      ]
        .filter(Boolean)
        .join(' ');

      const { primary, secondary } = mapTokenToMuscles(descriptor);
      const rawItemSets = exItem?.exercise_sets || exItem?.sets;
      const setCount = Array.isArray(rawItemSets)
        ? Math.max(1, rawItemSets.length)
        : Number(exItem?.sets_completed ?? exItem?.target_sets ?? exItem?.sets_count ?? 3) || 3;

      for (const p of primary) counts[p] += setCount;
      for (const s of secondary) counts[s] += setCount * 0.5;
    }
    return counts;
  }

  const rawSets = session.workout_sets || session.sets || null;
  if (Array.isArray(rawSets) && rawSets.length > 0) {
    for (const s of rawSets) {
      if (s?.is_warmup === true) continue;
      const exObj = s?.exercise || s?.exercises || s;
      const descriptor = [
        exObj?.muscle_group,
        exObj?.target_muscle,
        exObj?.name,
        s?.exercise_name,
        s?.muscle_group,
      ]
        .filter(Boolean)
        .join(' ');
      const { primary, secondary } = mapTokenToMuscles(descriptor);
      for (const p of primary) counts[p] += 1;
      for (const sec of secondary) counts[sec] += 0.5;
    }
    return counts;
  }

  if (Array.isArray(session.muscle_groups)) {
    for (const mg of session.muscle_groups) {
      const { primary, secondary } = mapTokenToMuscles(mg);
      for (const p of primary) counts[p] += 4;
      for (const sec of secondary) counts[sec] += 2;
    }
    return counts;
  }

  const titleDescriptor = [session.name, session.title, session.workout_name, session.focus]
    .filter(Boolean)
    .join(' ');
  const { primary, secondary } = mapTokenToMuscles(titleDescriptor);
  for (const p of primary) counts[p] += 4;
  for (const sec of secondary) counts[sec] += 2;
  return counts;
}

/**
 * Computes recovery percentage (0..100) per muscle group over a 96-hour window
 * using elapsed hours and working set volume.
 */
export function calculateMuscleRecovery(sessionsWithExercises = [], referenceNow = Date.now()) {
  const nowTs = typeof referenceNow === 'number' ? referenceNow : new Date(referenceNow).getTime();
  const fatigueMap = {};
  for (const m of MUSCLE_GROUPS) fatigueMap[m] = 0;

  if (!Array.isArray(sessionsWithExercises) || sessionsWithExercises.length === 0) {
    const fresh = {};
    for (const m of MUSCLE_GROUPS) fresh[m] = 100;
    return fresh;
  }

  for (const session of sessionsWithExercises) {
    const sessionTs = parseTimestamp(session);
    if (sessionTs === null || sessionTs > nowTs) continue;
    const elapsedHours = (nowTs - sessionTs) / MS_PER_HOUR;
    if (elapsedHours > 96) continue;

    const muscleSets = extractSessionMuscleSets(session);
    for (const m of MUSCLE_GROUPS) {
      const effectiveSets = muscleSets[m];
      if (!effectiveSets || effectiveSets <= 0) continue;

      const baseHours = LARGE_MUSCLES.has(m) ? 54 : 40;
      const recoveryWindowHours = Math.min(96, baseHours + Math.min(30, effectiveSets * 2.5));
      if (elapsedHours >= recoveryWindowHours) continue;

      const initialFatigue = Math.min(95, 30 + effectiveSets * 8);
      const remainingFatigue = initialFatigue * (1 - elapsedHours / recoveryWindowHours);
      fatigueMap[m] += remainingFatigue;
    }
  }

  const recovery = {};
  for (const m of MUSCLE_GROUPS) {
    recovery[m] = Math.round(Math.max(0, Math.min(100, 100 - fatigueMap[m])));
  }
  return recovery;
}

function inspectTemplateProfile(template) {
  const exercises =
    template?.workout_exercises ||
    template?.exercises ||
    template?.workout_template_exercises ||
    template?.template_exercises ||
    [];

  const primaryScores = {};
  for (const m of MUSCLE_GROUPS) primaryScores[m] = 0;

  let repSum = 0;
  let repCount = 0;

  for (const item of exercises) {
    const exObj = item?.exercise || item?.exercises || item;
    const mgStr = Array.isArray(exObj?.muscle_groups) ? exObj.muscle_groups.join(' ') : '';
    const descriptor = [
      mgStr,
      exObj?.muscle_group,
      exObj?.target_muscle,
      exObj?.name,
      item?.exercise_name,
      item?.name,
    ]
      .filter(Boolean)
      .join(' ');
    const sets = Number(item?.target_sets ?? item?.sets_count ?? item?.sets ?? 3) || 3;
    const { primary, secondary } = mapTokenToMuscles(descriptor);
    for (const p of primary) primaryScores[p] += sets;
    for (const s of secondary) primaryScores[s] += sets * 0.4;

    const repSpec = item?.target_reps ?? item?.reps ?? exObj?.default_reps ?? null;
    if (repSpec) {
      repSum += parseRepRange(repSpec).target;
      repCount += 1;
    }
  }

  const headerText = [
    template?.name,
    template?.title,
    template?.category,
    template?.focus,
    template?.description,
    ...(Array.isArray(template?.muscle_groups) ? template.muscle_groups : []),
  ]
    .filter(Boolean)
    .join(' ');

  if (Object.values(primaryScores).every((v) => v === 0)) {
    const { primary, secondary } = mapTokenToMuscles(headerText);
    for (const p of primary) primaryScores[p] += 4;
    for (const s of secondary) primaryScores[s] += 2;
  }

  const targetMuscles = MUSCLE_GROUPS.filter((m) => primaryScores[m] >= 2).sort(
    (a, b) => primaryScores[b] - primaryScores[a]
  );

  const avgReps = repCount > 0 ? repSum / repCount : 10;
  return {
    targetMuscles,
    headerText: headerText.toLowerCase(),
    avgReps,
  };
}

function resolveSplitName(goal, activityLevel) {
  const g = String(goal || 'muscle_gain').toLowerCase();
  const act = String(activityLevel || 'moderate').toLowerCase();
  if (g === 'strength') return 'Strength Conjugate Upper / Lower';
  if (g === 'endurance') return 'Athletic Conditioning & Stamina Split';
  if (g === 'weight_loss') return 'Metabolic Full-Body & Hypertrophy Split';
  if (act === 'active' || act === 'very_active' || act === 'extra_active') {
    return 'Push / Pull / Legs Hypertrophy Split';
  }
  return 'Upper / Lower Hypertrophy Split';
}

/**
 * Selects and ranks workout templates using 96h muscle recovery, goal alignment,
 * and recent session rotation, strictly avoiding muscles < 65% recovered when alternatives exist.
 */
export function generateSmartRoutine({
  profile = {},
  goalType = 'muscle_gain',
  templates = [],
  recentSessions = [],
  referenceTimeMs = Date.now(),
} = {}) {
  const effectiveGoal = String(goalType || profile?.goal || profile?.goal_type || 'muscle_gain')
    .toLowerCase()
    .trim();
  const muscleRecovery = calculateMuscleRecovery(recentSessions, referenceTimeMs);
  const splitName = resolveSplitName(effectiveGoal, profile?.activity_level);

  const avgSystemicRecovery = Math.round(
    MUSCLE_GROUPS.reduce((sum, m) => sum + muscleRecovery[m], 0) / MUSCLE_GROUPS.length
  );

  if (!Array.isArray(templates) || templates.length === 0) {
    return {
      recommendedTemplate: null,
      rankedTemplates: [],
      readinessScore: avgSystemicRecovery,
      rationale:
        'Create or load workout templates to enable automatic recovery-based session selection.',
      splitName,
      muscleRecovery,
    };
  }

  // Find most recent session to prevent back-to-back identical workouts
  const sortedSessions = [...recentSessions]
    .map((s) => ({ session: s, ts: parseTimestamp(s) ?? 0 }))
    .sort((a, b) => b.ts - a.ts);
  const lastSession = sortedSessions[0]?.session || null;
  const lastTemplateId =
    lastSession?.template_id ?? lastSession?.workout_template_id ?? lastSession?.workout_id ?? null;
  const lastSessionName = String(
    lastSession?.name ?? lastSession?.title ?? lastSession?.workouts?.name ?? ''
  )
    .toLowerCase()
    .trim();

  const scored = templates.map((template) => {
    const info = inspectTemplateProfile(template);
    const targets = info.targetMuscles;

    const avgTargetRecovery =
      targets.length > 0
        ? Math.round(targets.reduce((sum, m) => sum + muscleRecovery[m], 0) / targets.length)
        : avgSystemicRecovery;

    const fatiguedTargets = targets.filter((m) => muscleRecovery[m] < 65);
    let score = avgTargetRecovery;

    // Penalize templates hitting muscles < 65% recovered
    for (const fm of fatiguedTargets) {
      score -= 35 + (65 - muscleRecovery[fm]);
    }

    // Goal alignment bonus
    const text = info.headerText;
    if (effectiveGoal === 'muscle_gain') {
      if (text.includes('hypertrophy') || text.includes('push') || text.includes('pull') || text.includes('legs') || text.includes('upper') || text.includes('lower') || (info.avgReps >= 8 && info.avgReps <= 12)) {
        score += 18;
      }
    } else if (effectiveGoal === 'strength') {
      if (text.includes('strength') || text.includes('power') || text.includes('heavy') || info.avgReps <= 6) {
        score += 22;
      }
    } else if (effectiveGoal === 'weight_loss') {
      if (text.includes('full body') || text.includes('hiit') || text.includes('metabolic') || text.includes('circuit') || text.includes('burn') || targets.length >= 3) {
        score += 20;
      }
    } else if (effectiveGoal === 'endurance') {
      if (text.includes('endurance') || text.includes('conditioning') || text.includes('cardio') || text.includes('athletic') || info.avgReps >= 12) {
        score += 20;
      }
    }

    // Anti-repeat rotation penalty
    const tplName = String(template?.name ?? template?.title ?? '').toLowerCase().trim();
    if (
      (lastTemplateId && template?.id === lastTemplateId) ||
      (lastSessionName && tplName && lastSessionName === tplName)
    ) {
      score -= 22;
    }

    return {
      template,
      score,
      targets,
      fatiguedTargets,
      avgTargetRecovery,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const winner = scored[0];
  const readinessScore = Math.max(
    15,
    Math.min(100, Math.round(winner.avgTargetRecovery * 0.75 + avgSystemicRecovery * 0.25))
  );

  const fatiguedGlobal = MUSCLE_GROUPS.filter((m) => muscleRecovery[m] < 65);
  const templateTitle = winner.template?.name || winner.template?.title || 'Selected Routine';

  let rationale = `${templateTitle} aligns with your ${effectiveGoal.replace('_', ' ')} phase at ${winner.avgTargetRecovery}% target muscle readiness.`;
  if (winner.fatiguedTargets.length === 0 && fatiguedGlobal.length > 0) {
    rationale = `${templateTitle} targets fresh muscle groups (${winner.avgTargetRecovery}% recovered) while allowing ${fatiguedGlobal.slice(0, 2).join(' and ')} to finish recovering.`;
  } else if (winner.fatiguedTargets.length > 0) {
    rationale = `Most muscle groups are still recovering (${readinessScore}% readiness). ${templateTitle} is the least fatigued option; keep RPE moderate today.`;
  }

  return {
    recommendedTemplate: winner.template,
    rankedTemplates: scored.map((s) => s.template),
    readinessScore,
    rationale,
    splitName,
    muscleRecovery,
  };
}

/**
 * Shared consecutive workout day streak helper (allows today or yesterday as active streak head).
 */
export function calculateStreak(sessions = [], referenceNow = Date.now()) {
  if (!Array.isArray(sessions) || sessions.length === 0) return 0;

  const nowTs = typeof referenceNow === 'number' ? referenceNow : new Date(referenceNow).getTime();
  const todayDate = new Date(nowTs);
  todayDate.setHours(0, 0, 0, 0);
  const todayKey = toLocalDateKey(todayDate.getTime());

  const yesterdayDate = new Date(todayDate.getTime());
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterdayDate.getTime());

  const activeDateKeys = new Set();
  for (const s of sessions) {
    const ts = parseTimestamp(s);
    if (ts === null) continue;
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    if (d.getTime() <= todayDate.getTime()) {
      activeDateKeys.add(toLocalDateKey(d.getTime()));
    }
  }

  if (activeDateKeys.size === 0) return 0;

  let cursorDate = null;
  if (activeDateKeys.has(todayKey)) {
    cursorDate = new Date(todayDate.getTime());
  } else if (activeDateKeys.has(yesterdayKey)) {
    cursorDate = new Date(yesterdayDate.getTime());
  } else {
    return 0;
  }

  let streak = 0;
  while (activeDateKeys.has(toLocalDateKey(cursorDate.getTime()))) {
    streak += 1;
    cursorDate.setDate(cursorDate.getDate() - 1);
  }
  return streak;
}

function extractSessionVolumeAndPRs(session, prMap) {
  let sessionVolume = 0;

  const recordSetForPR = (exName, rawWeight, rawReps) => {
    const w = Number(rawWeight ?? 0);
    const r = Math.round(Number(rawReps ?? 0));
    if (!Number.isFinite(r) || r <= 0) return;
    const safeW = Number.isFinite(w) && w >= 0 ? w : 0;
    sessionVolume += safeW * r;

    const cleanName = String(exName || '').trim();
    if (!cleanName || safeW <= 0) return;
    const est1RM = estimate1RM(safeW, r);
    const existing = prMap.get(cleanName);
    if (!existing || est1RM > existing.est1RM) {
      prMap.set(cleanName, {
        name: cleanName,
        bestWeight: safeW,
        bestReps: r,
        est1RM,
      });
    }
  };

  const exercises =
    session?.workout_session_exercises ||
    session?.exercises ||
    session?.workout_exercises ||
    null;
  if (Array.isArray(exercises) && exercises.length > 0) {
    for (const exItem of exercises) {
      const exObj = exItem?.exercise || exItem?.exercises || exItem;
      const name = exObj?.name || exItem?.exercise_name || exItem?.name || '';
      const setsArr = exItem?.exercise_sets || exItem?.sets;
      if (Array.isArray(setsArr)) {
        for (const s of setsArr) {
          if (s?.is_warmup === true) continue;
          recordSetForPR(
            name,
            s?.weight_kg ?? s?.weightKg ?? s?.weight,
            s?.reps_completed ?? s?.repsCompleted ?? s?.reps
          );
        }
      }
    }
  } else if (Array.isArray(session?.workout_sets || session?.sets)) {
    const flatSets = session.workout_sets || session.sets;
    for (const s of flatSets) {
      if (s?.is_warmup === true) continue;
      const exObj = s?.exercise || s?.exercises || s;
      const name = exObj?.name || s?.exercise_name || s?.name || '';
      recordSetForPR(
        name,
        s?.weight_kg ?? s?.weightKg ?? s?.weight,
        s?.reps_completed ?? s?.repsCompleted ?? s?.reps
      );
    }
  }

  if (sessionVolume === 0) {
    const precomputed = Number(
      session?.total_volume ?? session?.volume_kg ?? session?.totalVolume ?? 0
    );
    if (Number.isFinite(precomputed) && precomputed > 0) {
      sessionVolume = precomputed;
    }
  }

  return sessionVolume;
}

/**
 * Computes chart-ready performance analytics for ProfileScreen:
 * weeklyVolume (6 weeks), weightTrend (6-8 points), consistencyScore (0-100),
 * topExercisePRs (top 5 by 1RM), muscleDistribution (last 30d sets), and streakDays.
 */
export function computePerformanceAnalytics({
  sessions = [],
  measurements = [],
  profile = {},
  referenceNow = Date.now(),
} = {}) {
  const nowTs = typeof referenceNow === 'number' ? referenceNow : new Date(referenceNow).getTime();
  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeMeasurements = Array.isArray(measurements) ? measurements : [];

  // Build 6 weekly buckets anchored to Monday-Sunday or rolling 7-day windows ending today
  const endOfToday = new Date(nowTs);
  endOfToday.setHours(23, 59, 59, 999);
  const weekBuckets = [];
  for (let i = 5; i >= 0; i -= 1) {
    const bucketEnd = endOfToday.getTime() - i * 7 * MS_PER_DAY;
    const bucketStart = bucketEnd - 7 * MS_PER_DAY + 1;
    weekBuckets.push({
      start: bucketStart,
      end: bucketEnd,
      label: formatShortDate(bucketStart),
      volume: 0,
    });
  }

  const thirtyDaysAgo = nowTs - 30 * MS_PER_DAY;
  const workoutDaysLast30 = new Set();
  const prMap = new Map();
  const muscleDistribution = {};
  for (const m of MUSCLE_GROUPS) muscleDistribution[m] = 0;

  for (const session of safeSessions) {
    const ts = parseTimestamp(session);
    const vol = extractSessionVolumeAndPRs(session, prMap);

    if (ts !== null) {
      for (const wb of weekBuckets) {
        if (ts >= wb.start && ts <= wb.end) {
          wb.volume += vol;
          break;
        }
      }
      if (ts >= thirtyDaysAgo && ts <= endOfToday.getTime()) {
        workoutDaysLast30.add(toLocalDateKey(ts));
        const mSets = extractSessionMuscleSets(session);
        for (const m of MUSCLE_GROUPS) {
          muscleDistribution[m] += mSets[m];
        }
      }
    }
  }

  for (const m of MUSCLE_GROUPS) {
    muscleDistribution[m] = Math.round(muscleDistribution[m]);
  }

  const weeklyVolume = {
    labels: weekBuckets.map((b) => b.label),
    data: weekBuckets.map((b) => Math.round(b.volume)),
  };

  // Weight trend: last 6-8 chronological points
  const validWeightPoints = safeMeasurements
    .map((m) => ({
      weight: Number(m?.weight_kg ?? m?.weightKg ?? m?.weight),
      ts: parseTimestamp(m),
    }))
    .filter((m) => Number.isFinite(m.weight) && m.weight > 20 && m.ts !== null)
    .sort((a, b) => a.ts - b.ts)
    .slice(-8);

  let weightTrend;
  if (validWeightPoints.length > 0) {
    weightTrend = {
      labels: validWeightPoints.map((pt) => formatShortDate(pt.ts)),
      data: validWeightPoints.map((pt) => Number(pt.weight.toFixed(1))),
    };
  } else {
    const fallbackWeight = Number(profile?.weight_kg ?? profile?.weightKg ?? profile?.weight ?? 0);
    weightTrend =
      fallbackWeight > 20
        ? { labels: ['Current'], data: [Number(fallbackWeight.toFixed(1))] }
        : { labels: [], data: [] };
  }

  // Consistency score: workouts in last 30 days vs activity target
  const activityKey = String(profile?.activity_level ?? profile?.activityLevel ?? 'moderate')
    .toLowerCase()
    .trim();
  const weeklyTarget = WEEKLY_WORKOUT_TARGETS[activityKey] || 4;
  const expectedMonthlyWorkouts = (weeklyTarget * 30) / 7;
  const consistencyScore = Math.min(
    100,
    Math.round((workoutDaysLast30.size / expectedMonthlyWorkouts) * 100)
  );

  const topExercisePRs = Array.from(prMap.values())
    .sort((a, b) => b.est1RM - a.est1RM)
    .slice(0, 5);

  const streakDays = calculateStreak(safeSessions, nowTs);

  return {
    weeklyVolume,
    weightTrend,
    consistencyScore,
    topExercisePRs,
    muscleDistribution,
    streakDays,
  };
}
