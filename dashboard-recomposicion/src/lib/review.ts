import type { AppState, Measurement } from 'src/types/progress';
import type { Client, CoachState, TrackedClient } from 'src/types/coach';

import { currentGoals } from './habits';
import { num, signed, daysBetween } from './format';
import { PHASE_NAMES, expectedWeightAt } from './projection';
import { isActive, composition, lastMeasurement } from './coach';
import { decide, targets, kcalCheck, decisionId, limitProposal, type Decision } from './nutrition';

// ----------------------------------------------------------------------
// Cantidades aprobadas

/** Peso con el que se calculan las cantidades: solo cambia cuando el profesional lo aprueba. */
export const menuWeight = (state: AppState) => state.menu?.weight ?? state.measurements[state.measurements.length - 1].weight;

/** Da por aprobado el peso de la última medición. Para cambios que el profesional hace a propósito. */
export const approveLatest = (state: AppState): AppState => {
  const { date, weight } = state.measurements[state.measurements.length - 1];
  return { ...state, menu: { date, weight, measured: weight } };
};

export const isAuto = (client: Client, coach: Pick<CoachState, 'autoMenu'>) => client.state?.autoMenu ?? coach.autoMenu;

export const targetsWith = (state: AppState, basis: Basis) => targets(state.profile, basis.weight, state.phase, basis.adjustment);

/** Título del aviso de calorías bajas */
export const LOW_KCAL = 'Come muy pocas calorías';

/** Los avisos de unas calorías, ya escritos. `verb`: «Come» o «Quedaría en». Sin nada que avisar, null. */
export function kcalWarning({ min, average, bmr, lowDay, lowDayBase, ...is }: ReturnType<typeof kcalCheck>, sex: AppState['profile']['sex'], verb = 'Quedaría en') {
  const low = is.belowMin || is.belowBmr;
  const text = [
    low && `${verb} ${num(average)} kcal de media al día.`,
    is.belowMin && `El mínimo orientativo es de ${num(min)} para ${sex === 'h' ? 'un hombre' : 'una mujer'}.`,
    is.belowBmr && `Su metabolismo basal estimado es de ${num(bmr)}.`,
    is.lowDayBelowMin && !is.belowMin && `El día más bajo se queda en ${num(lowDay)} kcal, por debajo del mínimo orientativo de ${num(min)}. Lo que más cuenta es la media (${num(average)}), pero tenlo presente.`,
    is.impossibleDay && `En el día más bajo (${num(lowDay)} kcal), la proteína y la grasa ya suman ${num(lowDayBase)}: no cuadra ni quitando todos los hidratos.`,
    low && 'Son cifras orientativas: valóralo según su caso.',
  ].filter(Boolean).join(' ');
  if (!text) return null;
  return {
    /** Hay que confirmarlo para guardar */
    confirm: is.belowMin,
    severity: is.belowMin ? ('error' as const) : low || is.impossibleDay ? ('warning' as const) : ('info' as const),
    title: is.belowMin ? 'Por debajo del mínimo orientativo' : is.belowBmr ? 'Por debajo de su metabolismo basal' : is.impossibleDay ? 'Los macros del día más bajo no cuadran' : 'Un día con pocas calorías',
    text,
  };
}

// ----------------------------------------------------------------------
// Revisión de la última medición

export type Basis = { weight: number; adjustment: number };
export type Finding = { kind: 'fix' | 'away' | 'goal' | 'over'; title: string; text: string };
export type Review = {
  client: TrackedClient;
  key: string;
  measurement: Measurement;
  auto: boolean;
  decision: Decision | null;
  decisionKey: string | null;
  findings: Finding[];
  current: Basis;
  /** Ajuste que tenía antes de la última aprobación */
  before: number;
  next: Basis;
  /** Mínimo de calorías, si la propuesta se ha quedado en él para no pasarlo */
  limit: number | null;
  /** Las cantidades propuestas son distintas de las que tiene */
  changes: boolean;
  /** Falta que el profesional decida */
  pending: boolean;
};

const MIN_KCAL = 25; // por debajo, los gramos casi no se mueven

export const reviewKey = ({ phase }: AppState, m: Measurement) =>
  [phase, m.date, m.weight, m.waist, m.neck, m.strength].join(':');

