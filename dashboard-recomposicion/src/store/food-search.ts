import type { Food, Allergen, Nutrient, GroupType } from 'src/types/plan';

import { ALLERGEN_KEYS } from 'src/lib/food';

/**
 * Open Food Facts: base de datos abierta (licencia ODbL) que rellenan sus usuarios.
 * Solo se envía el nombre del alimento que se escribe, nunca datos de clientes.
 */
const SEARCH = 'https://search.openfoodfacts.org/search';
const PRODUCT = 'https://world.openfoodfacts.org/api/v2/product';
export const FOOD_SOURCE = 'Open Food Facts';

type Raw = {
  code?: unknown;
  product_name?: unknown;
  brands?: unknown;
  stores?: unknown;
  nutriments?: Record<string, unknown>;
  allergens_tags?: unknown;
  traces_tags?: unknown;
};
export type FoodMatch = Pick<Food, 'name' | 'p' | 'c' | 'f' | 'store' | 'extra'> & { code: string; brand: string };

const NUTRIMENTS: Record<Nutrient, [string, number]> = {
  // Todo llega en gramos: el segundo valor lo pasa a su unidad
  fiber: ['fiber', 1],
  sugars: ['sugars', 1],
  saturated: ['saturated-fat', 1],
  salt: ['salt', 1],
  calcium: ['calcium', 1e3],
  iron: ['iron', 1e3],
  magnesium: ['magnesium', 1e3],
  potassium: ['potassium', 1e3],
  vitaminD: ['vitamin-d', 1e6],
  vitaminB12: ['vitamin-b12', 1e6],
  zinc: ['zinc', 1e3],
  iodine: ['iodine', 1e6],
  selenium: ['selenium', 1e6],
  folate: ['vitamin-b9', 1e6],
  vitaminA: ['vitamin-a', 1e6],
  vitaminC: ['vitamin-c', 1e3],
  vitaminE: ['vitamin-e', 1e3],
  vitaminB6: ['vitamin-b6', 1e3],
};

// Supermercados de España: cómo se escriben y las marcas que solo venden ellos
const CHAINS: { name: string; pattern: RegExp; brands: string[] }[] = [
  { name: 'Mercadona', pattern: /\b(mercadona|hacendado)\b/i, brands: ['hacendado', 'Hacendado'] },
  { name: 'Lidl', pattern: /\b(lidl|milbona|combino|solevita)\b/i, brands: ['Lidl', 'milbona', 'Milbona'] },
  { name: 'Aldi', pattern: /\b(aldi|milsani)\b/i, brands: ['milsani', 'Milsani'] },
  { name: 'Carrefour', pattern: /\bcarrefour\b/i, brands: ['Carrefour'] },
  { name: 'Alcampo', pattern: /\b(alcampo|auchan)\b/i, brands: ['Alcampo', 'Auchan'] },
  { name: 'Eroski', pattern: /\beroski\b/i, brands: ['Eroski'] },
  { name: 'Consum', pattern: /\bconsum\b/i, brands: ['Consum'] },
  { name: 'Dia', pattern: /\bd[ií]a\b/i, brands: ['Dia'] },
];
const chainOf = (texts: string[]) => CHAINS.find(({ pattern }) => texts.some((t) => pattern.test(t)));
/** El servicio distingue mayúsculas y pide la marca y la tienda como filtro, no como texto */
const filterOf = ({ name, brands }: (typeof CHAINS)[number]) =>
  [`stores:"${name}"`, `stores:"${name.toLowerCase()}"`, ...brands.map((b) => `brands:"xx:${b}"`)].join(' OR ');
// Lidl, Aldi, Carrefour y Alcampo venden también fuera: solo si se piden por su nombre
const SPANISH = CHAINS.filter(({ name }) => ['Mercadona', 'Eroski', 'Consum', 'Dia'].includes(name));

const list = (value: unknown) =>
  (Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [])
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.replace(/^[a-z]{2}:/, '').replace(/-/g, ' ').trim())
    .filter(Boolean);

function amount(raw: Raw, field: string, factor: number, max: number) {
  const value = Number(raw.nutriments?.[`${field}_100g`] ?? NaN) * factor;
  return Number.isFinite(value) && value >= 0 && value <= max ? Math.round(value * 100) / 100 : undefined;
}

