'use client';

import type { Role } from 'src/lib/roles';
import type { Client, CoachState } from 'src/types/coach';

import { useRef, useMemo, useState, useEffect, useContext, useCallback, createContext } from 'react';

import { accessOf } from 'src/lib/roles';
import { withNotices } from 'src/lib/notices';

import { LoadingScreen } from 'src/components/loading-screen';

import { useSession, LOCAL_USER } from 'src/auth/session';

import { repositoryOf } from './repository';
import { createNew, createSeed } from './seed';

// ----------------------------------------------------------------------

/** No se ha podido leer lo guardado, o los últimos cambios no se han guardado */
type Problem = 'load' | 'save' | null;

type ContextValue = {
  state: CoachState;
  problem: Problem;
  update: (fn: (state: CoachState) => CoachState) => void;
  updateClient: (id: string, fn: (client: Client) => Client) => void;
  /** Como `update`, pero guarda antes de cambiar nada y falla si no cabe */
  restore: (fn: (state: CoachState) => CoachState) => Promise<void>;
};

const CoachContext = createContext<ContextValue | null>(null);

/** Al cambiar de cuenta o de perfil se vuelve a leer todo */
export function CoachProvider({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  if (!user) return <LoadingScreen />;
  return <AccountProvider key={`${user.user}:${user.role}`} user={user.user} role={user.role}>{children}</AccountProvider>;
}

type AccountProps = { user: string; role: Role | null; children: React.ReactNode };

function AccountProvider({ user, role, children }: AccountProps) {
  const { food } = accessOf(role);
  const [repository] = useState(() => repositoryOf(user));
  const [state, setState] = useState<CoachState | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const canSave = useRef(false);
  /** Lo último leído del almacén: guardarlo otra vez haría que dos pestañas se avisaran sin fin */
  const stored = useRef<CoachState | null>(null);
  const unsaved = useRef(false);

  useEffect(() => {
    const access = accessOf(role);
    const start = () => (user === LOCAL_USER ? createSeed(repository.loadLegacy()) : createNew(access));
    repository
      .load()
      .then((saved) => {
        canSave.current = true;
        stored.current = saved;
        setState(withNotices(saved ?? start(), food));
      })
      .catch(() => {
        // No se sobrescribe lo guardado: podría recuperarse a mano
        setProblem('load');
        setState(withNotices({ ...createNew(access), clients: [], payments: [], events: [] }, food));
      });
    return repository.subscribe((saved) => {
      // Lo que no se ha podido guardar solo está aquí: no se pierde por un cambio de otra pestaña
      if (unsaved.current) return;
      stored.current = saved;
      setState(saved);
    });
  }, [repository, user, role, food]);

  useEffect(() => {
    if (!state || !canSave.current || state === stored.current) return;
    repository
      .save(state)
      .then(() => {
        unsaved.current = false;
        setProblem(null);
      })
      .catch(() => {
        unsaved.current = true;
        setProblem('save');
      });
  }, [state, repository]);

  useEffect(() => {
    if (problem !== 'save') return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [problem]);

  const update = useCallback<ContextValue['update']>(
    (fn) => setState((prev) => (prev ? withNotices(fn(prev), food) : prev)),
    [food]
  );
  const updateClient = useCallback<ContextValue['updateClient']>(
    (id, fn) => update((prev) => ({ ...prev, clients: prev.clients.map((c) => (c.id === id ? fn(c) : c)) })),
    [update]
  );
  const restore = useCallback<ContextValue['restore']>(
    async (fn) => {
      if (!state) return;
      const next = withNotices(fn(state), food);
      if (canSave.current) {
        await repository.save(next);
        stored.current = next;
        unsaved.current = false;
        setProblem(null);
      }
      setState(next);
    },
    [state, repository, food]
  );
  const value = useMemo(() => (state ? { state, problem, update, updateClient, restore } : null), [state, problem, update, updateClient, restore]);

  if (!value) return <LoadingScreen />;

  return <CoachContext.Provider value={value}>{children}</CoachContext.Provider>;
}

export function useCoach() {
  const context = useContext(CoachContext);
  if (!context) throw new Error('useCoach debe usarse dentro de CoachProvider');
  return context;
}
