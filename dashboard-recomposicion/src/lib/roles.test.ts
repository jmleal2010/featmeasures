// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { canSee } from './roles.ts';

const seen = (path: string) => (['trainer', 'nutritionist', 'both'] as const).map((role) => canSee(role, path));

test('cada perfil ve lo suyo', () => {
  assert.deepEqual(seen('/dashboard/rutinas'), [true, false, true]);
  assert.deepEqual(seen('/dashboard/alimentos/'), [false, true, true]);
  assert.deepEqual(seen('/dashboard/dietas'), [false, true, true]);
  assert.deepEqual(seen('/dashboard/clientes/damian/rutina'), [true, false, true]);
  assert.deepEqual(seen('/dashboard/clientes/damian/plan/'), [false, true, true]);
});

test('lo común lo ven todos, también un cliente que se llame como una sección', () => {
  ['/dashboard', '/dashboard/planes', '/dashboard/clientes', '/dashboard/clientes/rutina', '/dashboard/clientes/plan/progreso'].forEach((path) =>
    assert.deepEqual(seen(path), [true, true, true], path)
  );
});
