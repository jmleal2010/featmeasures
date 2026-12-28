'use client';

import type { Client, ClientStatus } from 'src/types/coach';

import { useState, useCallback } from 'react';

import { withLog } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';

import { toast } from 'src/components/snackbar';

import { StatusContext } from './status-context';
import { ClientFormDialog } from './client-form';
import { AssignDialog } from '../plans/assign-dialog';

const CHANGES: Record<ClientStatus, { log: string; toast: string }> = {
  pending: { log: 'Pasa a estar pendiente', toast: 'queda pendiente' },
  active: { log: 'Pasa a estar activo', toast: 'está activo' },
  paused: { log: 'En pausa', toast: 'está en pausa' },
};

export function ClientStatusProvider({ children }: { children: React.ReactNode }) {
  const { state, updateClient } = useCoach();
  const [completing, setCompleting] = useState<{ id: string; status: ClientStatus } | null>(null);
  const [offering, setOffering] = useState<{ id: string; planId: string } | null>(null);

  const change = useCallback(
    (client: Client, status: ClientStatus) => {
      if (client.status === status) return;
      if (status !== 'pending' && !client.state) {
        setCompleting({ id: client.id, status });
        return;
      }
      updateClient(client.id, (c) => withLog({ ...c, status, interest: status === 'pending' ? c.interest : null }, CHANGES[status].log));
      toast.success(`${client.name} ${CHANGES[status].toast}`);
      // Ya se sabía qué plan quería: se ofrece contratarlo
      if (status === 'active' && client.interest?.planId && !client.plan) setOffering({ id: client.id, planId: client.interest.planId });
    },
    [updateClient]
  );

  const incomplete = state.clients.find((c) => c.id === completing?.id);
  const buyer = state.clients.find((c) => c.id === offering?.id);
  const plan = state.plans.find((p) => p.id === offering?.planId);

  return (
    <StatusContext.Provider value={change}>
      {children}
      <ClientFormDialog open={!!incomplete} client={incomplete} activateAs={completing?.status} onClose={() => setCompleting(null)} />
      <AssignDialog open={!!buyer && !!plan} client={buyer} plan={plan} onClose={() => setOffering(null)} />
    </StatusContext.Provider>
  );
}
