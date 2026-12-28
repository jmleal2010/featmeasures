'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';

import { num, fDate } from 'src/lib/format';
import { currentGoals } from 'src/lib/habits';
import { useProgress } from 'src/store/progress-context';
import { awardTitle, TOTAL_LEVELS, clientAwards, clientBadges } from 'src/lib/badges';

import { Iconify } from 'src/components/iconify';

import { Page } from '../common/ui';
import { AccentCard } from '../common/widgets';
import { BadgeSections } from './badge-sections';
import { GoalsDialog } from '../habits/goals-dialog';

export function BadgesView() {
  const { client, state } = useProgress();
  const [open, setOpen] = useState(false);
  const awards = clientAwards(client);
  const [last] = awards;
  const streak = clientBadges(client).find((b) => b.id === 'streak')!;
  const goals = currentGoals(state);

  return (
    <Page
      title="Insignias"
      description={`Premios que ${client.name} gana al cumplir sus metas. Salen solos de sus mediciones, sus fotos y su registro diario.`}
      action={<Button variant="contained" startIcon={<Iconify icon="solar:target-bold" />} onClick={() => setOpen(true)}>Metas</Button>}
    >
      <Stack spacing={5}>
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
          <AccentCard icon="solar:cup-star-bold" color="warning" label="Premios conseguidos" value={`${num(awards.length)} de ${num(TOTAL_LEVELS)}`} />
          <AccentCard icon="solar:medal-ribbon-star-bold" color="primary" label={last ? `Último, el ${fDate(last.date)}` : 'Último premio'} value={last ? awardTitle(last) : '—'} />
          <AccentCard icon="solar:fire-bold" color="error" label="Racha de registro" value={streak.progress} />
        </Box>
        {goals.weight === null && (
          <Alert severity="info" action={<Button color="inherit" size="small" onClick={() => setOpen(true)}>Ponerlo</Button>}>
            Ponle un peso objetivo para que pueda ganar las insignias de peso.
          </Alert>
        )}
        <BadgeSections />
      </Stack>
      <GoalsDialog open={open} onClose={() => setOpen(false)} />
    </Page>
  );
}
