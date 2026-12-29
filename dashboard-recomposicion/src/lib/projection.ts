import type { Phase, Profile } from 'src/types/progress';

import { targets } from './nutrition';
import { addDays, parseISO, daysBetween } from './format';

export const PHASE_NAMES: Record<Phase, string> = {
  deficit: 'Definición',
  maintenance: 'Mantenimiento',
  surplus: 'Volumen limpio',
};

export const PHASES: Phase[] = ['deficit', 'maintenance', 'surplus'];
export const PHASE_COLORS = { deficit: 'info', maintenance: 'warning', surplus: 'success' } as const;

/** Peso previsto cada 15 días, sin contar los cambios de agua. */
export function expectedWeights(profile: Profile, phase: Phase, start: string, weight: number, checks = 4) {
  const list = [{ date: start, weight }];
  let current = weight;
  for (let day = 1; day <= checks * 15; day += 1) {
    current += targets(profile, current, phase).weeklyChange / 7;
    if (day % 15 === 0) list.push({ date: addDays(start, day), weight: current });
  }
  return list;
}

/** Peso previsto en una fecha concreta de la fase. */
export function expectedWeightAt(profile: Profile, phase: Phase, start: { date: string; weight: number }, date: string) {
  let current = start.weight;
  for (let day = daysBetween(start.date, date); day > 0; day -= 1) current += targets(profile, current, phase).weeklyChange / 7;
  return current;
}

export const point = (iso: string, y: number) => ({ x: parseISO(iso).getTime(), y });
