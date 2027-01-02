import type { Diet } from './plan';
import type { Macros } from 'src/types/progress';
import type { Food, Block, PlanDay, CustomDiet, FoodPortion, MenuTemplate, BlockTemplate } from 'src/types/plan';

import { newId } from './coach';
import { blockFoods } from './blocks';
import { plain, allergensOf, nutrientsOf } from './food';
import { PLAN, named, dayKey, NO_DELTA, isLegume, createDiet } from './plan';

/** Plantillas de menú semanal (`CoachState.menus`). Como las demás: son copias, y cambiar una no toca a nadie. */

export const mealFoods = (meals: PlanDay['meals']) => meals.flatMap((m) => m.items.flatMap((i) => i.foods.map(([key]) => key)));

/** Los alimentos del menú y de los bloques que usa */
export function menuFoods(diet: Diet) {
  const meals = diet.weeks.flat().flatMap((d) => d.meals);
  return [...new Set([...mealFoods(meals), ...diet.blocks.filter((b) => meals.some((m) => m.block === b.id)).flatMap(blockFoods)])];
}

/** La cambia o, si es nueva, la añade al final */
export const putMenu = (menus: MenuTemplate[] = [], menu: MenuTemplate) =>
  menus.some((m) => m.id === menu.id) ? menus.map((m) => (m.id === menu.id ? menu : m)) : [...menus, menu];

/** Nada personal: una nota escrita a mano podría serlo. Sin ella, la etiqueta vuelve a estar sin comprobar. */
const anonymous = (food: Food): Food =>
  food.allergens?.note ? { ...food, allergens: { ...food.allergens, note: '', checked: false } } : food;

/** Las cinco semanas de un cliente, con los bloques y alimentos que usan. Cada día conserva con qué objetivo se escribió. */
export function menuOf(diet: Diet): CustomDiet {
  const used = diet.blocks.filter((b) => diet.usesBlock(b.id));
  return structuredClone({
    foods: Object.fromEntries(menuFoods(diet).map((key) => [key, anonymous(diet.foods[key])])),
    ...(used.length && { blocks: used }),
    days: Object.fromEntries(diet.weeks.flatMap((week, w) => week.map((day, d) => [dayKey(w, d), day]))),
  });
}

/** Una plantilla abierta: lo suyo y, para poder cambiarla, las comidas y los alimentos generales */
export function openMenu(custom: CustomDiet, general: { foods: Record<string, Food>; blocks: BlockTemplate[] }): Diet {
  const own = createDiet(custom);
  const others = general.blocks.filter((b) => !own.blocks.some((o) => o.id === b.id)).map(({ description, ...b }) => named(b));
  return createDiet({ ...custom, foods: { ...general.foods, ...own.foods }, blocks: [...own.blocks, ...others] });
}

/** Una semana de la plantilla, con todos los días en las cantidades del plan base: así se pueden comparar */
export const menuWeek = (diet: Diet, week: number) => diet.weeks[week].map((d) => ({ rest: d.rest, meals: diet.adaptMeals(d.meals, NO_DELTA, d.delta) }));

/** Cambia días de la plantilla (`menuWeek`) y guarda solo los alimentos y comidas que usa */
export const setMenuDays = (custom: CustomDiet, diet: Diet, days: Record<string, { rest: boolean; meals: PlanDay['meals'] }>): CustomDiet =>
  menuOf(createDiet({
    foods: diet.foods,
    blocks: diet.blocks,
    days: { ...custom.days, ...Object.fromEntries(Object.entries(days).map(([key, day]) => [key, { ...day, delta: NO_DELTA }])) },
  }));

/** El mismo alimento, aunque se afinaran un poco sus datos: se usa el que ya tiene el cliente */
const sameFood = (a: Food | undefined, b: Food) =>
  !!a && plain(a.name.trim()) === plain(b.name.trim()) && (['p', 'c', 'f'] as const).every((m) => Math.abs(a[m] - b[m]) <= 2);

/** Bloque del plan base con cuyas cantidades se ajusta */
const baseOf = (block: Block) => block.base ?? PLAN.blocks.find((b) => b.id === block.id)?.id;

