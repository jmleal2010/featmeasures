'use client';

import type { Client } from 'src/types/coach';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { fCurrency } from 'src/utils/format-number';

import { useCoach } from 'src/store/coach-context';
import { num, fDate, signed } from 'src/lib/format';
import { DashboardContent } from 'src/layouts/dashboard';
import {
  todayISO,
  isActive,
  accounts,
  incomeOfMonth,
  upcomingEvents,
  latestMeasurements,
} from 'src/lib/coach';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useSession } from 'src/auth/session';

import { TodayCard } from './today-card';
import { ClientTable } from '../clients/client-table';
import { AppointmentsCard } from './appointments-card';
import { LatestBadgesCard } from '../badges/badges-card';
import { useClientPanel } from '../clients/client-panel';
import { ClientFormDialog } from '../clients/client-form';
import { PlanLabel, ClientAvatar } from '../clients/parts';

// ----------------------------------------------------------------------

/** Inicio: a quién atender hoy. Las cuentas con detalle están en Cobros. */
export function DashboardView() {
  const { user } = useSession();
  const { state } = useCoach();
  const openClient = useClientPanel();
  const [creating, setCreating] = useState(false);

  const today = todayISO();
  const { clients, payments } = state;
  const active = clients.filter(isActive);
  const { pending, overdue } = accounts(state, today);
  const week = upcomingEvents(state).filter((e) => dayjs(e.start).isBefore(dayjs().add(7, 'day')));
  const measured = latestMeasurements(active).slice(0, 4);
  const newClients = active.filter((c) => c.createdAt.startsWith(today.slice(0, 7))).length;

  return (
    <DashboardContent maxWidth="xl">
      <Box sx={{ gap: 2, mb: { xs: 3, md: 5 }, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" component="h1">Hola, {user?.name} 👋</Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            {num(active.length)} {active.length === 1 ? 'cliente activo' : 'clientes activos'}{newClients > 0 && `, ${newClients} ${newClients === 1 ? 'nuevo' : 'nuevos'} este mes`}. {week.length ? `Tienes ${week.length} ${week.length === 1 ? 'cita' : 'citas'} en los próximos 7 días.` : 'No tienes citas en los próximos 7 días.'}
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setCreating(true)}>Nuevo cliente</Button>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7, lg: 8 }}>
          <Stack spacing={3}>
            <TodayCard />
          <CardHeader title="Últimas mediciones" subheader="Pulsa una para abrir la ficha del cliente" sx={{ p: 0 }} />
          <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))',  } }}>
            {measured.map((m) => (
              <MeasurementCard key={`${m.client.id}${m.measurement.date}`} {...m} onOpen={() => openClient(m.client.id, 'progress')} />
            ))}
          </Box>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 5, lg: 4 }}>
          <Stack spacing={3}>
            <AppointmentsCard />
            <Card>
              <CardHeader title="Cobros" action={<Button component={RouterLink} href={paths.dashboard.billing} size="small">Ver todo</Button>} />
              <Box component="dl" sx={{ m: 0, p: 3, gap: 1.5, display: 'flex', flexDirection: 'column' }}>
                {[['Cobrado este mes', incomeOfMonth(payments, today.slice(0, 7))], ['Pendiente', pending], ['Vencido', overdue]].map(([label, amount]) => (
                  <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography component="dt" variant="body2" sx={{ color: 'text.secondary' }}>{label}</Typography>
                    <Typography component="dd" variant="subtitle2" sx={{ m: 0 }}>{fCurrency(Number(amount))}</Typography>
                  </Box>
                ))}
              </Box>
            </Card>
          </Stack>
        </Grid>

        <Grid size={12}>
          <ClientTable
            title="Clientes"
            subheader="Seguimiento y facturación de cada uno"
            clients={clients}
            action={<Button component={RouterLink} href={paths.dashboard.clients} size="small" color="inherit" endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} sx={{ ml: -0.5 }} />}>Ver todos</Button>}
          />
        </Grid>
        <Grid size={12}><LatestBadgesCard /></Grid>
      </Grid>

      <ClientFormDialog open={creating} onClose={() => setCreating(false)} onCreated={openClient} />
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------

type MeasurementCardProps = ReturnType<typeof latestMeasurements>[number] & { client: Client; onOpen: () => void };

/** Tarjeta de BookingNewest */
function MeasurementCard({ client, measurement, change, waistChange, lean, fat, onOpen }: MeasurementCardProps) {
  const rows = [
    ['Cintura', `${num(measurement.waist, 1)} cm`, waistChange === null ? null : `${signed(waistChange)} cm`],
    ['Masa magra', lean === null ? '—' : `${num(lean, 1)} kg`, null],
    ['Grasa', fat === null ? '—' : `${num(fat, 1)} %`, null],
  ];
  return (
    <ButtonBase
      onClick={onOpen}
      sx={{ p: 2.5, gap: 2, display: 'flex', borderRadius: 2, textAlign: 'left', alignItems: 'stretch', flexDirection: 'column', bgcolor: 'background.neutral', '&:hover': { bgcolor: 'action.selected' } }}
    >
      <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
        <ClientAvatar client={client} />
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="subtitle2" noWrap>{client.name}</Typography>
          <Typography variant="caption" noWrap component="p" sx={{ color: 'text.disabled' }}>{fDate(measurement.date)}</Typography>
        </Box>
      </Box>
      <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        <Box sx={{ typography: 'h4', whiteSpace: 'nowrap' }}>{num(measurement.weight, 1)} kg</Box>
        <Label color={change === null ? 'default' : 'info'}>{change === null ? 'Primera' : `${signed(change)} kg`}</Label>
        <PlanLabel client={client} />
      </Box>
      {rows.map(([label, value, extra]) => (
        <Box key={label} sx={{ display: 'flex', typography: 'body2', justifyContent: 'space-between' }}>
          <Box component="span" sx={{ color: 'text.secondary' }}>{label}</Box>
          <span>{value}{extra && <Box component="span" sx={{ ml: 1, color: 'text.disabled' }}>{extra}</Box>}</span>
        </Box>
      ))}
    </ButtonBase>
  );
}
