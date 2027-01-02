import type { Phase, Macros, Profile, BmrFormula, Measurement } from 'src/types/progress';

// Días base con los que se diseñó el menú de 5 semanas
export const BASE_KCAL = { training: 2770, rest: 2390 };
const DAY_GAP = BASE_KCAL.training - BASE_KCAL.rest;
const KCAL_PER_KG = 7700;

export const kcal = (m: Macros) => 4 * m.p + 4 * m.c + 9 * m.f;

export const sumMacros = (list: Macros[]): Macros =>
  list.reduce((a, m) => ({ p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }), { p: 0, c: 0, f: 0 });

/** Fórmula de la Marina de EE. UU. Puede fallar unos 3-4 puntos. */
export function bodyFat(profile: Pick<Profile, 'sex' | 'height' | 'hip'>, waist: number, neck: number) {
  const { log10 } = Math;
  let value: number;
  if (profile.sex === 'h') {
    if (waist <= neck) return null;
    value = 495 / (1.0324 - 0.19077 * log10(waist - neck) + 0.15456 * log10(profile.height)) - 450;
  } else {
    if (!profile.hip || waist + profile.hip <= neck) return null;
    value =
      495 /
        (1.29579 - 0.35004 * log10(waist + profile.hip - neck) + 0.221 * log10(profile.height)) -
      450;
  }
  return value >= 3 && value <= 60 ? value : null;
}

/** Índice de masa magra normalizado a 1,80 m (Kouri, 1995). */
export const ffmi = (lean: number, height: number) =>
  lean / (height / 100) ** 2 + 6.3 * (1.8 - height / 100);

/** Contraste por cintura y altura (RFM; Woolcott y Bergman, 2018). Población general. */
export const relativeFatMass = (sex: Profile['sex'], height: number, waist: number) =>
  64 - 20 * (height / waist) + (sex === 'm' ? 12 : 0);

type Body = Pick<Profile, 'sex' | 'height' | 'age'>;

/** Metabolismo basal en kcal/día. Altura en cm. */
export const BMR = {
  tenHaaf: (b: Body, w: number) =>
    11.936 * w + 5.87728 * b.height - 8.129 * b.age + (b.sex === 'h' ? 191.027 : 0) + 29.279,
  mifflin: (b: Body, w: number) =>
    10 * w + 6.25 * b.height - 5 * b.age + (b.sex === 'h' ? 5 : -161),
  harris1919: (b: Body, w: number) =>
    b.sex === 'h'
      ? 66.473 + 13.7516 * w + 5.0033 * b.height - 6.755 * b.age
      : 655.0955 + 9.5634 * w + 1.8496 * b.height - 4.6756 * b.age,
  harris1984: (b: Body, w: number) =>
    b.sex === 'h'
      ? 88.362 + 13.397 * w + 4.799 * b.height - 5.677 * b.age
      : 447.593 + 9.247 * w + 3.098 * b.height - 4.33 * b.age,
};

/** Estas dependen de la masa magra, así que heredan el error de la cinta. */
export const cunningham = (lean: number) => 500 + 22 * lean;
export const tinsley = (lean: number) => 284 + 25.9 * lean;

export const FORMULA_NAMES: Record<BmrFormula, string> = {
  tenHaaf: 'ten Haaf (deportistas)',
  mifflin: 'Mifflin-St Jeor',
  harris1919: 'Harris-Benedict',
};

export const expenditure = (profile: Profile, weight: number) => {
  const formula = BMR[profile.bmrFormula ?? 'mifflin'];
  const bmr = formula(profile, weight);
  const { measured } = profile;
  // Con gasto medido, la fórmula solo aporta lo que cambia al variar el peso
  const tdee = measured
    ? measured.kcal + (bmr - formula(profile, measured.weight)) * profile.activity
    : bmr * profile.activity;
  return { bmr, tdee };
};

/** Suma el entrenamiento a la actividad del resto del día. 1 MET = 1 kcal/kg/h. */
export const activityFactor = (
  bmr: number,
  weight: number,
  base: number,
  days: number,
  minutes: number,
  met: number
) => base + ((met - 1) * weight * (minutes / 60) * days) / 7 / bmr;

export const MIN_DAYS_TO_MEASURE = 28;
const WATER_NOISE = 1; // kg que el agua puede mover el peso entre dos mediciones

/** Balance energético: lo comido menos lo que explica el cambio de peso. */
export function realExpenditure(a: Measurement, b: Measurement, intake: number) {
  const days = daysOf(a.date, b.date);
  const change = b.weight - a.weight;
  return {
    days,
    change,
    kcal: intake - (change * KCAL_PER_KG) / days,
    margin: (WATER_NOISE * KCAL_PER_KG) / days,
  };
}

