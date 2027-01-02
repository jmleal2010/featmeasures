'use client';

import type { Task } from 'src/lib/today';
import type { LabelColor } from 'src/components/label';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { todayTasks } from 'src/lib/today';
import { useCoach } from 'src/store/coach-context';

import { Label } from 'src/components/label';

import { useAccess } from 'src/auth/session';

import { ClientAvatar } from '../clients/parts';
import { useClientPanel } from '../clients/client-panel';
import { useOpenReview } from '../reviews/review-dialog';

const KINDS: Record<Task['kind'], { label: string; color: LabelColor; action: string }> = {
  review: { label: 'Revisar', color: 'warning', action: 'Revisar' },
  measurement: { label: 'Medición', color: 'info', action: 'Anotar' },
  plan: { label: 'Plan', color: 'secondary', action: 'Ver plan' },
  payment: { label: 'Cobro', color: 'error', action: 'Ver cobros' },
};
const SHOWN = 6;

/** Lo primero del día: a quién atender y el botón para hacerlo */
export function TodayCard() {
  const { state } = useCoach();
  const { food } = useAccess();
  const router = useRouter();
  const openClient = useClientPanel();
  const openReview = useOpenReview();
  const [all, setAll] = useState(false);
  const tasks = useMemo(() => todayTasks(state, food), [state, food]);
  const reviews = tasks.filter((t) => t.kind === 'review');

  const go = ({ kind, client }: Task) => {
    if (kind === 'review') openReview(client.id, true);
    if (kind === 'measurement') router.push(`${paths.client(client.id).progress}?nueva=1`);
    if (kind === 'plan') openClient(client.id, 'plan');
    if (kind === 'payment') router.push(paths.dashboard.billing);
  };

  return (
    <Card>
      <CardHeader
        title="Para hoy"
        subheader={tasks.length ? `${tasks.length} ${tasks.length === 1 ? 'cosa pendiente' : 'cosas pendientes'}` : 'Lo que necesite tu atención saldrá aquí'}
        action={reviews.length > 1 && <Button size="small" variant="contained" onClick={() => go(reviews[0])}>Revisar los {reviews.length} seguidos</Button>}
        sx={{ '& .MuiCardHeader-action': { m: 0 } }}
      />
      <Box component="ul" sx={{ m: 0, p: 3, gap: 2.5, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
        {(all ? tasks : tasks.slice(0, SHOWN)).map((t) => (
          <Box component="li" key={`${t.kind}${t.client.id}`} sx={{ gap: 2, display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, alignItems: 'center' }}>
            <ClientAvatar client={t.client} />
            <Box sx={{ minWidth: 0, flex: '1 1 180px' }}>
              <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
                <Typography variant="subtitle2" component="span">{t.client.name}</Typography>
                <Label color={KINDS[t.kind].color}>{KINDS[t.kind].label}</Label>
              </Box>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}><strong>{t.title}.</strong> {t.text}</Typography>
            </Box>
            <Button size="small" variant="outlined" color="inherit" aria-label={`${KINDS[t.kind].action}: ${t.client.name}`} onClick={() => go(t)} sx={{ flexShrink: 0 }}>{KINDS[t.kind].action}</Button>
          </Box>
        ))}
        {!tasks.length && <Typography component="li" variant="body2">Estás al día: no hay revisiones, mediciones ni cobros esperando.</Typography>}
        {tasks.length > SHOWN && !all && <li><Button size="small" color="inherit" onClick={() => setAll(true)}>Ver {tasks.length - SHOWN} más</Button></li>}
      </Box>
    </Card>
  );
}
