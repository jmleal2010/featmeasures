'use client';

import type { Role } from 'src/lib/roles';

import { useMemo, useSyncExternalStore } from 'react';

import { ROLES, accessOf } from 'src/lib/roles';

/**
 * Acceso local, solo para la fase de frontend: la comprobación ocurre en el
 * navegador, así que no protege los datos. Se sustituye por el login del servidor.
 */
export type User = { user: string; name: string; role: Role | null };
type Account = { user: string; name: string; salt: string; hash: string };

export const LOCAL_USER = 'juan';
const LOCAL = { user: LOCAL_USER, password: 'juan', name: 'Juan', role: 'both' as const };

const KEY = 'fitmeasures:session';
const USERS_KEY = 'fitmeasures:users';
/** El perfil de cada cuenta. Aparte, para poder cambiar también el del usuario local */
const ROLES_KEY = 'fitmeasures:roles';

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

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
const accounts = () => read<Account[]>(USERS_KEY, []);
const clean = (user: string) => user.trim().toLowerCase();

function current(): User | null {
  const saved = localStorage.getItem(KEY);
  const found = saved === LOCAL.user ? LOCAL : accounts().find((a) => a.user === saved);
  if (!found) return null;
  const role = read<Record<string, Role>>(ROLES_KEY, {})[found.user];
  return { user: found.user, name: found.name, role: role in ROLES ? role : found === LOCAL ? LOCAL.role : null };
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** La contraseña no se guarda, solo su huella. `crypto.subtle` pide https o localhost. */
async function hashOf(password: string, salt: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 210000, salt: encoder.encode(salt) }, key, 256);
  return toHex(new Uint8Array(bits));
}

export async function signIn(name: string, password: string) {
  const user = clean(name);
  const account = accounts().find((a) => a.user === user);
  const valid = user === LOCAL.user ? password === LOCAL.password : !!account && account.hash === (await hashOf(password, account.salt));
  if (!valid) return false;
  localStorage.setItem(KEY, user);
  notify();
  return true;
}

/** Crea la cuenta y entra. Falso si ya hay una con ese correo. */
export async function signUp(name: string, email: string, password: string) {
  const user = clean(email);
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashOf(password, salt);
  if (accounts().some((a) => a.user === user)) return false;
  localStorage.setItem(USERS_KEY, JSON.stringify([...accounts(), { user, name: name.trim(), salt, hash }]));
  localStorage.setItem(KEY, user);
  notify();
  return true;
}

export function signOut() {
  localStorage.removeItem(KEY);
  notify();
}

export function setRole(user: string, role: Role) {
  localStorage.setItem(ROLES_KEY, JSON.stringify({ ...read(ROLES_KEY, {}), [user]: role }));
  notify();
}

export function useSession() {
  // undefined: todavía no se sabe (render del servidor)
  const saved = useSyncExternalStore(subscribe, () => JSON.stringify(current()), () => undefined);
  const user = useMemo<User | null | undefined>(() => saved && JSON.parse(saved), [saved]);
  return { user };
}

/** Lo que usa el perfil de quien ha entrado: `food` para la comida y `training` para el entrenamiento */
export function useAccess() {
  const role = useSession().user?.role ?? null;
  return useMemo(() => ({ role, ...accessOf(role) }), [role]);
}