export type DayTarget = Macros & { kcal: number };

export function targets(profile: Profile, weight: number, phase: Phase, adjustment = 0) {
  const { bmr, tdee } = expenditure(profile, weight);
  const phaseKcal = {
    deficit: tdee * (1 - profile.deficit),
    maintenance: tdee,
    surplus: tdee + profile.surplus,
  }[phase];
  const average = phaseKcal + adjustment;
  const training = average + (DAY_GAP * (7 - profile.trainingDays)) / 7;
  const day = (total: number): DayTarget => {
    const p = profile.proteinPerKg * weight;
    const f = Math.max(0.73 * weight, (total * 0.22) / 9);
    return { kcal: total, p, f, c: Math.max(0, (total - 4 * p - 9 * f) / 4) };
  };
  return {
    bmr,
    tdee,
    average,
    weeklyChange: ((average - tdee) * 7) / KCAL_PER_KG,
    training: day(training),
    rest: day(training - DAY_GAP),
  };
}

// ----------------------------------------------------------------------
// Mínimos de calorías

/** Mínimo orientativo de media al día, sin supervisión médica. No es un límite exacto para cada persona. */
export const MIN_DAILY_KCAL: Record<Profile['sex'], number> = { h: 1500, m: 1200 };

/**
 * Qué hay que avisar de unas calorías. Manda la media: es lo que come de verdad a lo largo de la semana,
 * y el día de descanso siempre queda por debajo. Ese día solo se avisa.
 */
export function kcalCheck(profile: Profile, target: ReturnType<typeof targets>) {
  const min = MIN_DAILY_KCAL[profile.sex];
  const average = Math.round(target.average);
  // Entrenando a diario no hay día de descanso
  const day = profile.trainingDays < 7 ? target.rest : target.training;
  const lowDay = Math.round(day.kcal);
  /** Lo que ya suman la proteína y la grasa de ese día, sin hidratos */
  const lowDayBase = Math.round(4 * day.p + 9 * day.f);
  return {
    min,
    average,
    lowDay,
    lowDayBase,
    bmr: Math.round(target.bmr),
    belowMin: average < min,
    belowBmr: average < Math.round(target.bmr),
    lowDayBelowMin: lowDay < min,
    impossibleDay: lowDayBase > lowDay,
  };
}

type Basis = { weight: number; adjustment: number };

/** Una propuesta automática no baja del mínimo. A quien ya está por debajo no se le recorta más, pero tampoco se le sube solo. */
export function limitProposal(profile: Profile, phase: Phase, current: Basis, next: Basis): Basis {
  const min = MIN_DAILY_KCAL[profile.sex];
  const [now, then] = [current, next].map((b) => targets(profile, b.weight, phase, b.adjustment).average);
  if (then >= min || then >= now) return next;
  return now < min ? current : { ...next, adjustment: next.adjustment + Math.ceil(min - then) };
}

// ----------------------------------------------------------------------

const REFERENCE = {
  training: [
    ['Desayuno', 'Comida 1 o 2', 59, 76, 28],
    ['Comida', 'Comida 3 o 4', 61, 77, 24],
    ['Extra 1', 'Comida extra', 21, 30, 1],
    ['Extra 2', 'Comida extra', 21, 30, 1],
    ['Cena', 'Comida 3 o 4', 61, 77, 24],
  ],
  rest: [
    ['Desayuno', 'Comida 1', 59, 76, 28],
    ['Comida', 'Comida 3', 61, 77, 24],
    ['Extra 1', 'Extra sin fruta', 20, 5, 1],
    ['Extra 2', 'Extra sin fruta', 20, 5, 1],
    ['Cena', 'Comida 5', 55, 48, 23],
  ],
} as const;

const EXTRAS = [2, 3];
/** Reparte los macros del día: los extras son fijos y la diferencia va a partes iguales a las 3 comidas, como en los bloques. */
export function mealTargets(target: DayTarget, type: 'training' | 'rest') {
  const rows = REFERENCE[type];
  const share = (i: number, col: 2 | 3 | 4, dayTotal: number) => {
    const reference = rows.reduce((sum, r) => sum + r[col], 0);
    return EXTRAS.includes(i)
      ? rows[i][col]
      : Math.max(0, rows[i][col] + (dayTotal - reference) / (rows.length - EXTRAS.length));
  };

  return rows.map((row, i) => {
    const m = { p: share(i, 2, target.p), c: share(i, 3, target.c), f: share(i, 4, target.f) };
    return { name: row[0], block: row[1], ...m, kcal: kcal(m) };
  });
}

