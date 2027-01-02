// npm test
import './test-alias.ts';

import type { Food, CustomDiet } from 'src/types/plan';
import type { Macros, AppState } from 'src/types/progress';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { menuOf, menuFrom, menuWeek, openMenu, applyMenu, emptyMenu, menuGoals, scaleMenu, filledDays, setMenuDays } = await import('./menus.ts');
const { conflictOf, allergensOf } = await import('./food.ts');
const { PLAN, named, dayKey, dayDelta, trainsOn, createDiet, planDelta, adaptedWeek } = await import('./plan.ts');
const { targets, sumMacros, kcal } = await import('./nutrition.ts');

const person = (weight: number, sex: 'h' | 'm', phase: AppState['phase'], routineDays?: number[]) => {
  const profile = { sex, height: sex === 'h' ? 185 : 163, age: 33, activity: 1.5, trainingDays: routineDays?.length ?? 6, deficit: 0.15, surplus: 250, proteinPerKg: 2, targetBodyFat: 18, goalLeanMin: 60, goalLeanMax: 65, leanGainPerYear: 1 };
  return { state: { profile, routineDays } as unknown as AppState, target: targets(profile, weight, phase) };
};
const big = person(105, 'h', 'surplus');
const small = person(62, 'm', 'deficit', [0, 2, 4]);

const dayOn = ({ state, target }: typeof big) => (day: number, asRest: boolean) => {
  const rest = !trainsOn(state, day);
  return { goal: rest ? target.rest : target.training, delta: dayDelta(target, asRest, rest) };
};

/** Diferencia media con el objetivo de cada día, en kcal y en gramos de proteína */
const gap = ({ state, target }: typeof big, custom?: CustomDiet) => {
  const diet = createDiet(custom);
  const days = diet.weeks.flatMap((_, w) => adaptedWeek(state, target, diet, w)).map((d) => {
    const given = sumMacros(d.meals.map(diet.mealMacros));
    const goal: Macros = d.rest ? target.rest : target.training;
    return [Math.abs(kcal(given) - kcal(goal)), Math.abs(given.p - goal.p)];
  });
  return [0, 1].map((i) => days.reduce((total, d) => total + d[i], 0) / days.length);
};

/** Como al editar en el panel: se guardan las cantidades que se ven, con su objetivo */
function edited({ state, target }: typeof big): CustomDiet {
  const diet = createDiet();
  const days = Object.fromEntries(
    diet.weeks.flatMap((_, w) => adaptedWeek(state, target, diet, w).map((d, i) => [dayKey(w, i), { rest: d.writtenAsRest, delta: d.delta, meals: d.meals }]))
  );
  return { days, blocks: diet.blocks.map((b) => (b.id === 'B3' ? { ...diet.adaptBlock(b, planDelta(target.training)), name: 'Comida de Ana' } : b)) };
}

test('las cantidades salen para el objetivo del nuevo cliente, tan cerca como con el menú base', () => {
  [[big, small], [small, big]].forEach(([from, to]) => {
    const [baseKcal, baseProtein] = gap(to);
    [undefined, edited(from)].forEach((custom) => {
      const [dayKcal, protein] = gap(to, applyMenu({}, createDiet(), createDiet(menuOf(createDiet(custom))), dayOn(to)));
      assert.ok(dayKcal < baseKcal + 60, `${dayKcal} kcal frente a ${baseKcal}`);
      assert.ok(protein < baseProtein + 8, `${protein} g frente a ${baseProtein}`);
    });
  });
});

const food = (name: string, change?: Partial<Food>): Food => ({ name, p: 10, c: 10, f: 10, source: 'Añadido a mano', ...change });