function extraOf(raw: Raw): Food['extra'] {
  const found = Object.entries(NUTRIMENTS).flatMap(([key, [field, factor]]) => {
    const value = amount(raw, field, factor, factor === 1 ? 100 : 5000);
    // Un cero en los micronutrientes suele ser un hueco sin rellenar
    return value === undefined || (factor > 1 && !value) ? [] : [[key, value]];
  });
  return found.length ? Object.fromEntries(found) : undefined;
}

export function toMatch(raw: Raw): FoodMatch | null {
  const [p, c, f] = ['proteins', 'carbohydrates', 'fat'].map((field) => amount(raw, field, 1, 100));
  const name = typeof raw.product_name === 'string' ? raw.product_name.trim().slice(0, 60) : '';
  if (!name || p === undefined || c === undefined || f === undefined || p + c + f > 101) return null;
  const brands = list(raw.brands);
  const stores = list(raw.stores);
  const store = chainOf([...brands, ...stores])?.name ?? stores[0]?.slice(0, 60);
  return { code: String(raw.code ?? ''), name, p, c, f, store, extra: extraOf(raw), brand: brands[0] ?? '' };
}

const TIMEOUT = 8000;
async function get(url: string, signal?: AbortSignal) {
  const limit = AbortSignal.timeout(TIMEOUT);
  const response = await fetch(url, { signal: signal ? AbortSignal.any([signal, limit]) : limit });
  if (!response.ok) throw new Error(`Open Food Facts: ${response.status}`);
  return response.json();
}

async function query(q: string, signal?: AbortSignal): Promise<FoodMatch[]> {
  const params = new URLSearchParams({ q, page_size: '20', langs: 'es', fields: 'code,product_name,brands,stores,nutriments' });
  const { hits } = await get(`${SEARCH}?${params}`, signal);
  return (Array.isArray(hits) ? hits : []).map(toMatch).filter((m): m is FoodMatch => !!m);
}

const MAX_RESULTS = 10;
const ENOUGH = 5;

/** Busca primero en supermercados de España y, si hay poco, en todo el catálogo. */
export async function searchFoods(text: string, signal?: AbortSignal): Promise<FoodMatch[]> {
  // Los signos forman parte del lenguaje de búsqueda del servicio
  const clean = text.replace(/[^\p{L}\p{N}\s%]/gu, ' ').replace(/\b(AND|OR|NOT)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const chain = chainOf([clean]);
  const words = chain ? clean.replace(new RegExp(chain.pattern.source, 'gi'), ' ').trim() : clean;
  if (!words && !chain) return [];
  const filter = (chain ? [chain] : SPANISH).map(filterOf).join(' OR ');
  const found = await query(`${words} (${filter})`.trim(), signal);
  if (words && found.length < (chain ? 1 : ENOUGH)) found.push(...(await query(words, signal)));
  // El mismo producto suele estar varias veces
  const seen = new Set<string>();
  return found
    .filter((m) => {
      const id = [m.name.toLowerCase(), m.p, m.c, m.f].join('|');
      return !seen.has(id) && !!seen.add(id);
    })
    .slice(0, MAX_RESULTS);
}

const allergensIn = (value: unknown) =>
  ALLERGEN_KEYS.filter((key) => Array.isArray(value) && value.includes(`en:${key}`)) as Allergen[];

/** Alérgenos y micronutrientes: solo vienen en la ficha de cada producto. */
export async function foodDetails(code: string) {
  const { product } = await get(`${PRODUCT}/${encodeURIComponent(code)}?fields=nutriments,allergens_tags,traces_tags`);
  const raw = (product ?? {}) as Raw;
  const contains = allergensIn(raw.allergens_tags);
  return { extra: extraOf(raw), contains, traces: allergensIn(raw.traces_tags).filter((a) => !contains.includes(a)) };
}

/** Grupo más probable según de dónde salen sus calorías. Lo confirma el profesional. */
export function guessGroup({ p, c, f }: Pick<Food, 'p' | 'c' | 'f'>): GroupType {
  if (4 * p + 4 * c + 9 * f < 35 && p < 5) return 'V';
  if (f > p && f > c) return 'G';
  return p >= c ? 'P' : 'H';
}
