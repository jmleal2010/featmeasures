import type { Profile } from 'src/types/progress';
import type { Nutrient, FoodPortion } from 'src/types/plan';

/**
 * Micronutrientes de un menú frente a lo recomendado. Un dato que falta no es un cero:
 * cada total dice de cuánto del menú se sabe, y sin datos suficientes no se habla de carencia.
 */

export type Reference = {
  /** Lo que se recomienda llegar a tomar o, si `max`, no pasar */
  target?: number;
  max?: boolean;
  /** Máximo tolerable. Solo los que valen para lo que aporta la comida. */
  limit?: number;
};

/**
 * Valores de la EFSA para adultos (PRI o AI), sin embarazo ni lactancia. Máximos: opiniones de 2012 a 2024.
 * Sin máximo aquí: magnesio y folato (solo cuentan suplementos) y vitamina A (solo cuenta el retinol).
 */
export function referenceOf(nutrient: Nutrient, { sex, age }: Pick<Profile, 'sex' | 'age'>): Reference {
  const by = (man: number, woman: number) => (sex === 'h' ? man : woman);
  switch (nutrient) {
    case 'fiber': return { target: 25 };
    case 'salt': return { target: 5, max: true }; // 2 g de sodio
    case 'calcium': return { target: age < 25 ? 1000 : 950, limit: 2500 };
    // La EFSA separa por menopausia, que aquí no se sabe: se usa la edad
    case 'iron': return { target: by(11, age < 51 ? 16 : 11), limit: 40 };
    case 'magnesium': return { target: by(350, 300) };
    case 'potassium': return { target: 3500 };
    // Depende de los fitatos: este es el de 600 mg al día, una dieta con algo de integral y legumbre
    case 'zinc': return { target: by(11.7, 9.3), limit: 25 };
    case 'iodine': return { target: 150, limit: 600 };
    case 'selenium': return { target: 70, limit: 255 };
    case 'vitaminD': return { target: 15, limit: 100 };
    case 'vitaminB12': return { target: 4 };
    case 'folate': return { target: 330 };
    case 'vitaminA': return { target: by(750, 650) };
    case 'vitaminC': return { target: by(110, 95) };
    case 'vitaminE': return { target: by(13, 11), limit: 300 };
    case 'vitaminB6': return { target: by(1.7, 1.6), limit: 12 };
    default: return { max: true }; // azúcares y saturadas: la EFSA no da cifra, solo cuanto menos mejor
  }
}

export type Intake = {
  /** Media al día */
  amount: number;
  /** Parte del menú con dato, de 0 a 1, en gramos */
  coverage: number;
  /** De más a menos aporte al día */
  sources: { key: string; amount: number }[];
};

/** Lo que aportan unos días de menú, de media. */
export function intakeOf(nutrient: Nutrient, days: FoodPortion[][], valueOf: (key: string) => number | undefined): Intake {
  const byFood = new Map<string, number>();
  let grams = 0;
  let known = 0;
  days.flat().forEach(([key, weight]) => {
    const value = valueOf(key);
    grams += weight;
    if (value === undefined) return;
    known += weight;
    byFood.set(key, (byFood.get(key) ?? 0) + (value * weight) / 100 / days.length);
  });
  const sources = [...byFood].map(([key, amount]) => ({ key, amount })).filter((s) => s.amount > 0).sort((a, b) => b.amount - a.amount);
  return { sources, amount: sources.reduce((sum, s) => sum + s.amount, 0), coverage: grams ? known / grams : 0 };
}

export const ENOUGH_DATA = 0.9;
export type Status = 'ok' | 'low' | 'high' | 'unknown' | 'none';

export function statusOf({ amount, coverage }: Pick<Intake, 'amount' | 'coverage'>, { target, max, limit }: Reference): Status {
  // Pasarse o llegar ya es seguro aunque falten datos: lo que falta solo puede sumar
  if ((limit !== undefined && amount > limit) || (max && target !== undefined && amount > target)) return 'high';
  if (target === undefined) return 'none';
  if (!max && amount >= target) return 'ok';
  if (coverage < ENOUGH_DATA) return 'unknown';
  return max ? 'ok' : 'low';
}
