'use client';

import type { Task } from 'src/lib/today';
import type { LabelColor } from 'src/components/label';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { todayTasks } from 'src/lib/today';
import { useCoach } from 'src/store/coach-context';

import { Label } from 'src/components/label';

import { useAccess } from 'src/auth/session';

import { ClientAvatar } from '../clients/parts';
import { useClientPanel } from '../clients/client-panel';
import { useOpenReview } from '../reviews/review-dialog';

const KINDS: Record<Task['kind'], { color: LabelColor; action: string }> = {
  review: { color: 'warning', action: 'Revisar' },
  measurement: { color: 'info', action: 'Anotar' },
  plan: { color: 'secondary', action: 'Ver plan' },
  payment: { color: 'error', action: 'Ver cobros' },
};

const plural = (n: number, one: string, many: string) => n > 0 && `${n} ${n === 1 ? one : many}`;

/** La franja de avisos del panel. Solo sale si hay algo pendiente; la lista se abre aparte para no mover el resto. */
export function TodayAlert() {
  const { state } = useCoach();
  const { food } = useAccess();
  const router = useRouter();
  const openClient = useClientPanel();
  const openReview = useOpenReview();
  const [open, setOpen] = useState(false);
  const tasks = useMemo(() => todayTasks(state, food), [state, food]);
  if (!tasks.length) return null;

  const reviews = tasks.filter((t) => t.kind === 'review');
  const count = (kind: Task['kind']) => tasks.filter((t) => t.kind === kind).length;
  const others = [
    plural(count('measurement'), 'medición por hacer', 'mediciones por hacer'),
    plural(count('plan'), 'plan que se acaba', 'planes que se acaban'),
    plural(count('payment'), 'cliente con cobros vencidos', 'clientes con cobros vencidos'),
  ].filter(Boolean).join(', ');

  const go = ({ kind, client }: Task) => {
    setOpen(false);
    if (kind === 'review') openReview(client.id, true);
    if (kind === 'measurement') router.push(`${paths.client(client.id).progress}?nueva=1`);
    if (kind === 'plan') openClient(client.id, 'plan');
    if (kind === 'payment') router.push(paths.dashboard.billing);
  };

  return (
    <>
      <Alert severity="warning" sx={{ mb: 3 }} action={<Button size="small" color="inherit" onClick={() => setOpen(true)}>Ver lista</Button>}>
        {!!reviews.length && `${food ? 'Revisa los macros de' : 'Revisa a'} ${reviews.slice(0, 3).map((t) => t.client.name).join(', ')}${reviews.length > 3 ? ` y ${reviews.length - 3} más` : ''}: su última medición pide una decisión. `}
        {others && `${reviews.length ? 'También tienes' : 'Para hoy tienes'} ${others}.`}
      </Alert>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Para hoy</DialogTitle>
        <DialogContent>
          <Box component="ul" sx={{ p: 0, m: 0, gap: 2.5, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
            {tasks.map((t) => (
              <Box component="li" key={`${t.kind}${t.client.id}`} sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                <ClientAvatar client={t.client} />
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
                    <Typography variant="subtitle2" component="span">{t.client.name}</Typography>
                    <Label color={KINDS[t.kind].color}>{t.title}</Label>
                  </Box>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>{t.text}</Typography>
                </Box>
                <Button size="small" variant="outlined" color="inherit" aria-label={`${KINDS[t.kind].action}: ${t.client.name}`} onClick={() => go(t)} sx={{ flexShrink: 0 }}>{KINDS[t.kind].action}</Button>
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          {reviews.length > 1 && <Button variant="soft" color="primary" onClick={() => go(reviews[0])}>Revisar los {reviews.length} seguidos</Button>}
          <Button variant="outlined" color="inherit" onClick={() => setOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
