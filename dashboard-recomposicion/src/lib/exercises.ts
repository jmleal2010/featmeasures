import type { Exercise } from 'src/types/routine';

/** Ilustraciones y textos de los ejercicios (RepDB). Los descarga `scripts/exercises.mjs`. */

export type ExerciseInfo = { id: string; name: string; muscle: string; steps: string[]; tips: string[] };

/** Ejercicios de la rutina base y de las plantillas. Solo para mostrarlos: en los datos guardados no se toca nada. */
const KNOWN: Record<string, string> = {
  'aperturas en polea': 'cable-fly',
  'crunch en polea': 'cable-crunch',
  'curl con barra': 'barbell-curl',
  'curl femoral sentado': 'seated-leg-curl',
  'curl femoral tumbado': 'leg-curl',
  'curl inclinado': 'incline-db-curl',
  'curl martillo': 'hammer-curl',
  'dominada o jalón al pecho': 'lat-pulldown',
  'elevación de piernas': 'hanging-leg-raise',
  'elevación lateral': 'lateral-raise',
  'elevación lateral en polea': 'cable-lateral-raise',
  'extensión de cuádriceps': 'leg-extension',
  'extensión de tríceps en polea': 'tricep-pushdown',
  'extensión de tríceps sobre la cabeza': 'cable-overhead-tricep-extension',
  'gemelo de pie': 'standing-calf-raise',
  'gemelo sentado': 'seated-calf-raise',
  'hip thrust': 'hip-thrust',
  'jalón agarre neutro': 'v-bar-lat-pulldown',
  'peso muerto rumano': 'romanian-deadlift',
  prensa: 'leg-press',
  'press banca': 'bench-press',
  'press en máquina o fondos': 'chest-press-machine',
  'press inclinado barra o máquina': 'incline-bench-press',
  'press inclinado con mancuernas': 'incline-db-press',
  'press militar': 'ohp',
  'pullover en polea': 'straight-arm-pulldown',
  'pájaros en máquina': 'machine-reverse-fly',
  'pájaros o face pull': 'face-pull',
  'remo con pecho apoyado': 'chest-supported-machine-row',
  'remo en polea': 'seated-cable-row',
  'sentadilla búlgara': 'bulgarian-split-squat',
  'sentadilla o hack': 'squat',
};

/** La imagen elegida o, si no hay, la de su nombre. Sin valor: no tiene. */
export const mediaOf = ({ name, media }: Pick<Exercise, 'name' | 'media'>): string | undefined => media ?? KNOWN[name.trim().toLowerCase()];

/** `1`: posición inicial; `2`: final */
export const imageOf = (media: string, pose: 1 | 2) => `/exercises/${media}-${pose}.webp`;

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Cada palabra por separado: «press banca» encuentra «Press de Banca con Barra» */
export const searchNames = (names: string[], text: string) => {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return names.filter((name) => words.every((word) => plain(name).includes(word)));
};

// ----------------------------------------------------------------------
// Superseries: ejercicios seguidos con el mismo `superset`

/** Grupos de ejercicios seguidos que van juntos. Los sueltos forman un grupo de uno. */
function groups<T extends Pick<Exercise, 'superset'>>(exercises: T[]) {
  const list: T[][] = [];
  exercises.forEach((e) => {
    const last = list[list.length - 1];
    if (e.superset && last?.[0].superset === e.superset) last.push(e);
    else list.push([e]);
  });
  return list;
}

export type SupersetTag = { tag: string; name: 'Superserie' | 'Circuito'; first: boolean; last: boolean };

/** «A1», «A2», «B1»… por id. Los ejercicios sueltos no salen. */
export function supersetTags(exercises: Pick<Exercise, 'id' | 'superset'>[]) {
  const tags = new Map<string, SupersetTag>();
  groups(exercises).filter((g) => g.length > 1).forEach((g, n) =>
    g.forEach((e, i) => tags.set(e.id, { tag: `${String.fromCharCode(65 + n)}${i + 1}`, name: g.length > 2 ? 'Circuito' : 'Superserie', first: i === 0, last: i === g.length - 1 }))
  );
  return tags;
}

/** Une un ejercicio con el anterior, o lo separa junto con los que le siguen. */
export function toggleSuperset(exercises: Exercise[], index: number, newId: string): Exercise[] {
  const [before, current] = [exercises[index - 1], exercises[index]];
  if (!before) return exercises;
  const joined = !!current.superset && current.superset === before.superset;
  const end = index + groups(exercises.slice(index))[0].length;
  const superset = joined ? newId : (before.superset ?? newId);
  return exercises.map((e, i) => ((i >= index && i < end) || (i === index - 1 && !joined) ? { ...e, superset } : e));
}

/** Quita la marca a los que se han quedado solos y da un id propio a cada grupo. */
export const cleanSupersets = (exercises: Exercise[]): Exercise[] =>
  groups(exercises).flatMap((g, n) => g.map((e) => ({ ...e, superset: g.length > 1 ? `s${n}` : undefined })));
