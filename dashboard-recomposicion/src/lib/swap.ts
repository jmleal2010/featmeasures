import type { Diet } from './plan';
import type { Macros } from 'src/types/progress';
import type { Meal, GroupType, FoodPortion } from 'src/types/plan';

import { round, EGG_GRAMS } from './plan';

/**
 * Lo que se iguala al cambiar un alimento por otro de su grupo. En la fruta, los hidratos, como en los bloques
 * del plan base. La verdura apenas tiene calorías: se pone el mismo peso.
 */
const MAIN: Record<GroupType, keyof Macros | null> = { P: 'p', H: 'c', F: 'c', G: 'f', V: null };

/** Gramos que tiene sentido servir de un alimento en una comida */
const RANGE: Record<GroupType, [number, number]> = { P: [20, 400], H: [20, 700], F: [50, 500], G: [5, 150], V: [50, 600] };
const MAX_EGGS = 4;

export type Swap = { key: string; grams: number; diff: Macros };

/** Alimentos del mismo grupo con la cantidad que iguala su macro principal, del más parecido al menos. */
export function swapsFor(diet: Diet, [key, grams]: FoodPortion): Swap[] {
  const group = diet.groupOf(key);
  const main = MAIN[group];
  const before = diet.portionMacros([[key, grams]]);
  const [min, max] = RANGE[group];
  const distance = ({ diff }: Swap) => 4 * Math.abs(diff.p) + 4 * Math.abs(diff.c) + 9 * Math.abs(diff.f);

  return Object.entries(diet.foods)
    .flatMap(([other, food]): Swap[] => {
      if (other === key || diet.groupOf(other) !== group) return [];
      const exact = main ? (before[main] / food[main]) * 100 : grams;
      const next = other === 'hue' ? Math.round(exact / EGG_GRAMS) * EGG_GRAMS : round(other, exact);
      // Sin ese macro no hay equivalencia posible: `exact` no es un número finito
      if (!(next >= min && next <= (other === 'hue' ? MAX_EGGS * EGG_GRAMS : max))) return [];
      const after = diet.portionMacros([[other, next]]);
      return [{ key: other, grams: next, diff: { p: after.p - before.p, c: after.c - before.c, f: after.f - before.f } }];
    })
    .sort((a, b) => distance(a) - distance(b));
}

/**
 * Vuelve a montar una comida editada. `item` es el elemento del que salió cada fila: lo que iba junto (pollo con
 * su aceite) sigue junto, también si se cambia por otro de su grupo. El nombre propio («espinacas») se queda solo con su alimento.
 */
export function mealItems(rows: { key: string; grams: number; item?: number }[], before: Meal['items'], groupOf: Diet['groupOf']): Meal['items'] {
  const items: { from?: number; item: Meal['items'][number] }[] = [];
  rows.forEach(({ key, grams, item: from }) => {
    const source = from === undefined ? undefined : before[from];
    const kept = source?.foods.some((f) => f[0] === key);
    const same = source && (kept || groupOf(key) === source.type);
    const existing = same ? items.find((i) => i.from === from) : undefined;
    if (existing) existing.item.foods.push([key, grams]);
    else items.push({ from: same ? from : undefined, item: { type: same ? source.type : groupOf(key), foods: [[key, grams]], ...(kept && source?.label && { label: source.label }) } });
  });
  return items.map((i) => i.item);
}
