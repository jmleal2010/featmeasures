import type { LogEntry } from 'src/types/coach';
import type { Goals, AppState, BodyGoal, Measurement } from 'src/types/progress';

import { bodyValues } from './habits';

// ----------------------------------------------------------------------
// Corregir o borrar una medición arrastra lo que se calculó con ella.
// Las cantidades no cambian aquí: `reviewOf` avisa y propone otras.

type Change = { from: string; to: string | null };

/** Mediciones que se han corregido (`to`, su fecha actual) o borrado (`to: null`) */
export function changedMeasurements(prev: Measurement[], next: Measurement[]): Change[] {
  const gone = prev.filter((m) => !next.some((n) => n.date === m.date));
  const added = next.filter((m) => !prev.some((p) => p.date === m.date));
  const edited = prev.filter((m) => {
    const now = next.find((n) => n.date === m.date);
    return now && (now.weight !== m.weight || now.waist !== m.waist || now.neck !== m.neck);
  });
  return [
    // Si se va una y llega otra es la misma con la fecha corregida
    ...gone.map((m) => ({ from: m.date, to: gone.length === 1 && added.length === 1 ? added[0].date : null })),
    ...edited.map((m) => ({ from: m.date, to: m.date })),
  ];
}

const KEYS: BodyGoal[] = ['weight', 'fat', 'lean'];

/** El punto de partida de cada meta se copió de una medición: si era esa, se corrige también. */
function fixGoals(goals: Goals[], prev: AppState, next: AppState, { from, to }: Change): Goals[] {
  const old = bodyValues(prev, prev.measurements.findIndex((m) => m.date === from));
  const index = to
    ? next.measurements.findIndex((m) => m.date === to)
    : Math.max(0, next.measurements.findLastIndex((m) => m.date < from));
  const now = bodyValues(next, index);
  const [first] = prev.measurements;
  return goals.map((g, i) => ({
    ...g,
    from: i === 0 && g.from === first.date ? next.measurements[0].date : g.from,
    start: Object.fromEntries(KEYS.map((key) => [key, g.start[key] !== null && g.start[key] === old[key] ? now[key] : g.start[key]])) as Goals['start'],
  }));
}

export function syncMeasurements(prev: AppState, next: AppState): AppState {
  if (prev.measurements === next.measurements) return next;
  const result = { ...next };
  const changes = changedMeasurements(prev.measurements, next.measurements);

  changes.forEach((change) => {
    const { from, to } = change;
    if (result.goals) result.goals = fixGoals(result.goals, prev, next, change);
    if (to && result.phaseStart === from) result.phaseStart = to;
    if (to && result.menu?.date === from) result.menu = { ...result.menu, date: to };
    if (!to && result.reviewed?.split(':')[1] === from) result.reviewed = undefined;
  });

  // Cada decisión compara una medición con la anterior, que ahora puede ser otra
  const moved = new Map(changes.map((c) => [c.from, c.to]));
  const dates = result.measurements.map((m) => m.date);
  result.appliedDecisions = result.appliedDecisions.flatMap((id) => {
    const [phase, a, b] = id.split(':');
    const end = moved.has(b) ? moved.get(b) : b;
    if (!end) return [];
    const before = dates[dates.indexOf(end) - 1];
    return [`${phase}:${before ?? a}:${end}`];
  });
  return result;
}

/** Lo que se anotó al revisar una medición se va con ella. */
export function syncLog(log: LogEntry[], prev: AppState, next: AppState): LogEntry[] {
  const moved = new Map(changedMeasurements(prev.measurements, next.measurements).map((c) => [c.from, c.to]));
  return log.flatMap((entry) => {
    if (!entry.measurement || !moved.has(entry.measurement)) return [entry];
    const to = moved.get(entry.measurement);
    return to ? [{ ...entry, measurement: to }] : [];
  });
}
