import { plain } from 'src/lib/food';

export type SearchItem = {
  title: string;
  path: string;
  group: string;
  /** No sale hasta que se escribe algo */
  onlyIfSearched?: boolean;
};

/** Cada palabra puede estar en el título o en el grupo: «damian dieta» lleva a la dieta de Damián */
export function applyFilter(items: SearchItem[], query: string) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return items.filter((i) => !i.onlyIfSearched);
  return items.filter(({ title, group }) => words.every((word) => plain(`${title} ${group}`).includes(word)));
}
