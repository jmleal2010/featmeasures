/** Lo que se apunta de las copias de una cuenta, en milisegundos. Va aparte de los datos del panel. */
export type BackupInfo = { last?: number; snoozed?: number };

const DAY = 86400000;
const EVERY = 7 * DAY;
const SNOOZE = 3 * DAY;

/** El cliente de ejemplo no cuenta: no hay nada suyo que perder */
export const hasRealClients = (clients: { id: string }[]) => clients.some((c) => c.id !== 'damian');

/** Toca recordar la copia: hay clientes de verdad, la última es de hace más de 7 días y no se ha dicho «Ahora no» hace poco */
export const backupDue = (clients: { id: string }[], { last = 0, snoozed = 0 }: BackupInfo, now: number) =>
  hasRealClients(clients) && now - last > EVERY && now - snoozed > SNOOZE;

/** Un apunte estropeado es como no tener ninguno */
export function parseBackupInfo(raw: string | null): BackupInfo {
  try {
    const { last, snoozed } = JSON.parse(raw ?? '{}');
    return { last: Number.isFinite(last) ? last : undefined, snoozed: Number.isFinite(snoozed) ? snoozed : undefined };
  } catch {
    return {};
  }
}

// ponytail: tope fijo y en caracteres, como Chrome. El navegador no dice el suyo; si alguno da menos, se cambia aquí
export const STORAGE_LIMIT = 5 * 1024 * 1024;
export const STORAGE_WARNING = 80;

/** Tanto por ciento ocupado de localStorage, contando todas las cuentas del navegador */
export const storagePercent = (items: Record<string, string>) =>
  (Object.entries(items).reduce((sum, [key, value]) => sum + key.length + value.length, 0) / STORAGE_LIMIT) * 100;
