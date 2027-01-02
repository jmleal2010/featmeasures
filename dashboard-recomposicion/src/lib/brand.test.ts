// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { getContrastRatio } from '@mui/material/styles';

import { LOGO_FORMAT, readableColor } from './brand.ts';

test('un color que ya se lee no cambia, y uno claro se oscurece hasta leerse', () => {
  assert.equal(readableColor('#1c252e'), '#1c252e');
  ['#ffffff', '#ffee00', '#00ff88', '#ffb6c1', '#777777'].forEach((color) => {
    assert.notEqual(readableColor(color), color);
    assert.ok(getContrastRatio(readableColor(color), '#fff') >= 4.5, color);
  });
});

test('el logo solo puede ser PNG o JPG', () => {
  assert.ok(LOGO_FORMAT.test('data:image/png;base64,iVBORw0KGgo='));
  assert.ok(!LOGO_FORMAT.test('data:image/svg+xml;base64,PHN2Zz4='));
  assert.ok(!LOGO_FORMAT.test('data:image/png;base64,AA" onload="x'));
  assert.ok(!LOGO_FORMAT.test('https://ejemplo.es/logo.png'));
});
