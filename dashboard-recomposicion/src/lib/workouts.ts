import type { NextLoad } from './progression';
import type { AppState } from 'src/types/progress';
import type { Routine, Workout, Exercise, WeightOverride } from 'src/types/routine';

import { toISO } from './format';
import { activeRoutine } from './routine';
import { nextLoad, oneRepMax, MAX_REPS_1RM, DEFAULT_PROGRESSION } from './progression';

export const progressionOf = (state: AppState, exercise?: Pick<Exercise, 'progression'>) =>
  exercise?.progression ?? state.progression ?? DEFAULT_PROGRESSION;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Dice si algo guardado es de este ejercicio. Al importar o cambiar de rutina los ids son otros: vale el
 * nombre, salvo que ese id sea de otro ejercicio de la rutina (press banca pesado y ligero, por ejemplo).
 */
function matcher(routine: Routine, exercise: Pick<Exercise, 'id' | 'name'>) {
  const ids = new Set(routine.sessions.flatMap((s) => s.exercises.map((e) => e.id)));
  return (saved: { exerciseId: string; name: string }) =>
    sameName(saved.name, exercise.name) && (saved.exerciseId === exercise.id || !ids.has(saved.exerciseId));
}

export type NextWeight = NextLoad & { manual?: boolean };

/** Lo que toca en un ejercicio de la rutina en uso. Nulo si aún no hay ningún registro. */
export function nextWeight(state: AppState, exercise: Exercise): NextWeight | null {
  const matches = matcher(activeRoutine(state), exercise);
  const override = state.weightOverrides?.findLast(matches);
  if (override) return { weight: override.weight, change: 'same', reason: 'Puesto a mano', manual: true };

  const last = state.workouts?.filter((w) => !w.deload).flatMap((w) => w.exercises).findLast(matches);
  if (!last) return null;
  const next = nextLoad(exercise, last, progressionOf(state, exercise));
  // En otra rutina podía tener otras repeticiones: solo se aprovecha el peso
  const weight = Math.max(0, ...last.sets.filter((s) => s.type !== 'warmup').map((s) => s.weight ?? 0)) || null;
  if (last.exerciseId === exercise.id || !weight) return next;
  return { weight, change: 'same', reason: 'Su último peso en otra rutina' };
}

/** `null` vuelve al peso calculado. */
export function setWeight(state: AppState, exercise: Exercise, weight: number | null): AppState {
  const matches = matcher(activeRoutine(state), exercise);
  const rest = (state.weightOverrides ?? []).filter((o) => !matches(o));
  const added: WeightOverride[] = weight === null ? [] : [{ exerciseId: exercise.id, name: exercise.name, weight, date: toISO(new Date()) }];
  return { ...state, weightOverrides: [...rest, ...added] };
}

/** Añade el entreno o cambia el que ya había. El día queda como entrenado en sus hábitos. */
export function saveWorkout(state: AppState, workout: Workout): AppState {
  const list = state.workouts ?? [];
  const isNew = !list.some((w) => w.id === workout.id);
  const matchers = workout.exercises.map((e) => matcher(activeRoutine(state), { id: e.exerciseId, name: e.name }));
  // Un peso puesto a mano sirve hasta que lo usa
  const used = (o: WeightOverride) =>
    isNew && !workout.deload && workout.date >= o.date && matchers.some((matches) => matches(o));
  return {
    ...state,
    workouts: [...list.filter((w) => w.id !== workout.id), workout].sort((a, b) => a.date.localeCompare(b.date)),
    weightOverrides: state.weightOverrides?.filter((o) => !used(o)),
    habits: { ...state.habits, [workout.date]: { ...state.habits?.[workout.date], trained: true } },
  };
}

export const removeWorkout = (state: AppState, id: string): AppState => ({ ...state, workouts: state.workouts?.filter((w) => w.id !== id) });

// ----------------------------------------------------------------------
// Fuerza por ejercicio

export type StrengthPoint = { date: string; weight: number; max: number | null };

/** Mejor peso y mejor 1RM estimado de cada día, por ejercicio. Sin calentamientos ni semanas de descarga. */
export function strengthHistory(workouts: Workout[] = []) {
  const history = new Map<string, { name: string; points: StrengthPoint[] }>();
  workouts.filter((w) => !w.deload).forEach((w) =>
    w.exercises.forEach(({ name, sets }) => {
      const work = sets.filter((s) => s.type !== 'warmup' && s.weight && s.reps > 0);
      if (!work.length) return;
      const key = name.trim().toLowerCase();
      const entry = history.get(key) ?? { name, points: [] };
      const valid = work.filter((s) => s.reps + (s.rir ?? 0) <= MAX_REPS_1RM);
      const weight = Math.max(...work.map((s) => s.weight!));
      const max = valid.length ? Math.max(...valid.map(oneRepMax)) : null;
      const same = entry.points.find((p) => p.date === w.date);
      if (same) {
        same.weight = Math.max(same.weight, weight);
        same.max = max === null ? same.max : Math.max(same.max ?? 0, max);
      } else entry.points.push({ date: w.date, weight, max });
      history.set(key, entry);
    })
  );
  return [...history.values()].filter((e) => e.points.length > 1).sort((a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name, 'es'));
}
