import type { Diet } from './plan';
import type { Goals, AppState, HabitDay, BodyGoal } from 'src/types/progress';

import { bodyFat } from './nutrition';
import { toISO, daysBetween } from './format';

const today = () => toISO(new Date());

// ----------------------------------------------------------------------
// Metas. Se guarda cada cambio con su fecha: cada día y cada medición se juzgan con la meta que
// tenían entonces, así que subir una meta no quita lo que ya se había conseguido.

const DEFAULT_GOALS = { steps: 8000, water: 2, sleep: 7 };

export const bodyValues = ({ profile, measurements }: AppState, index = measurements.length - 1): Record<BodyGoal, number | null> => {
  const { weight, waist, neck } = measurements[index];
  const fat = bodyFat(profile, waist, neck);
  return { weight, fat, lean: fat === null ? null : weight * (1 - fat / 100) };
};

export const goalHistory = (state: AppState): Goals[] =>
  state.goals ?? [
    {
      ...DEFAULT_GOALS,
      from: state.measurements[0].date,
      weight: null,
      fat: state.profile.targetBodyFat,
      lean: state.profile.goalLeanMin,
      start: bodyValues(state, 0),
    },
  ];

export const currentGoals = (state: AppState) => goalHistory(state).at(-1)!;

const goalsAt = (history: Goals[], date: string) => history.findLast((g) => g.from <= date) ?? history[0];

/** Camino recorrido desde el punto de partida hasta la meta, de 0 a 100. */
export function goalPercent(goals: Goals, key: BodyGoal, value: number | null) {
  const start = goals.start[key];
  const target = goals[key];
  // Si ya partía de la meta o por debajo en grasa (o por encima en magra), no hay nada que premiar
  if (start === null || target === null || value === null || start === target) return null;
  if ((key === 'fat' && start < target) || (key === 'lean' && start > target)) return null;
  return Math.min(100, Math.max(0, ((value - start) / (target - start)) * 100));
}

/** Avance en cada medición, según la meta que estaba puesta. */
export function goalPoints(state: AppState, key: BodyGoal) {
  const history = goalHistory(state);
  return history
    .flatMap((goals, i) =>
      state.measurements.flatMap((m, index) => {
        const next = history[i + 1];
        if ((i > 0 && m.date < goals.from) || (next && m.date > next.from)) return [];
        const value = goalPercent(goals, key, bodyValues(state, index)[key]);
        return value === null ? [] : [{ date: m.date, value }];
      })
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Historial de metas con el cambio añadido. */
export function changeGoals(state: AppState, patch: Partial<Omit<Goals, 'from' | 'start'>>): Goals[] {
  const history = goalHistory(state);
  const prev = history[history.length - 1];
  const next = { ...prev, ...patch, from: today() };
  const now = bodyValues(state);
  const start = (key: BodyGoal) => (next[key] === prev[key] ? prev.start[key] : now[key]);
  next.start = { weight: start('weight'), fat: start('fat'), lean: start('lean') };

  // Corregir la meta el mismo día la sustituye, salvo que ya se haya cumplido
  const reached = (['weight', 'fat', 'lean'] as const).some((key) => goalPercent(prev, key, now[key]) === 100);
  return [...(prev.from === next.from && !reached ? history.slice(0, -1) : history), next];
}

// ----------------------------------------------------------------------
// Registro diario

/** Ha marcado todas las comidas que tenía ese día */
function allMealsDone(state: AppState, diet: Diet, date: string) {
  const elapsed = daysBetween(state.planStart, date);
  if (elapsed < 0) return false;
  const count = diet.weeks[Math.floor(elapsed / 7) % diet.weeks.length][elapsed % 7].meals.length;
  const done = new Set((state.doneMeals[date] ?? []).filter((i) => i < count));
  return count > 0 && done.size === count;
}

export type HabitRecord = Omit<HabitDay, 'menu' | 'trained'> & {
  date: string;
  trained: boolean;
  menu: boolean;
  goals: Goals;
};

export function habitRecord(state: AppState, diet: Diet, date: string): HabitRecord {
  const day = state.habits?.[date];
  return {
    ...day,
    date,
    trained: !!day?.trained,
    menu: day?.menu ?? allMealsDone(state, diet, date),
    goals: goalsAt(goalHistory(state), date),
  };
}

/** Días con algo registrado, del más antiguo al más reciente. */
export const habitRecords = (state: AppState, diet: Diet): HabitRecord[] =>
  [...new Set([...Object.keys(state.habits ?? {}), ...Object.keys(state.doneMeals)])]
    .filter((date) => date <= today())
    .sort()
    .map((date) => habitRecord(state, diet, date))
    .filter((r) => state.habits?.[r.date] || r.menu);

export type Metric = 'steps' | 'water' | 'sleep';

export const METRICS = {
  steps: { label: 'Pasos', unit: 'pasos', decimals: 0, icon: 'solar:walking-bold', color: 'primary' },
  water: { label: 'Agua', unit: 'l', decimals: 2, icon: 'solar:waterdrops-bold', color: 'info' },
  sleep: { label: 'Sueño', unit: 'h', decimals: 1, icon: 'solar:moon-sleep-bold', color: 'secondary' },
} as const;

export const reachesGoal = (r: HabitRecord, metric: Metric) => (r[metric] ?? 0) >= r.goals[metric];

/** Guarda un día. El menú solo se anota si no coincide con las comidas marcadas. */
export function saveHabit(state: AppState, diet: Diet, date: string, day: HabitDay): AppState {
  const { menu, ...rest } = day;
  const differs = !!menu !== allMealsDone(state, diet, date);
  return { ...state, habits: { ...state.habits, [date]: { ...rest, ...(differs && { menu: !!menu }) } } };
}

export function removeHabit(state: AppState, date: string): AppState {
  const habits = { ...state.habits };
  const doneMeals = { ...state.doneMeals };
  delete habits[date];
  delete doneMeals[date];
  return { ...state, habits, doneMeals };
}
