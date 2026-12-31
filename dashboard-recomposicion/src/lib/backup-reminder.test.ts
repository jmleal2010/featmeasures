// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { backupDue, STORAGE_LIMIT, storagePercent, parseBackupInfo } from './backup-reminder.ts';

const DAY = 86400000;
const NOW = 1000 * DAY;
const example = [{ id: 'damian' }];
const real = [...example, { id: 'ana' }];

test('el recordatorio sale con clientes de verdad y sin copia reciente', () => {
  assert.equal(backupDue([], {}, NOW), false);
  assert.equal(backupDue(example, {}, NOW), false);
  assert.equal(backupDue(real, {}, NOW), true);
  assert.equal(backupDue(real, { last: NOW - 7 * DAY }, NOW), false);
  assert.equal(backupDue(real, { last: NOW - 7 * DAY - 1 }, NOW), true);
});

test('«Ahora no» lo calla tres días', () => {
  assert.equal(backupDue(real, { snoozed: NOW - 2 * DAY }, NOW), false);
  assert.equal(backupDue(real, { snoozed: NOW - 4 * DAY }, NOW), true);
});

test('un apunte estropeado no rompe nada', () => {
  [null, '', 'null', 'x', '{"last":"ayer"}'].forEach((raw) => assert.equal(parseBackupInfo(raw).last, undefined));
  assert.equal(parseBackupInfo('{"last":5}').last, 5);
});

test('el espacio cuenta claves y valores', () => {
  assert.equal(storagePercent({}), 0);
  assert.equal(storagePercent({ a: 'x'.repeat(STORAGE_LIMIT / 2 - 1) }), 50);
});
