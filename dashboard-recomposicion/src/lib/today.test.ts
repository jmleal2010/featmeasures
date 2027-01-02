// npm test
import './test-alias.ts';

import type { CoachState } from 'src/types/coach';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { todayTasks } = await import('./today.ts');

const measured = (date: string) => ({ date, weight: 80, waist: 90, neck: 40, strength: 'same' });
const client = (id: string, date: string, extra = {}) => ({
  id, name: id, status: 'active', createdAt: '2026-01-01',
  state: { profile: { sex: 'h', height: 180, age: 30 }, phase: 'deficit', phaseStart: '2026-10-01', planStart: '2026-10-05', adjustment: 0, appliedDecisions: [], measurements: [measured(date)] },
  ...extra,
});

test('para hoy: solo lo que toca, y los cobros al final', () => {
  const state = {
    clients: [
      client('al-dia', '2027-01-01'),
      client('tarde', '2026-12-10'),
      client('acaba', '2027-01-01', { plan: { planId: 'p', name: 'Plan', start: '2026-10-12', weeks: 12 } }),
      client('baja', '2026-06-01', { status: 'inactive' }),
    ],
    plans: [],
    payments: [
      { id: '1', clientId: 'al-dia', date: '2026-12-01', amount: 50 },
      { id: '2', clientId: 'al-dia', date: '2026-11-01', amount: 50 },
      { id: '3', clientId: 'tarde', date: '2026-12-01', amount: 50, paidAt: '2026-12-02' },
    ],
  } as unknown as CoachState;
  const tasks = todayTasks(state, true, '2027-01-02').filter((t) => t.kind !== 'review');
  assert.deepEqual(tasks.map((t) => [t.kind, t.client.id]), [['measurement', 'tarde'], ['plan', 'acaba'], ['payment', 'al-dia']]);
  assert.match(tasks[2].text, /100/);
});
