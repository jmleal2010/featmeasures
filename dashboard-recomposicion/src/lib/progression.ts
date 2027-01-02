import type { SetType, Exercise, LoggedSet, Progression, LoggedExercise, ProgressionMethod } from 'src/types/routine';

/**
 * Peso de la próxima sesión. Solo cálculo, sin pantallas ni guardado: la app del cliente
 * puede usarlo igual.
 */

export const DEFAULT_PROGRESSION: Progression = { method: 'double', step: 2.5, percent: 75, rir: 2 };

export const METHODS: Record<ProgressionMethod, { label: string; description: string }> = {
  double: { label: 'Doble progresión', description: 'Sube el peso al llegar al máximo de repeticiones en todas las series.' },
  linear: { label: 'Lineal', description: 'Sube el peso cada vez que completa la sesión, aunque se quede en el mínimo de repeticiones.' },
  percent: { label: '% del 1RM', description: 'Trabaja a un porcentaje de su máximo, estimado con la última sesión.' },
  rir: { label: 'Por RIR', description: 'Sube o baja según las repeticiones que le quedaban en reserva.' },
};

export const SET_TYPES: Record<SetType, { label: string; hint?: string }> = {
  normal: { label: 'Normal' },
  warmup: { label: 'Calentamiento', hint: 'no cuenta para la progresión' },
  drop: { label: 'Dropset', hint: 'baja el peso y sigue sin descansar' },
  restPause: { label: 'Rest-pause', hint: 'pausa de 10–20 s y sigue con el mismo peso' },
  myo: { label: 'Myo-reps', hint: 'serie de activación y miniseries cortas' },
  cluster: { label: 'Cluster', hint: 'repartida en bloques con pausas cortas' },
  failure: { label: 'Al fallo', hint: 'hasta no poder hacer otra repetición' },
};

/** Series que siguen después del primer bloque: se apuntan sus repeticiones aparte */
export const hasExtraReps = (type: SetType) => type === 'drop' || type === 'restPause' || type === 'myo';
/** Las demás se llevan al límite a propósito: su RIR no dice si el peso es el adecuado */
export const asksRir = (type: SetType) => type === 'normal' || type === 'cluster';

export const setTypesOf = ({ sets, setTypes }: Pick<Exercise, 'sets' | 'setTypes'>): SetType[] =>
  Array.from({ length: sets }, (_, i) => setTypes?.[i] ?? 'normal');
export const workingSets = (exercise: Pick<Exercise, 'sets' | 'setTypes'>) => setTypesOf(exercise).filter((t) => t !== 'warmup').length;

/** «8-12» o «10». Nulo si es tiempo, «al fallo» u otra cosa que no se puede comparar. */
export function parseReps(text: string): { min: number; max: number } | null {
  const match = /^\s*(\d+)(?:\s*(?:[-–—]|a)\s*(\d+))?\s*(?:reps?\.?|repeticiones)?\s*$/i.exec(text);
  if (!match) return null;
  const [a, b] = [Number(match[1]), Number(match[2] ?? match[1])];
  return { min: Math.min(a, b), max: Math.max(a, b) };
}

export const MAX_REPS_1RM = 12; // con más, la fórmula deja de ser fiable

/** Fórmula de Epley. Las repeticiones en reserva cuentan como hechas. */
export function oneRepMax({ weight = 0, reps, rir = 0 }: Pick<LoggedSet, 'weight' | 'reps' | 'rir'>) {
  const total = reps + rir;
  return total <= 1 ? weight : weight * (1 + total / 30);
}

const roundTo = (value: number, step: number) => Number((Math.round(value / step) * step).toFixed(2));
const kilos = (value: number) => `${value.toLocaleString('es-ES', { maximumFractionDigits: 2 })} kg`;

export type NextLoad = {
  /** Nulo: sin peso añadido, o todavía no se sabe */
  weight: number | null;
  /** Repeticiones que se buscan, solo en ejercicios sin peso */
  reps?: number;
  change: 'up' | 'same' | 'down';
  reason: string;
};

/** Qué toca la próxima vez, según lo que hizo la última. */
export function nextLoad(target: Pick<Exercise, 'reps'>, last: LoggedExercise, { method, step, percent, rir }: Progression): NextLoad {
  const sets = last.sets.filter((s) => s.type !== 'warmup');
  const top = Math.max(0, ...sets.map((s) => s.weight ?? 0));
  const weight = top || null;
  const keep = (reason: string): NextLoad => ({ weight, change: 'same', reason });
  const up = (times: number, reason: string): NextLoad => ({ weight: roundTo(top + step * times, 0.01), change: 'up', reason });

  if (!sets.length) return keep('Solo hizo calentamiento');
  const range = parseReps(target.reps);
  if (!range) return keep('Sus repeticiones no se pueden calcular: decide tú');

  // Las series con menos peso que la mejor no demuestran que pueda con más
  const reaches = (reps: number) => sets.length >= last.planned && sets.every((s) => (s.weight ?? 0) === top && s.reps >= reps);
  const fewest = Math.min(...sets.map((s) => s.reps));

  if (!weight) {
    return reaches(range.max)
      ? { weight, reps: range.max, change: 'same', reason: `Ya hace ${range.max} en todas: añade lastre o repeticiones` }
      : { weight, reps: Math.min(range.max, Math.max(range.min, fewest + 1)), change: 'up', reason: 'Sin peso: busca una repetición más' };
  }

  if (method === 'percent') {
    const valid = sets.filter((s) => s.weight && s.reps > 0 && s.reps + (s.rir ?? 0) <= MAX_REPS_1RM);
    if (!valid.length) return keep(`Con más de ${MAX_REPS_1RM} repeticiones no se puede estimar su 1RM`);
    const max = Math.max(...valid.map(oneRepMax));
    const next = roundTo((max * percent) / 100, step);
    return { weight: next, change: next > top ? 'up' : next < top ? 'down' : 'same', reason: `${percent} % de un 1RM estimado de ${kilos(Math.round(max))}` };
  }

  if (method === 'rir') {
    const rated = sets.filter((s) => asksRir(s.type) && s.rir !== undefined);
    if (!rated.length) return keep('Falta apuntar su RIR');
    const average = rated.reduce((sum, s) => sum + s.rir!, 0) / rated.length;
    const reason = `RIR medio de ${average.toLocaleString('es-ES', { maximumFractionDigits: 1 })}, objetivo ${rir}`;
    if (average >= rir + 1 && reaches(range.min)) return up(average >= rir + 2 ? 2 : 1, reason);
    if (average <= rir - 1) return { weight: Math.max(step, roundTo(top - step, 0.01)), change: 'down', reason };
    return keep(reason);
  }

  const goal = method === 'double' ? range.max : range.min;
  return reaches(goal) ? up(1, `Completó ${last.planned} × ${goal}`) : keep(`Le falta completar ${last.planned} × ${goal}`);
}
