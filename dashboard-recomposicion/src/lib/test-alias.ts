import { registerHooks } from 'node:module';

/**
 * Solo para los tests: deja que Node cargue los módulos de la app con `src/`, sin extensión y con JSON.
 * Impórtalo primero y carga después lo demás con `await import('./modulo.ts')`.
 */
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/node_modules/')) return next(specifier, context);
    const path = specifier.startsWith('src/') ? new URL(`../${specifier.slice(4)}`, import.meta.url).href : specifier;
    if (path.endsWith('.json')) return { ...next(path, context), importAttributes: { type: 'json' } };
    return next(/^(\.|file:)/.test(path) && !/\.[a-z]+$/.test(path) ? `${path}.ts` : path, context);
  },
});
