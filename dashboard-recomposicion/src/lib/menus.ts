import type { Diet } from './plan';
import type { Macros } from 'src/types/progress';
import type { Food, Block, PlanDay, DayGoals, CustomDiet, FoodPortion, MenuTemplate, BlockTemplate } from 'src/types/plan';

import { newId } from './coach';
import { blockFoods } from './blocks';
import { kcal, sumMacros } from './nutrition';
import { plain, allergensOf, nutrientsOf } from './food';
import { PLAN, dayKey, NO_DELTA, createDiet } from './plan';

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

/** Las semanas de un cliente, con los bloques y alimentos que usan. Cada día conserva con qué objetivo se escribió. */
export function menuOf(diet: Diet): CustomDiet {
  // Solo las de las semanas que se copian
  const used = diet.blocks.filter((b) => diet.weeks.flat().some((d) => d.meals.some((m) => m.block === b.id)));
  return structuredClone({
    foods: Object.fromEntries(menuFoods(diet).map((key) => [key, anonymous(diet.foods[key])])),
    ...(used.length && { blocks: used }),
    ...(diet.weeks.length < PLAN.weeks.length && { cycle: diet.weeks.length }),
    days: Object.fromEntries(diet.weeks.flatMap((week, w) => week.map((day, d) => [dayKey(w, d), day]))),
  });
}

/** Una plantilla abierta: lo suyo y, para poder cambiarla, las comidas y los alimentos generales */
export function openMenu(custom: CustomDiet, general: { foods: Record<string, Food>; blocks: BlockTemplate[] }): Diet {
  const own = custom.blocks ?? [];
  const blocks = [...own, ...general.blocks.filter((b) => !own.some((o) => o.id === b.id)).map(({ description, ...b }) => b)];
  // Sin ninguna comida, ni suya ni general, quedan las del plan base con sus alimentos
  return createDiet({ ...custom, foods: { ...(!blocks.length && PLAN.foods), ...general.foods, ...custom.foods }, ...(blocks.length ? { blocks } : { blocks: undefined }) });
}

/** Una semana de la plantilla, con todos los días en las cantidades del plan base: así se pueden comparar */
export const menuWeek = (diet: Diet, week: number) => diet.weeks[week].map((d) => ({ rest: d.rest, meals: diet.adaptMeals(d.meals, NO_DELTA, d.delta) }));

/** Cambia días de la plantilla (`menuWeek`) y guarda solo los alimentos y comidas que usa */
export const setMenuDays = (custom: CustomDiet, diet: Diet, days: Record<string, { rest: boolean; meals: PlanDay['meals'] }>): CustomDiet =>
  menuOf(createDiet({
    foods: diet.foods,
    blocks: diet.blocks,
    cycle: diet.weeks.length,
    days: { ...custom.days, ...Object.fromEntries(Object.entries(days).map(([key, day]) => [key, { ...day, delta: NO_DELTA }])) },
  }));

type MenuDay = { rest: boolean; meals: PlanDay['meals'] };

/** Plantilla con el menú que se ve: cada día con las cantidades que tiene ahora */
export const menuFrom = (diet: Diet, weeks: MenuDay[][]) => setMenuDays({}, diet, Object.fromEntries(weeks.flatMap((week, w) => week.map(({ rest, meals }, d) => [dayKey(w, d), { rest, meals }]))));

/** Para empezar de cero: los días están, pero sin comidas */
export const emptyMenu = (): CustomDiet => ({ foods: {}, days: Object.fromEntries(PLAN.weeks.flatMap((week, w) => week.map((_, d) => [dayKey(w, d), { rest: false, meals: [] }]))) });

/** Todos los días de la plantilla que tienen algo */
export const filledDays = (diet: Diet) => diet.weeks.flatMap((_, week) => menuWeek(diet, week)).filter((d) => d.meals.length);

export const meanMacros = (list: Macros[]): Macros => {
  const total = sumMacros(list);
  const count = list.length || 1;
  return { p: total.p / count, c: total.c / count, f: total.f / count };
};

/** Lo que da de media: sirve de objetivo a una plantilla que sale de un menú hecho */
export function menuGoals(diet: Diet): DayGoals | undefined {
  const days = filledDays(diet);
  const mean = (rest: boolean) => days.some((d) => d.rest === rest) && meanMacros(days.filter((d) => d.rest === rest).map((d) => sumMacros(d.meals.map(diet.mealMacros))));
  const training = mean(false) || mean(true);
  return training ? { training, rest: mean(true) || training } : undefined;
}

