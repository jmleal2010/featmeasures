'use client';

import { useRef, useEffect } from 'react';

import Button from '@mui/material/Button';

import { useCoach } from 'src/store/coach-context';

import { toast } from 'src/components/snackbar';

import { useAccess } from 'src/auth/session';

import { useOpenReview } from './review-dialog';

/** Enseña al momento cada aviso nuevo. Después sigue guardado en la campana. */
export function ReviewWatcher() {
  const { state: { notices, clients } } = useCoach();
  const { food } = useAccess();
  const openReview = useOpenReview();
  // Los que ya se han enseñado no vuelven a salir, aunque los datos vayan y vengan
  const seen = useRef(new Set(notices.map((n) => n.id)));

  useEffect(() => {
    const fresh = notices.filter((n) => !seen.current.has(n.id));
    fresh.forEach((n) => seen.current.add(n.id));
    // Si salen varios a la vez es que se ha recuperado una copia. Con varias pestañas, solo en la que se está mirando.
    if (fresh.length !== 1 || document.hidden) return;
    const [{ id, clientId, kind, title, text }] = fresh;
    const show = kind === 'approve' ? toast.info : toast.warning;
    show(`${food ? 'Revisa los macros de' : 'Revisa a'} ${clients.find((c) => c.id === clientId)?.name}`, {
      id,
      description: `${title}. ${text}`,
      duration: 10000,
      action: <Button size="small" color="inherit" onClick={() => { toast.dismiss(); openReview(clientId); }}>Revisar</Button>,
    });
  }, [notices, clients, food, openReview]);

  return null;
}
