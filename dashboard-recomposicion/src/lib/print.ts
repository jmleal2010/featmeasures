import type { SetType, Exercise } from 'src/types/routine';

import { addDays, daysBetween } from './format.ts';
import { SET_TYPES, setTypesOf } from './progression.ts';

/** Textos y fechas del documento que se entrega al cliente. */

/** Lunes en que toca una semana del menú: la que está en curso o la próxima vez que vuelva. */
export function weekStart(planStart: string, week: number, today: string, weeks = 5) {
  const cycle = weeks * 7;
  const first = addDays(planStart, week * 7);
  return addDays(first, Math.max(0, Math.ceil((daysBetween(first, today) - 6) / cycle)) * cycle);
}

/** «1 calentamiento, 2 normales, 1 dropset», en el orden en que se hacen. Vacío si todas son normales. */
export function setsInOrder(exercise: Pick<Exercise, 'sets' | 'setTypes'>) {
  const types = setTypesOf(exercise);
  if (types.every((t) => t === 'normal')) return '';
  const runs: { type: SetType; count: number }[] = [];
  types.forEach((type) => {
    const last = runs[runs.length - 1];
    if (last?.type === type) last.count += 1;
    else runs.push({ type, count: 1 });
  });
  return runs.map(({ type, count }) => `${count} ${type === 'normal' && count > 1 ? 'normales' : SET_TYPES[type].label.toLowerCase()}`).join(', ');
}

/** El navegador lo propone como nombre del PDF: sin lo que no admite un archivo */
export const fileTitle = (kind: string, name: string, date: string) => `${kind} de ${name} ${date}`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
