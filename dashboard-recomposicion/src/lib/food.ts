import type { Food, Allergen, Nutrient, Equivalent, FoodAllergens } from 'src/types/plan';

import base from 'src/data/ciqual-base.json';

import { PLAN } from './plan';

// ----------------------------------------------------------------------
// Nutrientes opcionales, por 100 g

export const NUTRIENTS: Record<Nutrient, { label: string; unit: 'g' | 'mg' | 'µg'; max: number }> = {
  fiber: { label: 'Fibra', unit: 'g', max: 100 },
  sugars: { label: 'Azúcares', unit: 'g', max: 100 },
  saturated: { label: 'Grasas saturadas', unit: 'g', max: 100 },
  salt: { label: 'Sal', unit: 'g', max: 100 },
  calcium: { label: 'Calcio', unit: 'mg', max: 5000 },
  iron: { label: 'Hierro', unit: 'mg', max: 200 },
  magnesium: { label: 'Magnesio', unit: 'mg', max: 2000 },
  potassium: { label: 'Potasio', unit: 'mg', max: 5000 },
  vitaminD: { label: 'Vitamina D', unit: 'µg', max: 500 },
  vitaminB12: { label: 'Vitamina B12', unit: 'µg', max: 500 },
  zinc: { label: 'Zinc', unit: 'mg', max: 200 },
  iodine: { label: 'Yodo', unit: 'µg', max: 5000 },
  selenium: { label: 'Selenio', unit: 'µg', max: 5000 },
  folate: { label: 'Folato', unit: 'µg', max: 5000 },
  vitaminA: { label: 'Vitamina A', unit: 'µg', max: 30000 },
  vitaminC: { label: 'Vitamina C', unit: 'mg', max: 3000 },
  vitaminE: { label: 'Vitamina E', unit: 'mg', max: 300 },
  vitaminB6: { label: 'Vitamina B6', unit: 'mg', max: 100 },
};
export const NUTRIENT_KEYS = Object.keys(NUTRIENTS) as Nutrient[];
/** Los que salen siempre. El resto, solo en el modo nutricionista. */
export const BASIC_NUTRIENTS: Nutrient[] = ['fiber', 'sugars', 'saturated', 'salt', 'calcium', 'iron', 'magnesium', 'potassium', 'vitaminD', 'vitaminB12'];

type BaseFood = { code: number; name: string; extra: Partial<Record<Nutrient, number>> };
const BASE = base as Record<string, BaseFood>;

/** Nutrientes de un alimento y de dónde salen. Los del plan base traen una equivalencia propuesta. */
export function nutrientsOf(key: string, food?: Food): { extra: NonNullable<Food['extra']>; equivalent: Equivalent | null } {
  const own = food?.extra ?? {};
  if (food?.equivalent !== undefined || !BASE[key]) return { extra: own, equivalent: food?.equivalent ?? null };
  const { code, name, extra } = BASE[key];
  const nutrients = (Object.keys(extra) as Nutrient[]).filter((n) => own[n] === undefined);
  return { extra: { ...extra, ...own }, equivalent: { code, name, nutrients } };
}

// ----------------------------------------------------------------------
// Alérgenos

export const ALLERGENS: Record<Allergen, string> = {
  gluten: 'Gluten',
  crustaceans: 'Crustáceos',
  eggs: 'Huevo',
  fish: 'Pescado',
  peanuts: 'Cacahuete',
  soybeans: 'Soja',
  milk: 'Leche',
  nuts: 'Frutos de cáscara',
  celery: 'Apio',
  mustard: 'Mostaza',
  'sesame-seeds': 'Sésamo',
  'sulphur-dioxide-and-sulphites': 'Sulfitos',
  lupin: 'Altramuz',
  molluscs: 'Moluscos',
};
export const ALLERGEN_KEYS = Object.keys(ALLERGENS) as Allergen[];

const NONE: FoodAllergens = { contains: [], traces: [], note: '', checked: false };

// Los evidentes del plan base. Falta mirar la etiqueta, así que siguen «Sin comprobar».
const KNOWN: Partial<Record<Allergen, string[]>> = {
  milk: ['qfb', 'yog', 'cot', 'bur', 'hav', 'bat', 'whe'],
  eggs: ['cla', 'hue'],
  gluten: ['ave', 'pan', 'tor', 'pas', 'gno'],
  fish: ['atu', 'bac', 'sal'],
  nuts: ['alm', 'nue'],
};

export function allergensOf(key: string, food?: Food): FoodAllergens {
  if (food?.allergens) return food.allergens;
  const contains = ALLERGEN_KEYS.filter((a) => PLAN.foods[key] && KNOWN[a]?.includes(key));
  return contains.length ? { ...NONE, contains } : NONE;
}

// ----------------------------------------------------------------------

/** Añade alimentos generales a los del cliente. Lo que él ya tiene no se cambia: solo se completa lo que falta. */
export function addFoods(own: Record<string, Food>, general: Record<string, Food>, keys: string[]) {
  const copies = keys.flatMap((key) => {
    const template = general[key] ?? PLAN.foods[key];
    if (!template) return [];
    return [[key, structuredClone({ ...template, ...own[key] })] as const];
  });
  return { ...own, ...Object.fromEntries(copies) };
}

/** Los del plan base con etiqueta Hacendado son de Mercadona */
export const storeOf = (food: Food) => food.store ?? (food.source === 'Etiqueta Hacendado' ? 'Mercadona' : undefined);

export const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
