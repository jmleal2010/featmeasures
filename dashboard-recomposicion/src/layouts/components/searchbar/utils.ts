import { plain } from 'src/lib/food';

export type SearchItem = {
  title: string;
  path: string;
  group: string;
  /** No sale hasta que se escribe algo */
  onlyIfSearched?: boolean;
};

/** Cada palabra puede estar en el título, el grupo o el final de la ruta, que conserva los nombres de antes («planes», «bloques») */
export function applyFilter(items: SearchItem[], query: string) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return items.filter((i) => !i.onlyIfSearched);
  return items.filter(({ title, group, path }) => {
    const text = plain(`${title} ${group} ${path.split('/').filter(Boolean).at(-1)}`);
    return words.every((word) => text.includes(word));
  });
}
