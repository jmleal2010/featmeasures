import type { Diet } from './plan';
import type { Macros } from 'src/types/progress';
import type { Food, Block, CustomDiet, BlockTemplate } from 'src/types/plan';

import { PLAN } from './plan';
import { newId } from './coach';
import { addFoods } from './food';
import { sumMacros } from './nutrition';
import { meanMacros, scaleMacros } from './menus';

/** Se empieza con los del plan base. Los que no llevan carbohidrato son extras: no se ajustan. */
export const BLOCK_TEMPLATES: BlockTemplate[] = PLAN.blocks.map((b) => ({ ...b, fixed: !b.groups.some((g) => g.type === 'H') }));

export const newBlock = (delta?: Macros): Block => ({ id: newId(), name: '', when: '', groups: [], dishes: [], fixed: false, ...(delta && { delta }) });

export const copyBlock = (block: BlockTemplate): BlockTemplate => ({ ...structuredClone(block), id: newId() });

export const blockFoods = (block: Block) => [
  ...new Set([...block.groups.flatMap((g) => g.options.flat()), ...block.dishes.flatMap((d) => d.items)].map(([key]) => key)),
];

/** Lo que suma una comida de media: en cada grupo, las opciones que se eligen por lo que da una cualquiera */
export const blockMacros = (block: Block, diet: Diet): Macros =>
  sumMacros(
    block.groups.map(({ pick, options }) =>
      scaleMacros(meanMacros(options.filter((o) => o.length).map((o) => diet.portionMacros(o.filter(([key]) => diet.foods[key])))), pick)
    )
  );

/** El cliente ya tiene ese bloque, sea el original o una copia */
export const hasBlock = (blocks: Block[], template: BlockTemplate) =>
  blocks.some((b) => [b.id, b.base, b.source].includes(template.id));

/** Copia una plantilla al cliente, con los alimentos que le falten. No se repite si ya la tiene. */
export function applyBlock(custom: CustomDiet, diet: Diet, template: BlockTemplate, general: Record<string, Food>): CustomDiet {
  if (hasBlock(diet.blocks, template)) return custom;
  const block = copyBlock(template);
  delete block.description;
  delete block.base;
  return {
    ...custom,
    foods: addFoods(diet.foods, general, blockFoods(template)),
    blocks: [...diet.blocks, { ...block, source: template.id, delta: template.delta ?? { p: 0, c: 0, f: 0 } }],
  };
}
