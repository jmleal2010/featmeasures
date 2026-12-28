import type { Macros } from 'src/types/progress';
import type { Meal, PlanData, MealItem, GroupType, FoodPortion } from 'src/types/plan';

import data from 'src/data/plan.json';

import { num } from './format';
import { sumMacros } from './nutrition';

export const PLAN = data as unknown as PlanData;

export const BLOCK_NAMES: Record<string, string> = Object.fromEntries(
  PLAN.blocks.map((b) => [b.id, b.name])
);

export const GROUPS: Record<GroupType, { label: string; color: string }> = {
  P: { label: 'Proteína', color: '#F2C400' },
  V: { label: 'Verdura', color: '#6BB536' },
  H: { label: 'Carbohidrato', color: '#E5392F' },
  F: { label: 'Fruta', color: '#F58A00' },
  G: { label: 'Grasa', color: '#1B9DE0' },
};

export const portionMacros = (foods: FoodPortion[]): Macros =>
  sumMacros(
    foods.map(([key, grams]) => {
      const food = PLAN.foods[key];
      return { p: (food.p * grams) / 100, c: (food.c * grams) / 100, f: (food.f * grams) / 100 };
    })
  );

export const mealMacros = (meal: Meal) => sumMacros(meal.items.map((i) => portionMacros(i.foods)));

export const portionLabel = ([key, grams]: FoodPortion) => {
  if (key === 'hue') {
    const eggs = Math.round(grams / 55);
    return `${eggs} huevo${eggs === 1 ? '' : 's'}`;
  }
  return `${num(grams)} g ${PLAN.foods[key].name}`;
};

export const itemLabel = (item: MealItem) =>
  item.label ? `300 g ${item.label}` : item.foods.map(portionLabel).join(' + ');

// ----------------------------------------------------------------------
// Cantidades según el peso y la fase

/** Macros de un día de entreno con los que se escribieron los bloques (108 kg, definición). */
export const BASE_MACROS: Macros = { p: 216, c: 299.2, f: 78.84 };

/** Diferencia entre tu objetivo del día de entreno y el plan base. */
export const planDelta = (training: Macros): Macros => ({
  p: training.p - BASE_MACROS.p,
  c: training.c - BASE_MACROS.c,
  f: training.f - BASE_MACROS.f,
});

const MAIN_MEALS = 3; // los extras no cambian: todo se reparte entre las 3 comidas
const MIN_OIL = 5;
const isLegume = (key: string) => key === 'len' || key === 'gar';
const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
// Para la grasa: panes y avena subirían mucho la media
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (key: string, grams: number) => {
  const step = key === 'ace' ? 1 : 5;
  return Math.round(grams / step) * step;
};

/** Cuánto se multiplica cada grupo de un bloque. */
function blockFactors(blockId: string, delta: Macros) {
  const block = PLAN.blocks.find((b) => b.id === blockId)!;
  const options = (type: GroupType) => block.groups.find((g) => g.type === type)?.options ?? [];
  const starches = options('H');
  if (!starches.length) return null; // bloque extra

  const dc = delta.c / MAIN_MEALS;
  // El carbohidrato también trae proteína y grasa: se descuentan de sus grupos
  const mover = starches.map((foods) => PLAN.foods[foods[foods.length - 1][0]]);
  const picks = block.groups.find((g) => g.type === 'P')!.pick;
  const proteinBase = picks * average(options('P').map((o) => portionMacros(o).p));
  const dp = delta.p / MAIN_MEALS - dc * average(mover.map((food) => food.p / food.c));
  const starchBase = average(starches.map((o) => portionMacros(o).c));

  return {
    protein: clamp(1 + dp / proteinBase, 0.7, 2),
    starch: clamp(1 + dc / starchBase, 0.25, 4),
    fat: delta.f / MAIN_MEALS - dc * median(mover.map((food) => food.f / food.c)),
  };
}

