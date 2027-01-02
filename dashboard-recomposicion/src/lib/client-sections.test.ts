import './test-alias.ts';

// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { paths } = await import('src/routes/paths');
const { openSection, clientSections } = await import('./client-sections.ts');

const links = paths.client('ana');
const titles = (role: Parameters<typeof clientSections>[1]) => clientSections('ana', role).map((s) => s.title);

test('todas las pantallas del cliente están en una sección, y solo en una', () => {
  const pages = clientSections('ana', 'both').flatMap((s) => s.pages.map((p) => p.path));
  assert.deepEqual([...pages].sort(), Object.values(links).filter((l) => l !== links.print).sort());
});

test('cada perfil ve sus secciones', () => {
  assert.deepEqual(titles('both'), ['Resumen', 'Dieta', 'Entreno', 'Progreso', 'Ficha']);
  assert.deepEqual(titles('trainer'), ['Resumen', 'Entreno', 'Progreso', 'Ficha']);
  assert.deepEqual(titles('nutritionist'), ['Resumen', 'Dieta', 'Progreso', 'Ficha']);
});

test('sección abierta', () => {
  const at = (role: 'both' | 'trainer', path: string) => openSection(clientSections('ana', role), 'ana', path).section.title;
  assert.equal(at('both', `${links.foods}/`), 'Dieta');
  assert.equal(at('both', links.print), 'Dieta');
  assert.equal(at('trainer', links.print), 'Entreno');
  assert.equal(at('both', links.root), 'Resumen');
});
