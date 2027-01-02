import type { Macros, AppState } from 'src/types/progress';
import type { Meal, Block, PlanDay, PlanData, MealItem, GroupType, CustomDiet, FoodPortion } from 'src/types/plan';

import data from 'src/data/plan.json';

import { num } from './format';
import { kcal, sumMacros } from './nutrition';

export const PLAN = data as unknown as PlanData;

export const GROUPS: Record<GroupType, { label: string; color: string }> = {
  P: { label: 'Proteína', color: '#F2C400' },
  V: { label: 'Verdura', color: '#6BB536' },
  H: { label: 'Carbohidrato', color: '#E5392F' },
  F: { label: 'Fruta', color: '#F58A00' },
  G: { label: 'Grasa', color: '#1B9DE0' },
};

// ----------------------------------------------------------------------
// Cantidades según el peso y la fase

/** Macros de un día de entreno con los que se escribieron los bloques (108 kg, definición). */
export const BASE_MACROS: Macros = { p: 216, c: 299.2, f: 78.84 };
export const NO_DELTA: Macros = { p: 0, c: 0, f: 0 };

/** Diferencia entre el objetivo del día de entreno y el plan base. */
export const planDelta = (training: Macros): Macros => ({
  p: training.p - BASE_MACROS.p,
  c: training.c - BASE_MACROS.c,
  f: training.f - BASE_MACROS.f,
});

export const trainingDaysOf = (state: AppState) => state.routineDays ?? [0, 1, 2, 3, 4, 5];

export const trainsOn = (state: AppState, weekday: number) => trainingDaysOf(state).includes(weekday);

/** Reparto habitual para un número de sesiones por semana. */
export const routineDaysFor = (count: number) =>
  ({ 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 7: [0, 1, 2, 3, 4, 5, 6] })[count] ?? [0, 1, 2, 3, 4, 5];

/**
 * Diferencia con la que se adapta un día. El menú escrito como descanso (el del domingo) ya lleva
 * menos hidratos: solo cambia si se usa en un día de entreno, y al revés.
 */
export function dayDelta(target: { training: Macros; rest: Macros }, writtenAsRest: boolean, rest: boolean): Macros {
  const { training } = target;
  if (writtenAsRest === rest) return planDelta(training);
  if (rest) return planDelta(target.rest);
  return planDelta({
    p: 2 * training.p - target.rest.p,
    c: 2 * training.c - target.rest.c,
    f: 2 * training.f - target.rest.f,
  });
}

export const dayKey = (week: number, day: number) => `${week}-${day}`;

const MAIN_MEALS = 3; // los extras no cambian: todo se reparte entre las 3 comidas
const MIN_OIL = 5;
export const EGG_GRAMS = 55;
export const isLegume = (key: string) => key === 'len' || key === 'gar';
const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
// Para la grasa: panes y avena subirían mucho la media
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const round = (key: string, grams: number) => {
  const step = key === 'ace' ? 1 : 5;
  return Math.round(grams / step) * step;
};

const macrosOf = (foods: PlanData['foods'], portions: FoodPortion[]): Macros =>
  sumMacros(
    portions.map(([key, grams]) => {
      const food = foods[key];
      return { p: (food.p * grams) / 100, c: (food.c * grams) / 100, f: (food.f * grams) / 100 };
    })
  );

const minus = (a: Macros, b: Macros): Macros => ({ p: a.p - b.p, c: a.c - b.c, f: a.f - b.f });

/**
 * Lo mismo para un bloque creado desde cero: la referencia son sus propias cantidades,
 * así que `delta` es la diferencia con la que se escribieron.
 */
