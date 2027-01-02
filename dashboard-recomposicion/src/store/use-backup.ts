'use client';

import type { BackupInfo } from 'src/lib/backup-reminder';

import { useMemo, useSyncExternalStore } from 'react';

import { backupDue, parseBackupInfo } from 'src/lib/backup-reminder';

import { useSession } from 'src/auth/session';

import { downloadAll } from './backup';
import { useCoach } from './coach-context';

const listeners = new Set<() => void>();
/** Con el almacenamiento lleno no cabe ni la fecha: se recuerda hasta cerrar la pestaña */
const unsaved = new Map<string, string>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

const read = (key: string) => unsaved.get(key) ?? localStorage.getItem(key);

function note(key: string, info: BackupInfo) {
  const next = JSON.stringify({ ...parseBackupInfo(read(key)), ...info });
  try {
    localStorage.setItem(key, next);
    unsaved.delete(key);
  } catch {
    unsaved.set(key, next);
  }
  listeners.forEach((listener) => listener());
}

/** Copia completa de la cuenta: cuándo se hizo la última, si toca otra y cómo descargarla */
export function useBackup() {
  const { state, problem } = useCoach();
  const { user } = useSession();
  const key = `fitmeasures:backup:${user?.user}`;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const info = useMemo(() => parseBackupInfo(raw), [raw]);

  return {
    last: info.last,
    due: backupDue(state.clients, info, Date.now()),
    snooze: () => note(key, { snoozed: Date.now() }),
    /** La fecha se apunta solo si se ha generado, y nunca si los datos guardados no se han podido leer */
    download: async () => {
      await downloadAll(state);
      if (problem !== 'load') note(key, { last: Date.now() });
    },
  };
}
