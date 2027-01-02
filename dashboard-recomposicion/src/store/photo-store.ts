'use client';

import { useState, useEffect } from 'react';

import { MAX_LOGO } from 'src/lib/brand';

/**
 * Fotos de los clientes. No caben en localStorage, así que van en IndexedDB.
 * Con servidor, estas funciones pasan a subir y leer archivos.
 */
const DB = 'fitmeasures';
const STORE = 'photos';

const request = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

/** Espera también a que termine la transacción: la falta de espacio puede avisarse solo al final */
async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>) {
  const open = indexedDB.open(DB, 1);
  open.onupgradeneeded = () => open.result.createObjectStore(STORE);
  const db = await request(open);
  try {
    const tx = db.transaction(STORE, mode);
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    return (await Promise.all([request(fn(tx.objectStore(STORE))), done]))[0];
  } finally {
    db.close();
  }
}

export const photoStore = {
  get: (id: string) => run<string | undefined>('readonly', (s) => s.get(id)),
  put: (id: string, dataUrl: string) => run('readwrite', (s) => s.put(dataUrl, id)),
  remove: (id: string) => run('readwrite', (s) => s.delete(id)),
};

const MAX_SIDE = 1280;

/** Reduce la foto. Al volver a dibujarla se pierden también la ubicación y demás datos ocultos. */
export async function readPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

const AVATAR_SIDE = 192;

/** Recorta el centro en cuadrado. Queda en unos pocos KB, así que se guarda con los datos del cliente. */
export async function readAvatar(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIDE;
  canvas.height = AVATAR_SIDE;
  const context = canvas.getContext('2d')!;
  // Un PNG transparente saldría con el fondo negro
  context.fillStyle = '#fff';
  context.fillRect(0, 0, AVATAR_SIDE, AVATAR_SIDE);
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, AVATAR_SIDE, AVATAR_SIDE);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

const LOGO = { width: 480, height: 240 };

/** Reduce el logo hasta que quepa, sin perder la transparencia de un PNG. Al redibujarlo solo queda la imagen. */
export async function readLogo(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const canvas = document.createElement('canvas');
  let scale = Math.min(1, LOGO.width / bitmap.width, LOGO.height / bitmap.height);
  let logo = '';
  do {
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d')!;
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    logo = canvas.toDataURL(type, 0.9);
    scale *= 0.8;
  } while (logo.length > MAX_LOGO);
  bitmap.close();
  return logo;
}

/** `undefined` mientras la lee; `null` si no está en este navegador */
export function usePhoto(id: string) {
  const [src, setSrc] = useState<string | null>();
  useEffect(() => {
    let active = true;
    photoStore.get(id).then((data) => active && setSrc(data ?? null)).catch(() => active && setSrc(null));
    return () => {
      active = false;
    };
  }, [id]);
  return src;
}