// ----------------------------------------------------------------------

export type Decision = {
  days: number;
  weeklyRate: number;
  waistChange: number;
  adjustment: number;
  title: string;
  message: string;
  severity: 'success' | 'warning' | 'info';
};

export const decisionId = (phase: Phase, a: Measurement, b: Measurement) =>
  `${phase}:${a.date}:${b.date}`;

/** Lo que oscila un pesaje de un día para otro por agua, sal o digestión, en kg. Orientativo. */
const DAILY_SWING = 0.7;
/** Agua que va y viene por semanas: no se quita aunque se pese a diario. Orientativo. */
const WEEKLY_SWING = 0.55;
/** Con esto, pocas veces se toma por cambio lo que es oscilación (`nutrition.test.ts`) */
const CONFIDENCE = 1.64;
/** Sin los pesajes sueltos se cuenta con la media de 3 días que pide el formulario */
const weighInsOf = (m: Measurement) => m.weighIns?.length ?? 3;
/** Ritmo que se busca en cada fase, en % del peso a la semana */
const PACE: Record<Phase, number> = { deficit: -0.45, maintenance: 0, surplus: 0.2 };
/** Más atrás ya no dice cómo va ahora */
const MAX_TREND_DAYS = 45;

/**
 * Lee la última medición de una fase. Primero la compara con la anterior; si no se distingue de una oscilación
 * normal del peso, con las de antes, hasta el último cambio de calorías (`since`).
 */
export function decide(list: Measurement[], phase: Phase, since = ''): Decision {
  const last = list[list.length - 1];
  const previous = list[list.length - 2];
  const recent = compare(previous, last, phase, list.length === 2);
  if (recent.unclear === undefined) return recent;
  const far = list.find((m) => m.date >= since && daysOf(m.date, last.date) <= MAX_TREND_DAYS)!;
  if (far && far.date < previous.date) {
    const trend = compare(far, last, phase, false);
    if (trend.unclear === undefined) return trend;
  }
  return { ...recent, adjustment: 0, severity: 'info', ...recent.unclear };
}

/** `unclear`: propone un cambio, pero la diferencia de peso cabe en lo que oscila de un día a otro */
function compare(a: Measurement, b: Measurement, phase: Phase, isFirst: boolean): Decision & { unclear?: Pick<Decision, 'title' | 'message'> } {
  const days = daysOf(a.date, b.date);
  const weeklyRate = ((b.weight - a.weight) / Math.max(days, 1)) * 7;
  const waistChange = b.waist - a.waist;
  const pct = (weeklyRate / a.weight) * 100;
  const decision = read(days, pct, waistChange, phase, b.strength, isFirst);
  const base = { days, weeklyRate, waistChange };
  if (!decision.adjustment) return { ...base, ...decision };
  if (b.adherence === 'poor') {
    return { ...base, adjustment: 0, title: 'No cambies las calorías todavía', message: 'No ha seguido bien la dieta, así que esta medición no dice si las calorías son las suyas. Mira primero qué le cuesta cumplir.', severity: 'warning' };
  }
  // La fuerza y la cintura no dependen de lo que oscile el peso
  if (b.strength === 'worse' || (phase === 'surplus' && waistChange >= 1.5)) return { ...base, ...decision };
  // ¿Podría ir como toca y que el peso de esos días engañe?
  const expected = ((a.weight * PACE[phase]) / 100) * (days / 7);
  const gap = Math.abs(b.weight - a.weight - expected);
  const noise = DAILY_SWING * Math.sqrt(1 / weighInsOf(a) + 1 / weighInsOf(b) + WEEKLY_SWING ** 2);
  if (gap >= CONFIDENCE * noise) return { ...base, ...decision };
  return {
    ...base,
    ...decision,
    unclear: {
      title: 'Aún no está claro',
      message: `El peso se sale un poco de lo previsto, pero puede ser agua o comida. Espera a la próxima medición${weighInsOf(b) < 7 ? ' y apunta la media de 7 días: se ve mucho antes' : ''}.`,
    },
  };
}

