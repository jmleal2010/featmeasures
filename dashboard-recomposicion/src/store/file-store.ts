import type { ClientFile } from 'src/types/coach';

import { newId, todayISO } from 'src/lib/coach';

/**
 * Dónde se guarda el contenido de los archivos. La lista (nombre, tamaño, cuál es la ficha) va con el cliente.
 * Para usar Google Drive basta con otra implementación de estas tres funciones y cambiar `fileStore`.
 */
export interface FileStorage {
  get(id: string): Promise<Blob | undefined>;
  put(id: string, content: Blob): Promise<unknown>;
  remove(id: string): Promise<unknown>;
}

const STORE = 'files';

const request = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

/** Base aparte de la de fotos: así no hay que actualizar la que ya existe */
async function open() {
  const opening = indexedDB.open('fitmeasures-files', 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
  return request(opening);
}

async function read(id: string) {
  const db = await open();
  try {
    return await request<Blob | undefined>(db.transaction(STORE).objectStore(STORE).get(id));
  } finally {
    db.close();
  }
}

/** Espera a que termine la transacción: la falta de espacio puede avisarse solo al final */
async function write(change: (store: IDBObjectStore) => void) {
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
      change(tx.objectStore(STORE));
    });
  } finally {
    db.close();
  }
}

const browserStorage: FileStorage = {
  get: read,
  put: (id, content) => write((s) => s.put(content, id)),
  remove: (id) => write((s) => s.delete(id)),
};

export const fileStore: FileStorage = browserStorage;

// ----------------------------------------------------------------------

export const MAX_FILE_MB = 10;

/** Solo se abren estos tipos. El tipo sale siempre de la extensión, nunca de lo que diga el archivo. */
const TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  txt: 'text/plain',
  zip: 'application/zip',
};

const extension = (name: string) => name.split('.').pop()!.toLowerCase();
export const fileType = (name: string): string | undefined => (Object.hasOwn(TYPES, extension(name)) ? TYPES[extension(name)] : undefined);

/** El navegador sabe enseñar PDF e imágenes; lo demás se descarga */
export const canView = (name: string) => ['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(extension(name));

export function fileProblem(file: File): string | null {
  if (!fileType(file.name)) return `${file.name}: solo admite PDF, imágenes, Word, Excel, texto o ZIP`;
  if (!file.size) return `${file.name} está vacío`;
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `${file.name} pasa de ${MAX_FILE_MB} MB`;
  return null;
}

/** Guarda el contenido y devuelve la lista para el cliente. Si uno falla, no deja ninguno a medias. */
export async function storeFiles(files: File[], kind: ClientFile['kind']): Promise<ClientFile[]> {
  const entries = files.map((file): ClientFile => ({ id: newId(), name: file.name, size: file.size, date: todayISO(), kind }));
  try {
    await Promise.all(entries.map((entry, i) => fileStore.put(entry.id, files[i])));
  } catch (error) {
    entries.forEach((entry) => fileStore.remove(entry.id).catch(() => {}));
    throw error;
  }
  return entries;
}

/** Contenido con el tipo que toca. Falla si no está en este navegador. */
export async function loadFile(file: ClientFile): Promise<Blob> {
  const content = await fileStore.get(file.id);
  if (!content) throw new Error('missing');
  return new Blob([content], { type: fileType(file.name) ?? 'application/octet-stream' });
}

export function saveBlob(name: string, content: Blob) {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fichaOf = (files: ClientFile[]) => files.find((f) => f.kind === 'ficha');

/** Añade archivos. Solo hay una ficha: la anterior se queda como un archivo más. */
export function withFiles(current: ClientFile[], added: ClientFile[]): ClientFile[] {
  const rest = fichaOf(added) ? current.map((f): ClientFile => ({ ...f, kind: 'other' })) : current;
  return [...added, ...rest];
}
