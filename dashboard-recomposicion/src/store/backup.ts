import type { Client, Payment, CoachEvent, CoachState } from 'src/types/coach';

import { toISO } from 'src/lib/format';

import { createSeed } from './seed';
import { photoStore } from './photo-store';
import { saveBlob, fileStore } from './file-store';
import { parseCoach, parseState } from './repository';

/** Contenido en base64, por id */
type Contents = Record<string, string>;
type Media = { photoFiles: Contents; files: Contents };

/** Todo lo de un cliente: su ficha, sus cobros, sus citas, sus fotos y sus archivos */
export type ClientBackup = { client: Client; payments: Payment[]; events: CoachEvent[] } & Media;
export type FullBackup = { state: CoachState } & Media;

const KIND = 'fitmeasures-client';

const photoIds = (clients: Client[]) => clients.flatMap((c) => c.photos.map((p) => p.id));
const fileIds = (clients: Client[]) => clients.flatMap((c) => c.files.map((f) => f.id));

// ----------------------------------------------------------------------
// Descargar

async function readAll(ids: string[], read: (id: string) => Promise<string | undefined>) {
  const contents: Contents = {};
  await Promise.all(
    ids.map(async (id) => {
      const data = await read(id);
      if (data) contents[id] = data;
    })
  );
  return contents;
}

const toDataUrl = (content: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(content);
  });

const readMedia = async (clients: Client[]): Promise<Media> => ({
  photoFiles: await readAll(photoIds(clients), photoStore.get),
  files: await readAll(fileIds(clients), async (id) => {
    const content = await fileStore.get(id);
    return content && toDataUrl(content);
  }),
});

function download(name: string, content: object) {
  saveBlob(`${name}-${toISO(new Date())}.json`, new Blob([JSON.stringify(content)], { type: 'application/json' }));
}

export async function downloadAll(state: CoachState) {
  download('fitmeasures', { ...state, ...(await readMedia(state.clients)) });
}

const pickClient = (state: CoachState, client: Client) => ({
  client,
  payments: state.payments.filter((p) => p.clientId === client.id),
  events: state.events.filter((e) => e.clientId === client.id),
});

export async function downloadClient(state: CoachState, client: Client) {
  const slug = client.name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  download(`fitmeasures-${slug || 'cliente'}`, { kind: KIND, version: 1, ...pickClient(state, client), ...(await readMedia([client])) });
}

// ----------------------------------------------------------------------
// Leer

const valid = (input: unknown, format: RegExp): Contents =>
  Object.fromEntries(Object.entries(input ?? {}).filter((f): f is [string, string] => typeof f[1] === 'string' && format.test(f[1])));

/** Lee una copia completa o la de un solo cliente. Nulo si no es válida. */
export async function readBackup(file: File): Promise<{ full: FullBackup } | { single: ClientBackup } | null> {
  try {
    const json = JSON.parse(await file.text());
    const media: Media = { photoFiles: valid(json.photoFiles, /^data:image\/jpeg;base64,/), files: valid(json.files, /^data:[^,]{0,200};base64,/) };
    if (json.kind === KIND) {
      const state = parseCoach({ version: 2, plans: [], clients: [json.client], payments: json.payments, events: json.events });
      return state && { single: { ...pickClient(state, state.clients[0]), ...media } };
    }
    // Las copias de la versión de un solo usuario se convierten en el cliente Juan
    const old = parseState(json);
    const state = parseCoach(json) ?? (old && createSeed(old));
    return state && { full: { state, ...media } };
  } catch {
    return null;
  }
}

/** Saca a un cliente de una copia completa. */
export function clientFromFull({ state, photoFiles, files }: FullBackup, id: string): ClientBackup | null {
  const client = state.clients.find((c) => c.id === id);
  return client ? { ...pickClient(state, client), photoFiles, files } : null;
}

// ----------------------------------------------------------------------
// Restaurar

/** Guarda primero fotos y archivos: si no caben, falla antes de cambiar nada. */
export async function restoreMedia(clients: Client[], { photoFiles, files }: Media) {
  await Promise.all([
    ...photoIds(clients).filter((id) => photoFiles[id]).map((id) => photoStore.put(id, photoFiles[id])),
    ...fileIds(clients).filter((id) => files[id]).map(async (id) => fileStore.put(id, await (await fetch(files[id])).blob())),
  ]);
}

/** Borra las fotos y los archivos que ya no usa nadie. */
export const cleanMedia = (before: Client[], after: Client[]) => {
  const kept = new Set([...photoIds(after), ...fileIds(after)]);
  photoIds(before).filter((id) => !kept.has(id)).forEach((id) => photoStore.remove(id).catch(() => {}));
  fileIds(before).filter((id) => !kept.has(id)).forEach((id) => fileStore.remove(id).catch(() => {}));
};

/** Pone al cliente como estaba en la copia, o lo añade si ya no existe. Los demás no cambian. */
export function applyClient(state: CoachState, { client, payments, events }: ClientBackup): CoachState {
  const exists = state.clients.some((c) => c.id === client.id);
  return {
    ...state,
    clients: exists ? state.clients.map((c) => (c.id === client.id ? client : c)) : [client, ...state.clients],
    payments: [...state.payments.filter((p) => p.clientId !== client.id), ...payments],
    events: [...state.events.filter((e) => e.clientId !== client.id), ...events],
  };
}