function read(days: number, pct: number, waistChange: number, phase: Phase, strength: Measurement['strength'], isFirst: boolean) {
  const result = (adjustment: number, title: string, message: string, severity: Decision['severity']) => ({ adjustment, title, message, severity });

  if (days < 10) {
    return result(0, 'Espera', 'Han pasado menos de 10 días: es poco tiempo para decidir.', 'info');
  }
  if (strength === 'worse') {
    // Si a la vez gana más de lo que toca en su fase, no le falta comida. Bajando rápido de peso, la cintura no cuenta.
    const gaining = {
      deficit: pct > 0 || (waistChange > 0 && pct >= -0.75),
      maintenance: pct > 0.25,
      surplus: pct > 0.35 || waistChange >= 1.5,
    }[phase];
    if (gaining) {
      return result(0, 'No subas calorías', `Ha perdido fuerza, pero ${phase === 'deficit' ? 'el peso o la cintura suben' : 'sube más de lo previsto'}: no parece que le falte comida. Revisa el sueño, si le toca una descarga y si está siguiendo el plan.`, 'warning');
    }
    return result(200, 'Sube 200 kcal', 'Ha perdido fuerza. Necesita comer algo más; revisa también sueño y descarga.', 'warning');
  }

  if (phase === 'maintenance') {
    if (Math.abs(pct) <= 0.25) return result(0, 'Mantén', 'Peso estable: este es su mantenimiento real.', 'success');
    return pct < 0
      ? result(150, 'Sube 150 kcal', 'Sigue bajando de peso: aún no está en mantenimiento.', 'warning')
      : result(-150, 'Baja 150 kcal', 'Sube de peso: está algo por encima del mantenimiento.', 'warning');
  }

  if (phase === 'surplus') {
    if (pct > 0.35 || waistChange >= 1.5) {
      return result(-150, 'Baja 150 kcal', 'Sube demasiado rápido: parte importante sería grasa.', 'warning');
    }
    if (pct < 0.05) return result(150, 'Sube 150 kcal', 'Apenas sube de peso: falta comida para crecer.', 'warning');
    return result(0, 'Mantén', 'Sube despacio, que es lo que se busca para ganar músculo.', 'success');
  }

  if (pct < -0.75) {
    return isFirst
      ? result(0, 'Mantén', 'Baja rápido, pero al principio suele ser agua. Si se repite, sube calorías.', 'info')
      : result(200, 'Sube 200 kcal', 'Baja demasiado rápido para proteger el músculo.', 'warning');
  }
  if (pct <= -0.13) return result(0, 'Mantén', 'Buen ritmo y fuerza conservada. No cambies nada.', 'success');
  if (waistChange <= -1) {
    return result(0, 'Mantén', 'El peso apenas cambia, pero baja la cintura: está recomponiendo.', 'success');
  }
  return result(-200, 'Baja 200 kcal', 'Ni el peso ni la cintura bajan lo suficiente. Antes comprueba que pesa el aceite y los frutos secos.', 'warning');
}

const daysOf = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);

// ----------------------------------------------------------------------

export type PhaseBlock = {
  phase: Phase;
  startWeek: number;
  endWeek: number;
  startWeight: number;
  endWeight: number;
  endLean: number;
  endBodyFat: number;
};

const TOP_MARGIN = 3; // puntos de grasa que se permite subir en cada etapa de volumen
const MAX_WEEKS = 52 * 25;

/**
 * Simula ciclos de déficit → mantenimiento → superávit hasta alcanzar la masa magra.
 * Solo se gana músculo en superávit, y la mitad de rápido en mantenimiento.
 */
export function simulate(profile: Profile, weight: number, lean: number, goalLean: number, leanPerYear: number) {
  const blocks: PhaseBlock[] = [];
  let week = 0;
  let fat = weight - lean;
  let muscle = lean;
  const w = () => fat + muscle;
  const bf = () => (fat / w()) * 100;
  const gain = leanPerYear / 52;

  const run = (phase: Phase, done: (elapsed: number) => boolean) => {
    const startWeek = week;
    const startWeight = w();
    while (!done(week - startWeek) && week < MAX_WEEKS) {
      const { tdee } = expenditure(profile, w());
      if (phase === 'deficit') fat -= (tdee * profile.deficit * 7) / KCAL_PER_KG;
      if (phase === 'maintenance') muscle += gain / 2;
      if (phase === 'surplus') {
        muscle += gain;
        fat += Math.max(0, profile.surplus * 7 - gain * 1800) / KCAL_PER_KG;
      }
      week += 1;
    }
    if (week > startWeek) {
      blocks.push({ phase, startWeek, endWeek: week, startWeight, endWeight: w(), endLean: muscle, endBodyFat: bf() });
    }
  };

  const target = profile.targetBodyFat;
  while (week < MAX_WEEKS) {
    run('deficit', () => bf() <= target);
    if (muscle >= goalLean) break;
    run('maintenance', (elapsed) => elapsed >= 2);
    run('surplus', () => bf() >= target + TOP_MARGIN || muscle >= goalLean);
  }
  return { blocks, weeks: week, reached: muscle >= goalLean, finalWeight: w(), finalLean: muscle };
}