test('no toca lo que el cliente ya tenía y no pisa una clave con otro alimento', () => {
  const from = createDiet({
    foods: { ...PLAN.foods, yog: { ...PLAN.foods.yog, allergens: { contains: ['milk'], traces: [], note: 'A Ana le sienta mal', checked: true } } },
    days: { '0-0': { rest: false, meals: [{ block: 'B1', time: '08:00', items: [{ type: 'P', foods: [['yog', 200], ['hue', 110]] }] }] } },
  });
  const template = menuOf(from);
  assert.ok(!JSON.stringify(template).includes('Ana'));
  assert.equal(template.foods?.yog.allergens?.checked, false); // sin su nota, hay que volver a mirarla

  const own: CustomDiet = { foods: { ...PLAN.foods, hue: food('tofu'), mio: food('mío') }, blocks: [...PLAN.blocks, { ...PLAN.blocks[0], id: 'propio', name: 'Propio', when: 'Merienda' }] };
  const next = applyMenu(own, createDiet(own), createDiet(template), dayOn(small));
  Object.entries(own.foods!).forEach(([key, value]) => assert.deepEqual(next.foods?.[key], value));
  assert.deepEqual(next.blocks?.slice(0, own.blocks!.length), own.blocks);

  const [[yog], [egg]] = next.days!['0-0'].meals[0].items[0].foods;
  assert.equal(yog, 'yog');
  assert.notEqual(egg, 'hue');
  assert.equal(next.foods?.[egg].name, 'huevo');
  // Con otra clave sigue sabiéndose que lleva huevo
  assert.deepEqual(allergensOf(egg, next.foods?.[egg]).contains, ['eggs']);

  // Repetirla no duplica nada
  const again = applyMenu(next, createDiet(next), createDiet(template), dayOn(small));
  assert.deepEqual(again, next);
});

test('sin cambios propios, al aplicarla solo se guardan los días', () => {
  assert.deepEqual(Object.keys(applyMenu({}, createDiet(), createDiet(menuOf(createDiet())), dayOn(small))), ['days']);
});

test('una alergia señala lo que contiene, las trazas y lo que está sin comprobar', () => {
  const avoid = { allergens: ['milk' as const], foods: [{ key: 'k1', name: 'Atún al natural' }] };
  const label = (contains: 'milk'[], traces: 'milk'[], checked: boolean) => food('x', { allergens: { contains, traces, note: '', checked } });
  assert.equal(conflictOf('x', label([], [], true)), null); // nada apuntado
  assert.equal(conflictOf('x', label([], [], true), avoid), null);
  assert.deepEqual(conflictOf('x', label([], [], false), avoid), { contains: [], traces: [], listed: false, unchecked: true });
  assert.deepEqual(conflictOf('x', label([], ['milk'], true), avoid), { contains: [], traces: ['milk'], listed: false, unchecked: false });
  assert.deepEqual(conflictOf('x', label(['milk'], [], true), avoid)?.contains, ['milk']);
  // El mismo alimento con otra clave, o con la misma y otro nombre
  assert.ok(conflictOf('atu', PLAN.foods.atu, avoid)?.listed);
  assert.ok(conflictOf('k1', food('atún rojo'), avoid)?.listed);
  // Una preferencia no obliga a mirar etiquetas
  assert.equal(conflictOf('x', label([], [], false), { ...avoid, allergens: [] }), null);
});

test('cambiar un día de una plantilla no toca los demás y solo guarda lo que usa', () => {
  const before = menuOf(createDiet());
  const general = { foods: { ...PLAN.foods, nuevo: food('tempeh') }, blocks: [] };
  const open = openMenu(before, general);
  const [day] = menuWeek(open, 0);
  const meals = [{ ...day.meals[0], items: [{ type: 'P' as const, foods: [['nuevo', 150]] as [string, number][] }] }];
  const after = setMenuDays(before, open, { '0-0': { ...day, meals } });
  assert.deepEqual(after.days?.['0-0'].meals, meals);
  assert.deepEqual({ ...after.days, '0-0': null }, { ...before.days, '0-0': null });
  assert.ok(after.foods?.nuevo && !before.foods?.nuevo);
  assert.deepEqual(menuWeek(createDiet(after), 0)[0].meals, meals); // con las mismas cantidades al volver a abrirla
});

test('las comidas guardadas con el nombre de antes se leen con el nuevo, y las que tienen nombre propio no cambian', () => {
  const rename = (name: string) => named({ ...PLAN.blocks[0], name }).name;
  assert.deepEqual(['Bloque 1', 'Bloque extra', 'Bloque 3 (copia)', 'Bloque de Ana', 'Bloque 12'].map(rename), ['Comida 1', 'Comida extra', 'Comida 3 (copia)', 'Bloque de Ana', 'Bloque 12']);
});

