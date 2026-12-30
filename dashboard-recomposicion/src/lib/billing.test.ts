// npm test
import type { Client, Payment, CoachState, Subscription } from 'src/types/coach';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { accounts, addCharge, nextCharge, chargeDates, incomeOfMonth } from './billing.ts';

const PLAN: Subscription = { planId: 'mes', name: 'Mensual', price: 50, recurrence: 1, weeks: 24, start: '2026-01-31' };
const client = (plan: Partial<Subscription> = {}, status: Client['status'] = 'active') => ({ id: 'ana', status, plan: { ...PLAN, ...plan } }) as Client;
const charge = (date: string, paidAt: string | null = null, planId: string | undefined = 'mes') => ({ id: date, clientId: 'ana', planId, concept: '', amount: 50, date, paidAt }) as Payment;
const coach = (c: Client, payments: Payment[]) => ({ clients: [c], payments }) as CoachState;
const FIRST = charge('2026-01-31', '2026-02-01');
const next = (c: Client, payments: Payment[], today: string) => {
  const result = nextCharge(c, payments, today);
  return result && [result.date, result.due];
};

test('poner en pausa no cambia ni lo cobrado ni lo que se debe', () => {
  const payments = [FIRST, charge('2026-02-28', '2026-03-02'), charge('2026-03-31'), charge('2026-04-28')];
  const { inactiveDebt, ...active } = accounts(coach(client(), payments), '2026-04-30');
  const { inactiveDebt: owed, ...paused } = accounts(coach(client({}, 'paused'), payments), '2026-04-30');
  assert.deepEqual(active, { billed: 200, paid: 100, pending: 50, overdue: 50 });
  assert.deepEqual(paused, active);
  assert.equal(active.paid + active.pending + active.overdue, active.billed);
  assert.deepEqual([inactiveDebt.length, owed.length], [0, 2]);
});

test('cada cobro cuenta en el mes en que se pagó', () => {
  const payments = [FIRST, charge('2026-02-28', '2026-03-02'), charge('2026-03-31')];
  assert.deepEqual(['2026-01', '2026-02', '2026-03'].map((m) => incomeOfMonth(payments, m)), [0, 50, 50]);
});

test('a fin de mes se ajusta al último día y luego vuelve al 31', () => {
  assert.deepEqual(chargeDates(PLAN), ['2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31', '2026-06-30']);
  assert.deepEqual(chargeDates({ ...PLAN, start: '2028-01-31', weeks: 8 }), ['2028-02-29']);
  assert.deepEqual(chargeDates({ ...PLAN, recurrence: 3 }), ['2026-04-30']);
  assert.deepEqual(chargeDates({ ...PLAN, recurrence: 12, weeks: 104 }), ['2027-01-31']);
});

test('avisa del siguiente y solo toca al llegar su fecha', () => {
  assert.deepEqual(next(client(), [FIRST], '2026-02-27'), ['2026-02-28', false]);
  assert.deepEqual(next(client(), [FIRST], '2026-02-28'), ['2026-02-28', true]);
  // Un cobro suelto no es del plan
  assert.deepEqual(next(client(), [FIRST, { ...charge('2026-02-28'), planId: undefined }], '2026-03-01'), ['2026-02-28', true]);
});

test('con varios meses sin anotar ofrece uno solo, el último que ha llegado', () => {
  assert.deepEqual(next(client(), [FIRST], '2026-05-10'), ['2026-04-30', true]);
});

test('sin próximo cobro: pago único, gratis, plan terminado, sin plan o cliente no activo', () => {
  assert.equal(next(client({ recurrence: 0 }), [FIRST], '2026-03-01'), null);
  assert.equal(next(client({ price: 0 }), [], '2026-03-01'), null);
  assert.equal(next(client({ weeks: 4 }), [FIRST], '2026-02-10'), null); // termina antes del segundo
  assert.equal(next(client(), [FIRST], '2026-07-18'), null);
  assert.equal(next({ ...client(), plan: null }, [FIRST], '2026-03-01'), null);
  assert.equal(next(client({}, 'paused'), [FIRST], '2026-03-01'), null);
});

test('anotarlo dos veces no lo duplica, ni se puede adelantar', () => {
  const once = addCharge(coach(client(), [FIRST]), 'ana', '2026-02-28', '2026-03-01');
  assert.deepEqual({ ...once.payments[1], id: '' }, { id: '', clientId: 'ana', planId: 'mes', concept: 'Plan Mensual', amount: 50, date: '2026-02-28', paidAt: null });
  assert.equal(addCharge(once, 'ana', '2026-02-28', '2026-03-01'), once);
  assert.equal(addCharge(once, 'ana', '2026-03-31', '2026-03-01'), once);
  assert.deepEqual(next(client(), once.payments, '2026-03-01'), ['2026-03-31', false]);
});
