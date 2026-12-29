'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';
import LinearProgress from '@mui/material/LinearProgress';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { fDate } from 'src/lib/format';
import { isTracked } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { useProgress } from 'src/store/progress-context';
import { topAwards, awardTitle, totalLevels, clientAwards, clientBadges } from 'src/lib/badges';

import { useAccess } from 'src/auth/session';

import { Medal } from './medal';
import { useClientPanel } from '../clients/client-panel';

/** Panel del cliente: lo último ganado y lo que tiene más cerca */
export function BadgesCard() {
  const { client } = useProgress();
  const { food } = useAccess();
  const awards = clientAwards(client, food);
  const closest = clientBadges(client, food)
    .filter((b) => b.percent)
    .sort((a, b) => b.percent! - a.percent!)[0];
  return (
    <Card>
      <CardHeader
        title="Insignias"
        subheader={`${awards.length} de ${totalLevels(food)} premios conseguidos`}
        action={<Button component={RouterLink} href={paths.client(client.id).badges} size="small">Ver todas</Button>}
      />
      <Box sx={{ p: 3, gap: 3, display: 'flex', flexDirection: 'column' }}>
        {awards.length ? (
          <Box component="ul" sx={{ m: 0, p: 0, gap: 1.5, display: 'grid', listStyle: 'none', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            {topAwards(client, food).slice(0, 3).map((a) => (
              <Box component="li" key={`${a.badge.id}${a.level}`} sx={{ gap: 1, display: 'flex', textAlign: 'center', alignItems: 'center', flexDirection: 'column' }}>
                <Medal icon={a.badge.icon} level={a.level} size={56} />
                <Typography variant="caption">{awardTitle(a)}</Typography>
              </Box>
            ))}
          </Box>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Aún no tiene ninguna. La primera llega con sus hábitos y mediciones.</Typography>
        )}
        {closest && (
          <div>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Más cerca: {closest.title}</Typography>
            <LinearProgress variant="determinate" color={closest.color} value={closest.percent!} aria-label={`Avance de ${closest.title}`} sx={{ height: 6 }} />
            <Typography variant="caption" component="p" sx={{ mt: 1, color: 'text.secondary' }}>{closest.progress}</Typography>
          </div>
        )}
      </Box>
    </Card>
  );
}

/** Panel general: las últimas insignias de todos los clientes */
export function LatestBadgesCard() {
  const { state } = useCoach();
  const { food } = useAccess();
  const openClient = useClientPanel();
  const latest = state.clients
    .filter(isTracked)
    .flatMap((client) => topAwards(client, food).map((award) => ({ client, award })))
    .sort((a, b) => b.award.date.localeCompare(a.award.date))
    .slice(0, 4);
  return (
    <Card>
      <CardHeader title="Últimas insignias" subheader="Lo que van consiguiendo tus clientes" />
      <Box component="ul" sx={{ m: 0, p: 2, gap: 0.5, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
        {latest.map(({ client, award }) => (
          <li key={`${client.id}${award.badge.id}${award.level}`}>
            <ButtonBase onClick={() => openClient(client.id, 'badges')} sx={{ p: 1, gap: 2, width: 1, borderRadius: 1, textAlign: 'left', justifyContent: 'flex-start', '&:hover': { bgcolor: 'action.hover' } }}>
              <Medal icon={award.badge.icon} level={award.level} size={40} />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" noWrap>{client.name}</Typography>
                <Typography variant="caption" component="p" noWrap sx={{ color: 'text.secondary' }}>{awardTitle(award)} · {fDate(award.date)}</Typography>
              </Box>
            </ButtonBase>
          </li>
        ))}
        {!latest.length && <Typography component="li" variant="body2" sx={{ p: 1, color: 'text.secondary' }}>Todavía nadie ha ganado ninguna.</Typography>}
      </Box>
    </Card>
  );
}
