'use client';

import type { Badge } from 'src/lib/badges';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { num, fDate } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';
import { LEVELS, clientBadges, BADGE_CATEGORIES } from 'src/lib/badges';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAccess } from 'src/auth/session';

import { Medal } from './medal';

/** Todas las insignias por grupos. `compact`: una por fila, para la ventana lateral */
export function BadgeSections({ compact }: { compact?: boolean }) {
  const { client } = useProgress();
  const { food } = useAccess();
  const badges = clientBadges(client, food);
  return (
    <Stack spacing={compact ? 3 : 5}>
      {Object.entries(BADGE_CATEGORIES).map(([category, title]) => (
        <section key={category}>
          <Typography variant="h6" component="h2" sx={{ mb: 2 }}>{title}</Typography>
          <Box sx={{ gap: compact ? 2 : 3, display: 'grid', gridTemplateColumns: compact ? '1fr' : { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' } }}>
            {badges.filter((b) => b.category === category).map((badge) => <BadgeCard key={badge.id} badge={badge} />)}
          </Box>
        </section>
      ))}
    </Stack>
  );
}

function BadgeCard({ badge }: { badge: Badge }) {
  const last = badge.tiers.findLast((t) => t.date);
  const single = badge.tiers.length === 1;
  return (
    <Card sx={{ p: 3, gap: 2.5, height: 1, display: 'flex', alignItems: 'flex-start' }}>
      <Medal icon={badge.icon} level={badge.level} />
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="subtitle1" component="h3">{badge.title}</Typography>
          {badge.level && <Label color={badge.level === 'gold' ? 'warning' : 'default'}>{single ? 'Conseguida' : LEVELS[badge.level]}</Label>}
        </Box>
        <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>{badge.description}</Typography>

        {badge.percent !== null && (
          <LinearProgress variant="determinate" color={badge.color} value={badge.percent} aria-label={`Avance de ${badge.title}`} sx={{ mt: 2, height: 6 }} />
        )}
        <Typography variant="caption" component="p" sx={{ mt: 1, color: 'text.secondary' }}>{badge.progress}</Typography>
        {last?.date && <Typography variant="caption" component="p" sx={{ color: 'text.disabled' }}>{single ? 'Conseguida' : LEVELS[last.level]} el {fDate(last.date)}</Typography>}

        {!single && (
          <Box sx={{ mt: 1.5, gap: 1.5, display: 'flex', flexWrap: 'wrap' }}>
            {badge.tiers.map((t) => (
              <Tooltip key={t.level} title={t.date ? `${LEVELS[t.level]}: ${fDate(t.date)}` : `${LEVELS[t.level]}: pendiente`}>
                <Box component="span" sx={{ gap: 0.5, display: 'inline-flex', alignItems: 'center', typography: 'caption', color: t.date ? 'text.primary' : 'text.disabled' }}>
                  <Iconify width={16} icon={t.date ? 'solar:check-circle-bold' : 'solar:lock-keyhole-bold'} sx={{ color: t.date ? 'success.main' : 'inherit' }} />
                  {num(t.at)} {badge.unit === '%' ? '%' : badge.unit === 'cm' ? 'cm' : ''}
                </Box>
              </Tooltip>
            ))}
          </Box>
        )}
      </Box>
    </Card>
  );
}