/** Lo que hace distinto a un bloque, sin su nombre ni de dónde se copió */
const content = (b: Block) =>
  JSON.stringify([baseOf(b), !!b.fixed, b.delta && [b.delta.p, b.delta.c, b.delta.f], b.when, b.groups.map((g) => [g.type, g.pick, g.options]), b.dishes.map((d) => [d.name, d.items, d.tip])]);

/**
 * La legumbre sola no crece: la completa el arroz, que desaparece en un cliente que come poco. Al pasar ese día a otro
 * que come más, el arroz vuelve con lo que falte y el día queda escrito para el nuevo objetivo.
 */
function withRice(day: PlanDay, template: Diet, delta: Macros): PlanDay {
  const alone = (item: PlanDay['meals'][number]['items'][number]) => item.type === 'H' && item.foods.every(([key]) => isLegume(key));
  if (!day.delta || !template.foods.arr || !day.meals.some((m) => m.items.some(alone))) return day;
  const meals = day.meals.map((m) => ({ ...m, items: m.items.map((i) => (alone(i) ? { ...i, foods: [...i.foods, ['arr', 1] as FoodPortion] } : i)) }));
  const adapted = template.adaptMeals(meals, delta, day.delta);
  return adapted.some((m) => m.items.some((i) => i.foods.some(([key, grams]) => key === 'arr' && grams === 1))) ? day : { ...day, delta, meals: adapted };
}

/**
 * Pone el menú de una plantilla en lugar del que tiene el cliente. Sus alimentos y bloques se quedan como están:
 * se usan si son los mismos y, si no, la copia entra con otra clave. Las cantidades se ajustan después, como siempre.
 * `deltaOn`: la diferencia con el plan base del nuevo cliente cada día (`dayDelta`).
 */
export function applyMenu(custom: CustomDiet, diet: Diet, template: Diet, deltaOn: (weekday: number, writtenAsRest: boolean) => Macros): CustomDiet {
  const foods: Record<string, Food> = {};
  const keys = new Map<string, string>();
  Object.entries(template.foods).forEach(([key, food]) => {
    const own = sameFood(diet.foods[key], food) ? key : Object.keys(diet.foods).find((k) => sameFood(diet.foods[k], food));
    const next = own ?? (diet.foods[key] ? newId() : key);
    keys.set(key, next);
    // Con otra clave pierde lo que se sabía por la del plan base: su grupo, sus alérgenos y sus nutrientes
    if (!own) foods[next] = next === key ? food : { ...food, ...nutrientsOf(key, food), group: template.groupOf(key), allergens: allergensOf(key, food) };
  });
  const portions = (list: FoodPortion[]) => list.map(([key, grams]): FoodPortion => [keys.get(key) ?? key, grams]);

  const blocks: Block[] = [];
  const ids = new Map<string, string>();
  template.blocks.forEach((source) => {
    const block: Block = {
      ...source,
      groups: source.groups.map((g) => ({ ...g, options: g.options.map(portions) })),
      dishes: source.dishes.map((d) => ({ ...d, items: portions(d.items) })),
    };
    const own = diet.blocks.find((b) => content(b) === content(block));
    const taken = (name: string) => [...diet.blocks, ...blocks].some((b) => b.name === name);
    const id = own?.id ?? newId();
    ids.set(source.id, id);
    if (own) return;
    let { name } = block;
    for (let n = 2; taken(name); n++) name = `${block.name} (${n})`;
    const base = baseOf(source);
    blocks.push({ ...block, id, name, ...(base && { base }) });
  });

  const days = template.weeks.flatMap((week, w) =>
    week.map((source, d): [string, PlanDay] => {
      const day = withRice(source, template, deltaOn(d, source.rest));
      return [dayKey(w, d), { ...day, meals: day.meals.map((m) => ({ ...m, block: ids.get(m.block) ?? m.block, items: m.items.map((i) => ({ ...i, foods: portions(i.foods) })) })) }];
    })
  );
  return structuredClone({
    ...custom,
    ...(Object.keys(foods).length && { foods: { ...diet.foods, ...foods } }),
    ...(blocks.length && { blocks: [...diet.blocks, ...blocks] }),
    days: Object.fromEntries(days),
  });
}