function ownFactors(block: Block, foods: PlanData['foods'], delta: Macros) {
  const group = (type: GroupType) => {
    const found = block.groups.find((g) => g.type === type);
    return { pick: found?.pick ?? 1, options: found?.options.filter((o) => o.length) ?? [] };
  };
  const [protein, starch, fats] = [group('P'), group('H'), group('G')];
  const total = ({ pick, options }: ReturnType<typeof group>, macro: 'p' | 'c') =>
    options.length ? pick * average(options.map((o) => macrosOf(foods, o)[macro])) : 0;
  // En cada opción, el alimento que más carbohidrato aporta
  const mover = starch.options
    .map((o) => foods[o.reduce((a, b) => (foods[b[0]].c * b[1] > foods[a[0]].c * a[1] ? b : a))[0]])
    .filter((food) => food.c >= 1);
  const starchBase = mover.length ? total(starch, 'c') : 0;
  const dc = starchBase >= 1 ? delta.c / MAIN_MEALS : 0;
  const proteinBase = total(protein, 'p');
  const dp = delta.p / MAIN_MEALS - (dc && dc * average(mover.map((food) => food.p / food.c)));
  const fat = delta.f / MAIN_MEALS - (dc && dc * median(mover.map((food) => food.f / food.c)));
  return {
    protein: proteinBase >= 1 ? clamp(1 + dp / proteinBase, 0.7, 2) : 1,
    starch: starchBase >= 1 ? clamp(1 + dc / starchBase, 0.25, 4) : 1,
    // Con un grupo de grasa, el cambio va ahí y no también al aceite de la proteína
    fat: fat / fats.pick,
    oil: fats.options.length ? 0 : fat,
  };
}

/** Cuánto se multiplica cada grupo de un bloque del plan base. Sale siempre del original, aunque el cliente lo haya cambiado. */
function planFactors(block: Block, delta: Macros) {
  const options = (type: GroupType) => block.groups.find((g) => g.type === type)?.options ?? [];
  const starches = options('H');
  if (!starches.length) return null; // bloque extra

  const dc = delta.c / MAIN_MEALS;
  // El carbohidrato también trae proteína y grasa: se descuentan de sus grupos
  const mover = starches.map((foods) => PLAN.foods[foods[foods.length - 1][0]]);
  const picks = block.groups.find((g) => g.type === 'P')!.pick;
  const proteinBase = picks * average(options('P').map((o) => macrosOf(PLAN.foods, o).p));
  const dp = delta.p / MAIN_MEALS - dc * average(mover.map((food) => food.p / food.c));
  const starchBase = average(starches.map((o) => macrosOf(PLAN.foods, o).c));

  const fat = delta.f / MAIN_MEALS - dc * median(mover.map((food) => food.f / food.c));
  return {
    protein: clamp(1 + dp / proteinBase, 0.7, 2),
    starch: clamp(1 + dc / starchBase, 0.25, 4),
    fat,
    oil: fat,
  };
}

// Grupo de cada alimento del plan base. El aceite sale también dentro de la proteína: suelto es grasa
const BASE_GROUPS: Record<string, GroupType> = {};
PLAN.blocks.forEach((b) =>
  b.groups.forEach((g) =>
    g.options.flat().forEach(([key]) => {
      if (g.type === 'G' || !BASE_GROUPS[key]) BASE_GROUPS[key] = g.type;
    })
  )
);

const sameFoods = (option: FoodPortion[], items: FoodPortion[]) =>
  option.every(([key, grams]) => items.some((i) => i[0] === key && i[1] === grams));

// ----------------------------------------------------------------------

/** Las comidas se llamaban «Bloque 3». En lo ya guardado solo cambia cómo se lee; las que tienen nombre propio se quedan igual. */
export const named = <T extends Block>(block: T): T =>
  /^Bloque (\d|extra)( \(.+\))?$/.test(block.name) ? { ...block, name: block.name.replace('Bloque', 'Comida') } : block;

export type Diet = ReturnType<typeof createDiet>;