/** El objetivo de una plantilla. Las que ya estaban completas sin tenerlo usan lo que dan de media. */
export const goalsOf = (menu: MenuTemplate, diet: Diet) => menu.goals ?? (filledDays(diet).length === diet.weeks.flat().length ? menuGoals(diet) : undefined);

export const goalOn = (goals: DayGoals, rest: boolean) => (rest ? goals.rest : goals.training);

export const scaleMacros = (m: Macros, factor: number): Macros => ({ p: m.p * factor, c: m.c * factor, f: m.f * factor });

/** La misma plantilla con otras kcal de media */
export function scaleMenu(menu: MenuTemplate, average: number): Pick<MenuTemplate, 'diet' | 'goals'> {
  const diet = createDiet(menu.diet);
  const mean = (days: MenuDay[]) => kcal(meanMacros(days.filter((d) => d.meals.length).map((d) => sumMacros(d.meals.map(diet.mealMacros)))));
  const weeks = diet.weeks.map((_, week) => menuWeek(diet, week));
  const at = (factor: number) => weeks.map((week) => week.map((d) => ({ ...d, meals: diet.scaleMeals(d.meals, factor) })));
  const factor = average / mean(weeks.flat());
  const first = at(factor);
  // Los gramos van de 5 en 5: una segunda vuelta corrige lo que se pierde al redondear
  const scaled = at((factor * average) / mean(first.flat()));
  // El objetivo pasa a ser el que se pide, con el mismo reparto de macros y de descanso
  const goals = menu.goals ?? menuGoals(diet)!;
  const toGoal = average / kcal(meanMacros(weeks.flat().filter((d) => d.meals.length).map((d) => goalOn(goals, d.rest))));
  return { diet: menuFrom(diet, scaled), goals: { training: scaleMacros(goals.training, toGoal), rest: scaleMacros(goals.rest, toGoal) } };
}

/** El mismo alimento, aunque se afinaran un poco sus datos: se usa el que ya tiene el cliente */
const sameFood = (a: Food | undefined, b: Food) =>
  !!a && plain(a.name.trim()) === plain(b.name.trim()) && (['p', 'c', 'f'] as const).every((m) => Math.abs(a[m] - b[m]) <= 2);

/** Bloque del plan base con cuyas cantidades se ajusta */
const baseOf = (block: Block) => block.base ?? PLAN.blocks.find((b) => b.id === block.id)?.id;

/** Lo que hace distinto a un bloque, sin su nombre ni de dónde se copió */
const content = (b: Block) =>
  JSON.stringify([baseOf(b), !!b.fixed, b.delta && [b.delta.p, b.delta.c, b.delta.f], b.when, b.groups.map((g) => [g.type, g.pick, g.options]), b.dishes.map((d) => [d.name, d.items, d.tip, d.minutes])]);

/**
 * Pone el menú de una plantilla en lugar del que tiene el cliente. Sus alimentos y bloques se quedan como están:
 * se usan si son los mismos y, si no, la copia entra con otra clave. Cada día se lleva al objetivo del cliente desde lo que
 * suma de verdad en la plantilla. Donde la plantilla está vacía se queda el menú que ya tenía.
 * `dayOn`: el objetivo del cliente ese día y su diferencia con el plan base (`dayDelta`).
 */
export function applyMenu(custom: CustomDiet, diet: Diet, template: Diet, dayOn: (weekday: number, writtenAsRest: boolean) => { goal: Macros; delta: Macros }): CustomDiet {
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
  template.blocks.filter((b) => template.usesBlock(b.id)).forEach((source) => {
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
    week.flatMap((source, d): [string, PlanDay][] => {
      if (!source.meals.length) return [];
      const { goal, delta } = dayOn(d, source.rest);
      const meals = template.fitMeals(source.meals, goal);
      return [[dayKey(w, d), { rest: source.rest, delta, ...template.dayGoal(source.meals, goal), meals: meals.map((m) => ({ ...m, block: ids.get(m.block) ?? m.block, items: m.items.map((i) => ({ ...i, foods: portions(i.foods) })) })) }]];
    })
  );
  const { cycle: _, ...kept } = custom;
  return structuredClone({
    ...kept,
    ...(template.weeks.length < PLAN.weeks.length && { cycle: template.weeks.length }),
    ...(Object.keys(foods).length && { foods: { ...diet.foods, ...foods } }),
    ...(blocks.length && { blocks: [...diet.blocks, ...blocks] }),
    days: { ...custom.days, ...Object.fromEntries(days) },
  });
}
