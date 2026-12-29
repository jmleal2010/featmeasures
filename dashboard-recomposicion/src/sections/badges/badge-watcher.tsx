'use client';

import type { TrackedClient } from 'src/types/coach';

import { useRef, useEffect } from 'react';

import { isTracked } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { awardTitle, clientAwards } from 'src/lib/badges';

import { toast } from 'src/components/snackbar';

import { useAccess } from 'src/auth/session';

import { Medal } from './medal';

/** Avisa cuando un cambio hace que un cliente gane una insignia. */
export function BadgeWatcher() {
  const { state } = useCoach();
  const { food } = useAccess();
  const previous = useRef<TrackedClient[]>(state.clients.filter(isTracked));

  useEffect(() => {
    const before = previous.current;
    const clients = state.clients.filter(isTracked);
    previous.current = clients;
    const changed = clients.filter((c) => before.some((b) => b.id === c.id && b !== c));
    // Si cambian varios a la vez es que se ha recuperado una copia: no hay nada que celebrar
    if (changed.length !== 1 || document.hidden) return;
    const [client] = changed;
    const had = new Set(clientAwards(before.find((b) => b.id === client.id)!, food).map(awardTitle));
    clientAwards(client, food)
      .filter((award) => !had.has(awardTitle(award)))
      // Si gana varios niveles de la misma, solo el más alto
      .filter((award) => award.level === award.badge.level)
      .slice(0, 3)
      .forEach((award) =>
        toast(`${client.name} gana una insignia`, {
          id: `${client.id}|${awardTitle(award)}`,
          description: awardTitle(award),
          icon: <Medal icon={award.badge.icon} level={award.level} size={36} />,
          duration: 6000,
        })
      );
  }, [state.clients, food]);

  return null;
}