/** Comida de un cliente: el plan base con sus cambios encima. */
export function createDiet(custom?: CustomDiet) {
  const foods = custom?.foods ?? PLAN.foods;
  const blocks = custom?.blocks?.map(named) ?? PLAN.blocks;
  const everyWeek: PlanDay[][] = PLAN.weeks.map((week, w) => week.map((day, d) => custom?.days?.[dayKey(w, d)] ?? day));
  const weeks = everyWeek.slice(0, custom?.cycle ?? everyWeek.length);

  const findBlock = (id: string): Block => blocks.find((b) => b.id === id) ?? blocks[0];
  const blockName = (id: string) => findBlock(id).name;
  const groupOf = (key: string): GroupType => foods[key]?.group ?? BASE_GROUPS[key] ?? 'P';

  const portionMacros = (portions: FoodPortion[]) => macrosOf(foods, portions);
  const mealMacros = (meal: Meal) => sumMacros(meal.items.map((i) => portionMacros(i.foods)));

  const portionLabel = ([key, grams]: FoodPortion) => {
    if (key === 'hue') {
      const eggs = Math.round(grams / EGG_GRAMS);
      return `${eggs} huevo${eggs === 1 ? '' : 's'}`;
    }
    return `${num(grams)} g ${foods[key].name}`;
  };
  const itemLabel = (item: MealItem) =>
    item.label ? `${num(item.foods[0][1])} g ${item.label}` : item.foods.map(portionLabel).join(' + ');

  function blockFactors(blockId: string, delta: Macros) {
    const own = blocks.find((b) => b.id === blockId);
    if (own?.fixed) return null;
    const base = PLAN.blocks.find((b) => b.id === (own?.base ?? blockId));
    if (base) return planFactors(base, delta);
    return own ? ownFactors(own, foods, minus(delta, own.delta ?? NO_DELTA)) : null;
  }

  /**
   * Reescala una opción de un bloque. La verdura, la fruta y los huevos enteros no cambian.
   * `written` es la diferencia con la que se escribieron: si no ha cambiado, se respetan tal cual.
   */
  function adaptPortion(blockId: string, type: GroupType, portions: FoodPortion[], delta: Macros, written: Macros = NO_DELTA): FoodPortion[] {
    if (type === 'V' || type === 'F' || (delta.p === written.p && delta.c === written.c && delta.f === written.f)) return portions;
    const now = blockFactors(blockId, delta);
    const before = blockFactors(blockId, written);
    if (!now || !before) return portions;
    const fat = now.fat - before.fat;
    const oil = now.oil - before.oil;

    if (type === 'G') {
      const base = portionMacros(portions).f;
      if (base < 1) return portions;
      const factor = clamp(1 + fat / base, 0.4, 2.5);
      return portions.map(([key, grams]) => [key, round(key, grams * factor)]);
    }

    // Primero cuenta lo que no se toca (huevos, legumbre) y el resto completa el objetivo
    const macro = type === 'P' ? 'p' : 'c';
    const factor = type === 'P' ? now.protein / before.protein : now.starch / before.starch;
    const isFixed = (key: string) => (type === 'P' ? key === 'hue' : isLegume(key));
    const goal = portionMacros(portions)[macro] * factor;
    const fixed = portionMacros(portions.filter(([key]) => isFixed(key)))[macro];
    const movable = portionMacros(portions.filter(([key]) => !isFixed(key)))[macro];
    const rest = movable ? Math.max(0, goal - fixed) / movable : 0;
    const fixedScale = type === 'H' && fixed > goal ? goal / fixed : 1;

    return portions
      .map(([key, grams]): FoodPortion => {
        if (type === 'P' && key === 'ace') return [key, Math.max(MIN_OIL, round(key, grams + oil))];
        return isFixed(key) ? [key, key === 'hue' ? grams : round(key, grams * fixedScale)] : [key, round(key, grams * rest)];
      })
      .filter(([, grams]) => grams > 0);
  }

  const adaptMeals = (meals: Meal[], delta: Macros, written?: Macros): Meal[] =>
    meals.map((meal) => ({
      ...meal,
      items: meal.items
        .map((item) => ({ ...item, foods: adaptPortion(meal.block, item.type, item.foods, delta, written) }))
        .filter((item) => item.foods.length > 0),
    }));

  /** Todo por igual: se mantiene la proporción de macros y de alimentos */
  const scaleMeals = (meals: Meal[], factor: number): Meal[] =>
    meals.map((meal) => ({
      ...meal,
      items: meal.items.map((item) => ({
        ...item,
        foods: item.foods.map(([key, grams]): FoodPortion => [key, key === 'hue' ? Math.max(1, Math.round((grams * factor) / EGG_GRAMS)) * EGG_GRAMS : Math.max(key === 'ace' ? 1 : 5, round(key, grams * factor))]),
      })),
    }));

  /** Los gramos de un alimento de la comida al multiplicar su proteína, sus hidratos y su grasa */
  function fitPortion({ type, foods: portions }: MealItem, factor: Macros): FoodPortion[] {
    if (type === 'V' || type === 'F') return portions;
    if (type === 'G') return portions.map(([key, grams]) => [key, grams * factor.f]);
    const macro = type === 'P' ? 'p' : 'c';
    const isOil = (key: string) => type === 'P' && key === 'ace';
    // Los huevos van por unidades y la legumbre no crece: el resto completa lo que falte
    const isFixed = (key: string) => (type === 'P' ? key === 'hue' : isLegume(key));
    const fixed = portionMacros(portions.filter(([key]) => isFixed(key)))[macro];
    const movable = portionMacros(portions.filter(([key]) => !isFixed(key) && !isOil(key)))[macro];
    const goal = (fixed + movable) * factor[macro];
    const fixedScale = type === 'H' && fixed > goal ? goal / fixed : 1;
    const scale = movable ? Math.max(0, goal - fixed) / movable : 0;
    const next = portions.map(([key, grams]): FoodPortion => [key, grams * (isOil(key) ? factor.f : isFixed(key) ? fixedScale : scale)]);
    // Una legumbre sola se completa con arroz
    return type === 'H' && !movable && goal > fixed && foods.arr ? [...next, ['arr', ((goal - fixed) / foods.arr.c) * 100]] : next;
  }

  /**
   * Lleva un día a otro objetivo, tuviera las kcal que tuviera. Cambian a la vez todas las comidas principales;
   * la verdura, la fruta y los extras se quedan como están. Si el salto es muy grande, lo que pasa de ahí lo pone todo el día
   * por igual: si no, quedarían extras enormes junto a un plato principal mínimo.
   */
  function fitMeals(source: Meal[], goal: Macros): Meal[] {
    const ratio = kcal(goal) / (kcal(sumMacros(source.map(mealMacros))) || 1);
    const excess = ratio / clamp(ratio, 0.75, 1.35);
    const meals = excess === 1 ? source : scaleMeals(source, excess);
    const isMain = meals.map((m) => blockFactors(m.block, NO_DELTA) !== null);
    const all = !isMain.some(Boolean);
    const at = (factor: Macros) =>
      meals.map((meal, i) => (all || isMain[i] ? { ...meal, items: meal.items.map((item) => ({ ...item, foods: fitPortion(item, factor) })) } : meal));
    const factor: Macros = { p: 1, c: 1, f: 1 };
    // Cada alimento lleva algo de todo: se afina un macro tras otro hasta que cuadran los tres
    for (let turn = 0; turn < 4; turn++) {
      (['p', 'c', 'f'] as const).forEach((macro) => {
        let [low, high] = [0.1, 5];
        for (let step = 0; step < 14; step++) {
          factor[macro] = (low + high) / 2;
          if (sumMacros(at(factor).map(mealMacros))[macro] < goal[macro]) low = factor[macro];
          else high = factor[macro];
        }
      });
    }
    return at(factor).map((meal, i) => (!all && !isMain[i] ? meal : {
      ...meal,
      items: meal.items
        .map((item) => ({ ...item, foods: item.foods.map(([key, grams]): FoodPortion => [key, key === 'hue' ? grams : Math.max(key === 'ace' ? MIN_OIL : 0, round(key, grams))]).filter(([, grams]) => grams > 0) }))
        .filter((item) => item.foods.length > 0),
    }));
  }

  const mainMeals = (meals: Meal[]) => meals.filter((m) => blockFactors(m.block, NO_DELTA) !== null).length;

  /** Lo que hay que guardar de un día además de sus comidas, para que siga a su objetivo tenga las que tenga */
  const dayGoal = (meals: Meal[], { p, c, f }: Macros): Pick<PlanDay, 'goal'> => (mainMeals(meals) === MAIN_MEALS ? {} : { goal: { p, c, f } });

  /** Separa un plato en las opciones de su bloque. */
  function dishParts(block: Block, items: FoodPortion[]) {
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
    // Lo escrito a mano no coincide con ninguna opción: se reparte por grupo de alimento
    if (block.delta) {
      (Object.keys(GROUPS) as GroupType[]).forEach((type) => {
        const loose = left.filter(([key]) => groupOf(key) === type);
        if (loose.length) parts.push({ type, foods: loose });
      });
    }
    return parts;
  }

  /** Plato con las cantidades adaptadas, en el orden original. */
  function adaptDish(block: Block, items: FoodPortion[], delta: Macros): FoodPortion[] {
    const adapted = new Map(
      dishParts(block, items).flatMap((p) => {
        const next = new Map(adaptPortion(block.id, p.type, p.foods, delta, block.delta));
        return p.foods.map(([key]) => [key, next.get(key) ?? 0] as const);
      })
    );
    return items
      .map(([key, grams]): FoodPortion => [key, adapted.get(key) ?? grams])
      .filter(([, grams]) => grams > 0);
  }

  /** Bloque entero con las cantidades de hoy. Es también el punto de partida al editarlo. */
  const adaptBlock = (block: Block, delta: Macros): Block => ({
    ...block,
    delta,
    groups: block.groups.map((g) => ({ ...g, options: g.options.map((o) => adaptPortion(block.id, g.type, o, delta, block.delta)) })),
    dishes: block.dishes.map((d) => ({ ...d, items: adaptDish(block, d.items, delta) })),
  });

  /** Primer plato de cada bloque, como ejemplo para la calculadora. */
  const exampleDish = (blockId: string, delta: Macros) => {
    const block = findBlock(blockId);
    return block.dishes.length ? adaptDish(block, block.dishes[0].items, delta) : [];
  };

  function shoppingList(days: Meal[][]) {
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
        name: foods[key].name.charAt(0).toUpperCase() + foods[key].name.slice(1),
        amount:
          key === 'hue'
            ? `${Math.round(grams / EGG_GRAMS)} ud.`
            : grams >= 1000
              ? `${num(grams / 1000, 1)} kg`
              : `${num(grams)} g`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  /** Dónde se usa un alimento, para no borrarlo si hace falta */
  const usesFood = (key: string) => {
    const has = (portions: FoodPortion[]) => portions.some((p) => p[0] === key);
    return (
      blocks.some((b) => b.dishes.some((d) => has(d.items)) || b.groups.some((g) => g.options.some(has))) ||
      everyWeek.flat().some((d) => d.meals.some((m) => m.items.some((i) => has(i.foods))))
    );
  };
  const usesBlock = (id: string) => everyWeek.flat().some((d) => d.meals.some((m) => m.block === id));

  return {
    foods, blocks, weeks, dayGoal, groupOf, blockName, portionMacros, mealMacros, portionLabel, itemLabel,
    adaptPortion, adaptMeals, fitMeals, scaleMeals, adaptDish, adaptBlock, exampleDish, shoppingList, usesFood, usesBlock,
  };
}

/** Las comidas de un día con las cantidades del objetivo de ahora */
export function dayMeals(diet: Diet, target: { training: Macros; rest: Macros }, day: PlanDay, rest: boolean): Meal[] {
  const written = day.goal;
  if (!written) return diet.adaptMeals(day.meals, dayDelta(target, day.rest, rest), day.delta);
  const goal = rest ? target.rest : target.training;
  const change = minus(goal, written);
  if ([change.p, change.c, change.f].every((v) => Math.abs(v) < 0.01)) return day.meals;
  // Desde lo que suma y no desde el objetivo: si el profesional lo dejó por encima o por debajo, se respeta
  const now = sumMacros(day.meals.map(diet.mealMacros));
  const next = (key: keyof Macros) => Math.max(now[key] * 0.3, now[key] + change[key]);
  return diet.fitMeals(day.meals, { p: next('p'), c: next('c'), f: next('f') });
}

/** Una semana del menú con las cantidades de cada día, según se entrene o se descanse. */
export const adaptedWeek = (state: AppState, target: { training: Macros; rest: Macros }, diet: Diet, week: number) =>
  diet.weeks[week].map((d, i) => {
    const rest = !trainsOn(state, i);
    const delta = dayDelta(target, d.rest, rest);
    return { rest, delta, writtenAsRest: d.rest, meals: dayMeals(diet, target, d, rest) };
  });
