'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * Acceso local, solo para la fase de frontend: la comprobación ocurre en el
 * navegador, así que no protege los datos. Se sustituye por el login del servidor.
 */
const LOCAL_USERS = [{ user: 'juan', password: 'juan', name: 'Juan', role: 'Nutricionista y preparador' }];

const KEY = 'fitmeasures:session';
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export function useSession() {
  // undefined: todavía no se sabe (render del servidor)
  const saved = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => undefined);
  const user = saved === undefined ? undefined : (LOCAL_USERS.find((u) => u.user === saved) ?? null);

  const signIn = useCallback((name: string, password: string) => {
    const match = LOCAL_USERS.find((u) => u.user === name.trim().toLowerCase() && u.password === password);
    if (!match) return false;
    localStorage.setItem(KEY, match.user);
    notify();
    return true;
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(KEY);
    notify();
  }, []);

  return { user, signIn, signOut };
}
