import type { SetType, Exercise } from 'src/types/routine';
import type { Food, Meal, Allergen, GroupType, FoodAllergens } from 'src/types/plan';

import { PLAN } from './plan.ts';
import { num, addDays, daysBetween } from './format.ts';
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

const BASE_WHEN = new Set(PLAN.blocks.map((b) => b.when));

/** Cómo se llama una comida para quien la come. «Comida o cena con fruta» es del plan base y se dice por la hora; lo que escribe el profesional se respeta. */
export function mealTitle(time: string, when = '') {
  if (when.trim() && !BASE_WHEN.has(when)) return when.trim();
  const hour = /^(\d{2}):\d{2}$/.exec(time)?.[1];
  if (!hour) return time.replace(/^Extra/, 'Snack');
  const h = Number(hour);
  if (h >= 5 && h < 11) return 'Desayuno';
  if (h >= 11 && h < 13) return 'Media mañana';
  if (h >= 13 && h < 17) return 'Comida';
  return h >= 17 && h < 20 ? 'Merienda' : 'Cena';
}

export const AISLES = ['Carne, pescado y huevos', 'Lácteos', 'Verdura', 'Fruta', 'Cereales, legumbres y patata', 'Aceite, frutos secos y otros'] as const;

/** La sección del súper, según el grupo del alimento */
export function aisleOf(group: GroupType, contains: Allergen[]): (typeof AISLES)[number] {
  if (group === 'P') return contains.includes('milk') ? 'Lácteos' : 'Carne, pescado y huevos';
  return ({ V: 'Verdura', F: 'Fruta', H: 'Cereales, legumbres y patata', G: 'Aceite, frutos secos y otros' } as const)[group];
}

/** Lo que en el menú lleva nombre propio (la verdura), sumado por ese nombre. Si alguna no dice cuál es, también sale. */
export function labelledAmounts(meals: Meal[], foods: Record<string, Pick<Food, 'name'>>) {
  const items = meals.flatMap((meal) => meal.items);
  const labelled = new Set(items.flatMap((item) => (item.label && item.foods.length ? [item.foods[0][0]] : [])));
  const totals = new Map<string, Map<string, number>>();
  items.forEach((item) => item.foods.forEach(([key, grams], i) => {
    if (!labelled.has(key)) return;
    const name = (!i && item.label) || `${foods[key].name} sin especificar`;
    const names = totals.get(key) ?? new Map<string, number>();
    totals.set(key, names.set(name, (names.get(name) ?? 0) + grams));
  }));
  return new Map([...totals].map(([key, names]) => [key, [...names].map(([name, grams]) => [name, grams >= 1000 ? `${num(grams / 1000, 1)} kg` : `${num(grams)} g`] as const).sort((a, b) => a[0].localeCompare(b[0], 'es'))]));
}

/** Los alimentos que llevan cada alérgeno, en vez de repetirlo alimento por alimento */
export function byAllergen(foods: ({ name: string } & Pick<FoodAllergens, 'contains' | 'traces'>)[]) {
  const pick = (kind: 'contains' | 'traces') => {
    const groups = new Map<Allergen, string[]>();
    foods.forEach((f) => f[kind].forEach((a) => groups.set(a, [...(groups.get(a) ?? []), f.name])));
    return [...groups].map(([allergen, names]) => ({ allergen, names }));
  };
  return { contains: pick('contains'), traces: pick('traces') };
}
