'use client';

import type { Notice } from 'src/types/coach';

import { useMemo, useCallback } from 'react';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/lib/format';
import { noticeId } from 'src/lib/notices';
import { pendingReviews } from 'src/lib/review';
import { useCoach } from 'src/store/coach-context';

import { Label } from 'src/components/label';

import { useAccess } from 'src/auth/session';

import { ClientAvatar } from '../clients/parts';
import { KIND_SEVERITY, useOpenReview } from './review-dialog';

/** Los avisos que aún esperan una decisión */
export function usePendingNotices() {
  const { state } = useCoach();
  const { food } = useAccess();
  return useMemo(() => new Set(pendingReviews(state, food).map((r) => noticeId(r.client.id, r.measurement))), [state, food]);
}

/** Si falta decidir, abre la revisión. Si no, el historial del cliente. */
export function useOpenNotice() {
  const router = useRouter();
  const pending = usePendingNotices();
  const openReview = useOpenReview();
  return useCallback(
    (n: Notice) => (pending.has(n.id) ? openReview(n.clientId) : router.push(paths.client(n.clientId).history)),
    [router, pending, openReview]
  );
}

export function KindLabel({ kind }: { kind: Notice['kind'] }) {
  if (kind === 'approve') return <Label color="info">Por aprobar</Label>;
  return <Label color={KIND_SEVERITY[kind]}>{{ fix: 'Medición cambiada', away: 'Se desvía', over: 'Objetivo superado', goal: 'Objetivo cumplido' }[kind]}</Label>;
}

export function NoticeStatus({ notice }: { notice: Notice }) {
  if (usePendingNotices().has(notice.id)) return <KindLabel kind={notice.kind} />;
  return notice.reviewed ? <Label color="success">Revisado</Label> : <Label>Cerrado</Label>;
}

/** Un aviso, como los del panel lateral de Minimals */
export function NoticeItem({ notice, onOpen }: { notice: Notice; onOpen: () => void }) {
  const { state } = useCoach();
  const waiting = usePendingNotices().has(notice.id);
  const client = state.clients.find((c) => c.id === notice.clientId);
  if (!client) return null;
  return (
    <ButtonBase onClick={onOpen} sx={{ p: 2.5, gap: 2, width: 1, display: 'flex', textAlign: 'left', alignItems: 'flex-start', borderBottom: (theme) => `dashed 1px ${theme.vars.palette.divider}`, '&:hover': { bgcolor: 'action.hover' } }}>
      <ClientAvatar client={client} />
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography variant="subtitle2" sx={{ color: waiting ? 'text.primary' : 'text.secondary' }}>{client.name}: {notice.title.charAt(0).toLowerCase() + notice.title.slice(1)}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, mb: 1, color: 'text.secondary' }}>{notice.text}</Typography>
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
          <NoticeStatus notice={notice} />
          <Typography variant="caption" sx={{ color: 'text.disabled' }}>Medición del {fDate(notice.date)}</Typography>
        </Box>
      </Box>
    </ButtonBase>
  );
}
