'use client';

import type { Role } from 'src/lib/roles';
import type { Client, CoachState } from 'src/types/coach';

import { useRef, useMemo, useState, useEffect, useContext, useCallback, createContext } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';

import { accessOf } from 'src/lib/roles';
import { withNotices } from 'src/lib/notices';

import { LoadingScreen } from 'src/components/loading-screen';

import { useSession, LOCAL_USER } from 'src/auth/session';

import { repositoryOf } from './repository';
import { createNew, createSeed } from './seed';

// ----------------------------------------------------------------------

type ContextValue = {
  state: CoachState;
  update: (fn: (state: CoachState) => CoachState) => void;
  updateClient: (id: string, fn: (client: Client) => Client) => void;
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
  const [error, setError] = useState('');
  const canSave = useRef(false);
  /** Lo último leído del almacén: guardarlo otra vez haría que dos pestañas se avisaran sin fin */
  const stored = useRef<CoachState | null>(null);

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
        setError('No he podido leer los datos guardados. Los cambios de esta sesión no se guardarán.');
        setState(withNotices({ ...createNew(access), clients: [], payments: [], events: [] }, food));
      });
    return repository.subscribe((saved) => {
      stored.current = saved;
      setState(saved);
    });
  }, [repository, user, role, food]);

  useEffect(() => {
    if (!state || !canSave.current || state === stored.current) return;
    repository
      .save(state)
      .catch(() => setError('No se han podido guardar los cambios. Descarga una copia en Archivos.'));
  }, [state, repository]);

  const update = useCallback<ContextValue['update']>(
    (fn) => setState((prev) => (prev ? withNotices(fn(prev), food) : prev)),
    [food]
  );
  const updateClient = useCallback<ContextValue['updateClient']>(
    (id, fn) => update((prev) => ({ ...prev, clients: prev.clients.map((c) => (c.id === id ? fn(c) : c)) })),
    [update]
  );
  const value = useMemo(() => (state ? { state, update, updateClient } : null), [state, update, updateClient]);

  if (!value) return <LoadingScreen />;

  return (
    <CoachContext.Provider value={value}>
      {error && (
        <Box sx={{ position: 'fixed', bottom: 16, left: 16, right: 16, zIndex: 2000 }}>
          <Alert severity="error" variant="filled">{error}</Alert>
        </Box>
      )}
      {children}
    </CoachContext.Provider>
  );
}

export function useCoach() {
  const context = useContext(CoachContext);
  if (!context) throw new Error('useCoach debe usarse dentro de CoachProvider');
  return context;
}