function goalFindings(state: AppState): Finding[] {
  const { phase, profile, measurements } = state;
  const { targetBodyFat, goalLeanMin, goalLeanMax } = profile;
  const last = measurements.length - 1;
  const now = composition(state, last);
  const before = last > 0 ? composition(state, last - 1) : null;
  const list: Finding[] = [];

  if (now.fat !== null) {
    if (phase === 'deficit' && now.fat <= targetBodyFat) {
      const over = now.fat < targetBodyFat - 2;
      list.push({
        kind: over ? 'over' : 'goal',
        title: over ? 'Ha superado su objetivo de grasa' : 'Ha llegado a su objetivo de grasa',
        text: `Está en torno al ${num(now.fat, 1)} % y la meta era el ${num(targetBodyFat)} %. Toca valorar el paso a mantenimiento.`,
      });
    }
    if (phase === 'surplus' && now.fat >= targetBodyFat + 3) {
      list.push({ kind: 'over', title: 'Ha pasado el tope de grasa', text: `Está en torno al ${num(now.fat, 1)} %, tres puntos o más por encima del ${num(targetBodyFat)} %. Toca valorar una definición corta.` });
    }
  }
  // Solo la vez que cruza la meta: después ya se sabe
  if (now.lean !== null && before?.lean) {
    const crossed = [goalLeanMax, goalLeanMin].find((goal) => now.lean! >= goal && before.lean! < goal);
    if (crossed) list.push({ kind: crossed === goalLeanMax && goalLeanMax > goalLeanMin ? 'over' : 'goal', title: 'Ha alcanzado su meta de masa magra', text: `Ronda los ${num(now.lean, 1)} kg y la meta era ${num(crossed)} kg.` });
  }
  const { weight: goal, start } = currentGoals(state);
  if (goal !== null && start.weight !== null && before) {
    const side = Math.sign(goal - start.weight);
    const [weight, previous] = [measurements[last].weight, measurements[last - 1].weight];
    if (side && (weight - goal) * side >= 0 && (previous - goal) * side < 0) {
      const over = Math.abs(weight - goal) >= 1;
      list.push({ kind: over ? 'over' : 'goal', title: over ? 'Ha superado su peso objetivo' : 'Ha llegado a su peso objetivo', text: `Pesa ${num(weight, 1)} kg y la meta eran ${num(goal, 1)} kg.` });
    }
  }
  return list;
}

/** Compara el peso con el previsto desde que empezó la fase. Detecta lo que se desvía poco a poco. */
function driftFinding(state: AppState, inPhase: Measurement[]): Finding | null {
  if (inPhase.length < 2) return null;
  const [start, last] = [inPhase[0], inPhase[inPhase.length - 1]];
  const days = daysBetween(start.date, last.date);
  if (days < 10) return null;
  const expected = expectedWeightAt(state.profile, state.phase, start, last.date);
  const gap = last.weight - expected;
  if (Math.abs(gap) < Math.max(1.5, start.weight * 0.015)) return null;
  if (state.phase === 'deficit') {
    if (gap < 0 && inPhase.length === 2) return null; // al principio suele ser agua
    if (gap > 0 && last.waist - start.waist <= -days / 30) return null; // pierde cintura: está recomponiendo
  }
  return {
    kind: 'away',
    title: `Pesa ${gap > 0 ? 'más' : 'menos'} de lo previsto en esta fase`,
    text: `${num(last.weight, 1)} kg frente a ${num(expected, 1)} kg previstos (${signed(gap)} kg) en ${num(days)} días de ${PHASE_NAMES[state.phase].toLowerCase()}.`,
  };
}

/** Para quien no lleva la comida: la misma lectura, sin decir cuántas calorías cambiar */
const withoutFood = (decision: Decision, worse: boolean): Decision => ({
  ...decision,
  adjustment: 0,
  title: { warning: 'Se aleja de lo previsto', success: 'Va según lo previsto', info: 'Es pronto para valorarlo' }[decision.severity],
  message: worse
    ? 'Ha perdido fuerza. Revisa el sueño y si le toca una descarga.'
    : { warning: 'No va al ritmo de su fase. Coméntalo con quien lleve su alimentación.', success: 'Va al ritmo de su fase.', info: 'Espera a la próxima medición.' }[decision.severity],
});

/** La propuesta de bajar calorías, cuando el mínimo no deja bajar tanto o nada */
function limitedDecision(decision: Decision, adjustment: number, alreadyLow: boolean, min: number, phase: AppState['phase']): Decision {
  return {
    ...decision,
    adjustment,
    title: adjustment ? `Baja solo ${num(-adjustment)} kcal` : 'No bajes más calorías',
    message: `${decision.message} ${alreadyLow ? `Ya come menos de ${num(min)} kcal al día` : `No conviene bajar de ${num(min)} kcal al día`}, el mínimo orientativo: en vez de recortar más, valora que se mueva más${phase === 'deficit' ? ' o una pausa de dieta' : ''}.`,
  };
}