/** Reescala una opción de un bloque. La verdura, la fruta y los huevos enteros no cambian. */
export function adaptPortion(
  blockId: string,
  type: GroupType,
  foods: FoodPortion[],
  delta: Macros
): FoodPortion[] {
  const factors = blockFactors(blockId, delta);
  if (!factors || type === 'V' || type === 'F') return foods;

  if (type === 'G') {
    const base = portionMacros(foods).f;
    const factor = clamp(1 + factors.fat / base, 0.4, 2.5);
    return foods.map(([key, grams]) => [key, round(key, grams * factor)]);
  }

  // Primero cuenta lo que no se toca (huevos, legumbre) y el resto completa el objetivo
  const macro = type === 'P' ? 'p' : 'c';
  const factor = type === 'P' ? factors.protein : factors.starch;
  const isFixed = (key: string) => (type === 'P' ? key === 'hue' : isLegume(key));
  const goal = portionMacros(foods)[macro] * factor;
  const fixed = portionMacros(foods.filter(([key]) => isFixed(key)))[macro];
  const movable = portionMacros(foods.filter(([key]) => !isFixed(key)))[macro];
  const rest = movable ? Math.max(0, goal - fixed) / movable : 0;
  const fixedScale = type === 'H' && fixed > goal ? goal / fixed : 1;

  return foods
    .map(([key, grams]): FoodPortion => {
      if (type === 'P' && key === 'ace') return [key, Math.max(MIN_OIL, round(key, grams + factors.fat))];
      return isFixed(key) ? [key, key === 'hue' ? grams : round(key, grams * fixedScale)] : [key, round(key, grams * rest)];
    })
    .filter(([, grams]) => grams > 0);
}

export const adaptMeals = (meals: Meal[], delta: Macros): Meal[] =>
  meals.map((meal) => ({
    ...meal,
    items: meal.items.map((item) => ({
      ...item,
      foods: adaptPortion(meal.block, item.type, item.foods, delta),
    })),
  }));

const sameFoods = (option: FoodPortion[], items: FoodPortion[]) =>
  option.every(([key, grams]) => items.some((i) => i[0] === key && i[1] === grams));

/** Separa un plato en las opciones de su bloque. */
export function dishParts(blockId: string, items: FoodPortion[]) {
  const block = PLAN.blocks.find((b) => b.id === blockId)!;
  let left = items;
  const parts: { type: GroupType; foods: FoodPortion[] }[] = [];
  block.groups.forEach((group) =>
    // Las opciones con más alimentos primero, para no partir combinaciones
    [...group.options]
      .sort((a, b) => b.length - a.length)
      .forEach((option) => {
        if (parts.filter((p) => p.type === group.type).length >= group.pick || !sameFoods(option, left)) return;
        parts.push({ type: group.type, foods: option });
        left = left.filter(([key]) => !option.some((o) => o[0] === key));
      })
  );
  return { parts, left };
}

/** Plato con las cantidades adaptadas, en el orden original. */
export function adaptDish(blockId: string, items: FoodPortion[], delta: Macros): FoodPortion[] {
  const adapted = new Map(
    dishParts(blockId, items).parts.flatMap((p) => {
      const next = new Map(adaptPortion(blockId, p.type, p.foods, delta));
      return p.foods.map(([key]) => [key, next.get(key) ?? 0] as const);
    })
  );
  return items
    .map(([key, grams]): FoodPortion => [key, adapted.get(key) ?? grams])
    .filter(([, grams]) => grams > 0);
}

/** Primer plato de cada bloque, como ejemplo para la calculadora. */
export const exampleDish = (blockId: string, delta: Macros) =>
  adaptDish(blockId, PLAN.blocks.find((b) => b.id === blockId)!.dishes[0].items, delta);

// ----------------------------------------------------------------------

export function shoppingList(days: Meal[][]) {
  const totals = new Map<string, number>();
  days.flat().forEach((meal) =>
    meal.items.forEach((item) =>
      item.foods.forEach(([key, grams]) => totals.set(key, (totals.get(key) ?? 0) + grams))
    )
  );
  return [...totals]
    .filter(([, grams]) => grams > 0)
    .map(([key, grams]) => ({
      key,
      name: PLAN.foods[key].name.charAt(0).toUpperCase() + PLAN.foods[key].name.slice(1),
      amount:
        key === 'hue'
          ? `${Math.round(grams / 55)} ud.`
          : grams >= 1000
            ? `${num(grams / 1000, 1)} kg`
            : `${num(grams)} g`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}
