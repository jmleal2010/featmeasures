import type { ExtraKey, Measurement } from 'src/types/progress';

import { num, daysBetween } from './format.ts';

/** Medidas opcionales de cada medición. Solo son seguimiento: ningún cálculo ni aviso las usa. */

type Field = { key: ExtraKey; label: string; unit: 'cm' | 'mm'; min: number; max: number; step: number };

export const GIRTHS: Field[] = [
  { key: 'chest', label: 'Pecho', unit: 'cm', min: 50, max: 200, step: 0.5 },
  { key: 'arm', label: 'Brazo', unit: 'cm', min: 15, max: 80, step: 0.5 },
  { key: 'thigh', label: 'Muslo', unit: 'cm', min: 25, max: 120, step: 0.5 },
];
export const FOLDS: Field[] = [
  { key: 'triceps', label: 'Pliegue del tríceps', unit: 'mm', min: 2, max: 90, step: 0.5 },
  { key: 'subscapular', label: 'Pliegue subescapular', unit: 'mm', min: 2, max: 90, step: 0.5 },
  { key: 'supraspinal', label: 'Pliegue supraespinal', unit: 'mm', min: 2, max: 90, step: 0.5 },
  { key: 'abdominal', label: 'Pliegue abdominal', unit: 'mm', min: 2, max: 90, step: 0.5 },
  { key: 'thighFold', label: 'Pliegue del muslo', unit: 'mm', min: 2, max: 90, step: 0.5 },
  { key: 'calf', label: 'Pliegue de la pierna', unit: 'mm', min: 2, max: 90, step: 0.5 },
];
export const EXTRAS = [...GIRTHS, ...FOLDS];

type Extra = Measurement['extra'];

/** Suma de los seis pliegues. Si falta alguno, null: no se podría comparar con otra. */
export function foldSum(extra: Extra) {
  const values = FOLDS.map(({ key }) => extra?.[key]);
  return values.every((v) => v !== undefined) ? values.reduce((sum, v) => sum + v, 0) : null;
}

/** «Pecho 104 cm · Brazo 36,5 cm · …», con la suma de pliegues si están todos */
export function extraText(extra: Extra) {
  const sum = foldSum(extra);
  const list = EXTRAS.flatMap(({ key, label, unit }) => (extra?.[key] === undefined ? [] : [`${label} ${num(extra[key], 1)} ${unit}`]));
  return [...list, ...(sum === null ? [] : [`Suma de pliegues ${num(sum, 1)} mm`])].join(' · ');
}

const NEAR_DAYS = 7; // se mide cada 15: más lejos ya sería otro control

/** La medición más próxima a una fecha, si la hay a una semana o menos */
export function nearMeasurement<T extends Pick<Measurement, 'date'>>(list: T[], date: string): T | null {
  const gap = (m: T) => Math.abs(daysBetween(m.date, date));
  const [near] = list.filter((m) => gap(m) <= NEAR_DAYS).sort((a, b) => gap(a) - gap(b));
  return near ?? null;
}
