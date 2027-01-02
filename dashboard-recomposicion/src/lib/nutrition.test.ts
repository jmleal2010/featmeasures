// npm test
import type { Phase, Profile, Measurement } from 'src/types/progress';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { decide, targets, kcalCheck, limitProposal, MIN_DAILY_KCAL } from './nutrition.ts';

const base = { deficit: 0.25, surplus: 200, proteinPerKg: 2, targetBodyFat: 25, goalLeanMin: 40, goalLeanMax: 45, leanGainPerYear: 1, trainingDays: 6 };
const woman: Profile = { ...base, bmrFormula: 'tenHaaf', sex: 'm', height: 160, age: 45, activity: 1.4 };
const man: Profile = { ...base, sex: 'h', height: 170, age: 60, activity: 1.4 };
const average = (p: Profile, b: { weight: number; adjustment: number }, phase: Phase = 'deficit') => targets(p, b.weight, phase, b.adjustment).average;

test('a quien ya come por debajo del mínimo se le avisa y no se le propone recortar más', () => {
  const current = { weight: 55, adjustment: -600 };
  assert.equal(Math.round(average(woman, current)), 723);
  assert.deepEqual(limitProposal(woman, 'deficit', current, { weight: 54.8, adjustment: -800 }), current);
  const check = kcalCheck(woman, targets(woman, 55, 'deficit', -600));
  assert.ok(check.belowMin && check.belowBmr && check.impossibleDay);
  // Subir sí se propone, aunque siga por debajo
  const up = { weight: 55, adjustment: -300 };
  assert.equal(limitProposal(woman, 'deficit', current, up), up);
});

test('la propuesta se queda en el mínimo: 1.200 la mujer y 1.500 el hombre', () => {
  ([[woman, 60], [man, 75]] as const).forEach(([profile, weight]) => {
    const min = MIN_DAILY_KCAL[profile.sex];
    const current = { weight, adjustment: Math.ceil(min + 80 - average(profile, { weight, adjustment: 0 })) };
    const next = limitProposal(profile, 'deficit', current, { weight, adjustment: current.adjustment - 200 });
    assert.ok(next.adjustment < current.adjustment);
    assert.ok(average(profile, next) >= min && average(profile, next) < min + 1);
    assert.equal(kcalCheck(profile, targets(profile, weight, 'deficit', next.adjustment)).belowMin, false);
  });
});

test('un caso normal no cambia', () => {
  const next = { weight: 86.8, adjustment: -200 };
  const normal: Profile = { ...man, height: 178, age: 31, activity: 1.5, deficit: 0.15 };
  assert.equal(limitProposal(normal, 'deficit', { weight: 88, adjustment: 0 }, next), next);
  const check = kcalCheck(normal, targets(normal, 86.8, 'deficit', -200));
  assert.ok(!check.belowMin && !check.belowBmr && !check.lowDayBelowMin && !check.impossibleDay);
});

test('manda la media: un día de descanso bajo avisa, pero no obliga a confirmar', () => {
  const check = kcalCheck({ ...woman, deficit: 0.15 }, targets({ ...woman, deficit: 0.15 }, 55, 'deficit'));
  assert.deepEqual([check.belowMin, check.lowDayBelowMin], [false, true]);
  // Entrenando a diario no hay día de descanso
  const daily = { ...woman, deficit: 0.15, trainingDays: 7 };
  assert.equal(kcalCheck(daily, targets(daily, 55, 'deficit')).lowDayBelowMin, false);
});

const measure = (date: string, weight: number, waist: number, strength: Measurement['strength'] = 'same'): Measurement => ({ date, weight, waist, neck: 35, strength });
const after = (phase: Phase, weight: number, waist: number, strength: Measurement['strength'] = 'worse') =>
  decide([measure('2025-12-20', 82, 91), measure('2026-01-01', 80, 90), measure('2026-01-15', weight, waist, strength)], phase, '2026-01-01').adjustment;

test('perder fuerza no lleva a subir calorías si ya gana más de la cuenta', () => {
  assert.equal(after('deficit', 82, 93), 0);
  assert.equal(after('deficit', 80.3, 90), 0);
  assert.equal(after('deficit', 79.8, 91), 0);
  assert.equal(after('maintenance', 81, 90), 0);
  assert.equal(after('surplus', 81, 90), 0);
  assert.equal(after('surplus', 80.3, 92), 0);
});

test('en lo demás, la fuerza sigue mandando', () => {
  assert.equal(after('deficit', 79, 89), 200);
  assert.equal(after('deficit', 78, 90.5), 200); // baja demasiado rápido
  assert.equal(after('maintenance', 79, 90), 200);
  assert.equal(after('surplus', 80.3, 90), 200);
  assert.equal(after('deficit', 82, 93, 'same'), -200);
  assert.equal(after('deficit', 79.2, 89, 'same'), 0);
});

test('una oscilación normal del peso no mueve las calorías, y un estancamiento real sí', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const swing = (n: number) => (Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random())).reduce((a, b) => a + b, 0) / n) * 0.7;
  /** Cuántas veces de cada cien propone cambiar, con dos meses de mediciones y perdiendo `pace` kg a la semana */
  const changes = (pace: number, weighIns: number) => {
    let count = 0;
    for (let i = 0; i < 2000; i++) {
      const list = ['2026-01-01', '2026-01-15', '2026-01-29', '2026-02-12'].map((date, k): Measurement => {
        const weight = 80 - pace * 2 * k + swing(weighIns);
        return { ...measure(date, weight, 90 - k * 0.3), weighIns: Array(weighIns).fill(weight) };
      });
      count += Number(decide(list, 'deficit').adjustment !== 0);
    }
    return count / 20;
  };
  [7, 3].forEach((days) => {
    assert.ok(changes(0.36, days) < 10, `va bien, pesándose ${days} días: cambia el ${changes(0.36, days)} %`);
    assert.ok(changes(0, days) > 55, `estancado, pesándose ${days} días: cambia el ${changes(0, days)} %`);
    assert.ok(changes(-0.2, days) > 80, `engordando, pesándose ${days} días: cambia el ${changes(-0.2, days)} %`);
  });
});

test('si no ha seguido la dieta, las calorías no se tocan', () => {
  const list = [measure('2026-01-01', 80, 90), { ...measure('2026-01-15', 82, 93), adherence: 'poor' as const }];
  assert.equal(decide(list, 'deficit').adjustment, 0);
  assert.equal(decide([list[0], { ...list[1], adherence: 'good' }], 'deficit').adjustment, -200);
});