/** Una plantilla con todo multiplicado, como si se hubiera escrito a mano para otras kcal */
const written = (factor: number) => {
  const diet = createDiet();
  return createDiet(menuFrom(diet, diet.weeks.map((week) => week.map((d) => ({ rest: d.rest, meals: diet.scaleMeals(d.meals, factor) })))));
};

test('el cliente recibe sus kcal tenga las que tenga la plantilla', () => {
  [0.6, 0.8, 1, 1.3, 1.6].forEach((factor) =>
    [big, small].forEach((who) => {
      const [dayKcal, protein] = gap(who, applyMenu({}, createDiet(), written(factor), dayOn(who)));
      assert.ok(dayKcal < 60, `x${factor}: se separa ${dayKcal} kcal al día`);
      assert.ok(protein < 8, `x${factor}: se separa ${protein} g de proteína`);
    })
  );
});

test('desde cero: los días vacíos no tocan el menú del cliente', () => {
  const empty = emptyMenu();
  assert.equal(menuGoals(createDiet(empty)), undefined);
  const general = { foods: PLAN.foods, blocks: PLAN.blocks };
  const open = openMenu(empty, general);
  const meals = PLAN.weeks[0][0].meals.slice(0, 2); // solo dos comidas
  const template = createDiet(setMenuDays(empty, open, { '0-0': { rest: false, meals } }));
  assert.equal(filledDays(template).length, 1);
  const own: CustomDiet = { days: { '1-1': PLAN.weeks[2][2] } };
  const next = applyMenu(own, createDiet(own), template, dayOn(small));
  assert.deepEqual(Object.keys(next.days!).sort(), ['0-0', '1-1']);
  assert.deepEqual(next.days!['1-1'], own.days!['1-1']);
  assert.equal(next.blocks, undefined); // no arrastra comidas que no usa
  const day = adaptedWeek(small.state, small.target, createDiet(next), 0)[0];
  const given = kcal(sumMacros(day.meals.map(createDiet(next).mealMacros)));
  assert.ok(Math.abs(given - kcal(small.target.training)) < 60, `${given} kcal`);
  assert.doesNotThrow(() => openMenu(empty, { foods: {}, blocks: [] }).blocks[0].id);
});

test('otra con más o menos kcal mantiene la proporción de los macros', () => {
  const diet = written(1);
  const menu = { id: 'x', name: 'x', diet: menuFrom(diet, diet.weeks.map((_, w) => menuWeek(diet, w))), goals: menuGoals(diet) };
  const share = (m: Macros) => [m.p * 4, m.c * 4, m.f * 9].map((v) => v / kcal(m));
  const mean = (custom: CustomDiet) => { const d = createDiet(custom); const g = filledDays(d).map((x) => sumMacros(x.meals.map(d.mealMacros))); const t = sumMacros(g); return { p: t.p / g.length, c: t.c / g.length, f: t.f / g.length }; };
  [1800, 2200, 3200].forEach((goal) => {
    const next = scaleMenu(menu, goal);
    assert.ok(Math.abs(kcal(mean(next.diet)) - goal) < 25, `${kcal(mean(next.diet))} en vez de ${goal}`);
    share(mean(next.diet)).forEach((v, i) => assert.ok(Math.abs(v - share(mean(menu.diet))[i]) < 0.02));
    assert.ok(Math.abs((6 * kcal(next.goals!.training) + kcal(next.goals!.rest)) / 7 - goal) < 1); // descansa los domingos
  });
});

test('los macros de una comida: la media de cada grupo por las opciones que se eligen', async () => {
  const { blockMacros, newBlock } = await import('./blocks.ts');
  const diet = createDiet();
  const option = (grams: number): [string, number][] => [['pol', grams]];
  const block = { ...newBlock(), groups: [{ type: 'P' as const, pick: 2, options: [option(100), option(200), []] }, { type: 'H' as const, pick: 1, options: [] }] };
  assert.ok(Math.abs(blockMacros(block, diet).p - diet.portionMacros(option(300)).p) < 1e-9);
});