/** `food`: si quien lo mira lleva también la comida. Sin ella no se proponen cantidades. */
export function reviewOf(client: TrackedClient, coach: Pick<CoachState, 'autoMenu'>, food: boolean): Review {
  const { state } = client;
  const measurement = lastMeasurement(client);
  const inPhase = state.measurements.filter((m) => m.date >= state.phaseStart);
  const [a, b] = inPhase.slice(-2);
  const decisionKey = b ? decisionId(state.phase, a, b) : null;
  // Lo de antes del último cambio de calorías ya no dice cómo le van las de ahora
  const changed = state.menu?.before !== undefined && state.menu.before !== state.adjustment;
  const reading = b ? decide(inPhase, state.phase, changed ? state.menu!.date : undefined) : null;
  let decision = reading && !food ? withoutFood(reading, reading.severity === 'warning' && b.strength === 'worse') : reading;
  const key = reviewKey(state, measurement);
  const applied = !!decisionKey && state.appliedDecisions.includes(decisionKey);
  // Si se corrige una medición ya revisada se vuelve a avisar, pero el ajuste no se suma dos veces
  const settled = applied && (!state.reviewed || state.reviewed === key);

  const { menu, adjustment } = state;
  const current = { weight: menuWeight(state), adjustment };
  // Las cantidades salieron de una medición que después se corrigió o se borró: se parte del ajuste que tenía antes
  const origin = menu?.measured === undefined ? null : (state.measurements.find((m) => m.date === menu.date) ?? 'gone');
  const stale = origin !== null && (origin === 'gone' || origin.weight !== menu!.measured);
  const before = stale || menu?.date === measurement.date ? (menu?.before ?? adjustment) : adjustment;
  const redo = stale && menu?.before !== undefined && menu.date === measurement.date;
  const base = stale ? before : adjustment;
  const counts = !applied || redo;
  const wanted = { weight: measurement.weight, adjustment: base + (counts ? (decision?.adjustment ?? 0) : 0) };
  const next = limitProposal(state.profile, state.phase, current, wanted);
  const check = kcalCheck(state.profile, targetsWith(state, current));
  const limit = food && next !== wanted ? check.min : null;
  if (decision && limit && counts && decision.adjustment < 0) {
    decision = limitedDecision(decision, next === current ? 0 : Math.min(0, next.adjustment - base), check.belowMin, limit, state.phase);
  }
  const changes = food && Math.abs(targetsWith(state, next).average - targetsWith(state, current).average) >= MIN_KCAL;

  const drift = driftFinding(state, inPhase);
  const findings: Finding[] = [
    ...(stale && changes
      ? [{
          kind: 'fix' as const,
          title: `Sus cantidades salen de una medición ${origin === 'gone' ? 'borrada' : 'corregida'}`,
          text: `Son para ${num(current.weight, 1)} kg y ahora su última medición es de ${num(measurement.weight, 1)} kg.`,
        }]
      : []),
    ...(decision?.severity === 'warning' && !settled ? [{ kind: 'away' as const, title: 'Se aleja de lo previsto', text: decision.message }] : []),
    ...(drift ? [drift] : []),
    ...goalFindings(state),
    ...(food && (check.belowMin || check.belowBmr) ? [{ kind: 'away' as const, title: LOW_KCAL, text: kcalWarning(check, state.profile.sex, 'Come')!.text }] : []),
  ];

  const auto = food && isAuto(client, coach);
  return {
    client, key, measurement, auto, decision, decisionKey, findings, current, before, next, limit, changes,
    // En manual también se avisa de cualquier desvío; lo que no hay es propuesta
    pending: state.reviewed !== key && (findings.length > 0 || (auto && changes)),
  };
}

/** Clientes activos que esperan una decisión: primero los que se desvían, luego los más recientes. */
export const pendingReviews = (coach: CoachState, food: boolean) =>
  coach.clients
    .filter(isActive)
    .map((client) => reviewOf(client, coach, food))
    .filter((r) => r.pending)
    .sort((a, b) => Number(b.findings.length > 0) - Number(a.findings.length > 0) || b.measurement.date.localeCompare(a.measurement.date));

export const reviewTitle = (r: Review) => r.findings[0]?.title ?? 'Nuevas cantidades por aprobar';
export const reviewText = (r: Review) =>
  r.findings[0]?.text ??
  `Las cantidades son para ${num(r.current.weight, 1)} kg y ahora pesa ${num(r.next.weight, 1)} kg.`;

export const approve = (state: AppState, review: Review, basis: Basis): AppState => ({
  ...state,
  menu: { date: review.measurement.date, weight: basis.weight, measured: review.measurement.weight, before: review.before },
  adjustment: basis.adjustment,
  appliedDecisions: review.decisionKey ? [...new Set([...state.appliedDecisions, review.decisionKey])] : state.appliedDecisions,
  reviewed: review.key,
});

export const keepAsIs = (state: AppState, review: Review): AppState => ({
  ...state,
  menu: { date: review.measurement.date, weight: review.current.weight, measured: review.measurement.weight, before: review.before },
  reviewed: review.key,
});
