'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useCoach } from 'src/store/coach-context';
import { eventWhen, planColor, EVENT_TYPES, upcomingEvents } from 'src/lib/coach';

import { EventDialog } from '../calendar/event-dialog';

/** Próximas citas, de todos o de un solo cliente */
export function AppointmentsCard({ clientId }: { clientId?: string }) {
  const { state } = useCoach();
  const [eventId, setEventId] = useState<string | null>(null); // '' es una cita nueva
  const upcoming = upcomingEvents(state).filter((e) => !clientId || e.clientId === clientId);
  return (
    <Card>
      <CardHeader
        title="Próximas citas"
        action={
          clientId ? (
            <Button size="small" onClick={() => setEventId('')}>Nueva cita</Button>
          ) : (
            <Button component={RouterLink} href={paths.dashboard.calendar} size="small">Ver calendario</Button>
          )
        }
      />
      <Box component="ul" sx={{ m: 0, p: 2, gap: 0.5, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
        {upcoming.slice(0, 5).map((e) => {
          const color = planColor(state, state.clients.find((c) => c.id === e.clientId));
          return (
            <li key={e.id}>
              <ButtonBase onClick={() => setEventId(e.id)} sx={{ p: 1, gap: 2, width: 1, borderRadius: 1, textAlign: 'left', justifyContent: 'flex-start', '&:hover': { bgcolor: 'action.hover' } }}>
                <Box sx={{ width: 4, height: 40, flexShrink: 0, borderRadius: 1, bgcolor: color ? `${color}.main` : 'grey.500' }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" noWrap>{e.title}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>{eventWhen(e)} · {EVENT_TYPES[e.type]}</Typography>
                </Box>
              </ButtonBase>
            </li>
          );
        })}
        {!upcoming.length && <Typography component="li" variant="body2" sx={{ p: 1, color: 'text.secondary' }}>No hay citas próximas.</Typography>}
      </Box>
      <EventDialog
        open={eventId !== null}
        event={state.events.find((e) => e.id === eventId) ?? (clientId ? { clientId } : undefined)}
        onClose={() => setEventId(null)}
      />
    </Card>
  );
}
