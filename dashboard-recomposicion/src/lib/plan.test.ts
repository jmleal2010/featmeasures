// npm test
import './test-alias.ts';

import type { PlanDay, CustomDiet } from 'src/types/plan';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { PLAN, dayKey, dayMeals, createDiet, planDelta } = await import('./plan.ts');
const { kcal, sumMacros } = await import('./nutrition.ts');
const { menuOf, applyMenu } = await import('./menus.ts');

const at = (factor: number) => ({ training: { p: 180 * factor, c: 280 * factor, f: 70 * factor }, rest: { p: 180 * factor, c: 230 * factor, f: 70 * factor } });
const diet = createDiet();
const total = (day: PlanDay, target: ReturnType<typeof at>) => kcal(sumMacros(dayMeals(diet, target, day, false).map(diet.mealMacros)));

test('un día con dos o cinco comidas principales cambia lo mismo que su objetivo', () => {
  const mains = PLAN.weeks[0][0].meals.filter((m) => 'goal' in diet.dayGoal([m], at(1).training)).slice(0, 3);
  [[mains[0], mains[1]], [...mains, mains[0], mains[1]]].forEach((source) => {
    const meals = diet.fitMeals(source, at(1).training);
    const day: PlanDay = { rest: false, meals, delta: planDelta(at(1).training), ...diet.dayGoal(meals, at(1).training) };
    assert.ok(day.goal);
    assert.equal(dayMeals(diet, at(1), day, false), meals); // con el mismo objetivo, ni un gramo distinto
    const change = total(day, at(0.85)) - total(day, at(1));
    const wanted = kcal(at(0.85).training) - kcal(at(1).training);
    assert.ok(Math.abs(change - wanted) < 60, `${source.length} comidas: ${change} en vez de ${wanted}`);
  });
});

test('los días ya guardados y los de tres comidas siguen como estaban', () => {
  const day = PLAN.weeks[0][0];
  const delta = planDelta(at(1).training);
  assert.deepEqual(dayMeals(diet, at(1), day, false), diet.adaptMeals(day.meals, delta, day.delta));
});

test('un menú más corto no borra las semanas que no usa', () => {
  const custom: CustomDiet = { days: { '4-0': { rest: false, meals: PLAN.weeks[4][0].meals.slice(0, 1) } }, cycle: 2 };
  assert.equal(createDiet(custom).weeks.length, 2);
  assert.equal(createDiet({ days: custom.days }).weeks[4][0].meals.length, 1);
  const copy = menuOf(createDiet(custom));
  assert.equal(copy.cycle, 2);
  assert.ok(!copy.days![dayKey(4, 0)]);
  const on = () => ({ goal: at(1).training, delta: planDelta(at(1).training) });
  assert.equal(applyMenu({}, diet, createDiet(copy), on).cycle, 2);
  assert.ok(!('cycle' in applyMenu(custom, createDiet(custom), createDiet(menuOf(diet)), on)));
});
