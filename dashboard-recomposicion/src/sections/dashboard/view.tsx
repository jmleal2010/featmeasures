'use client';

import type { Client } from 'src/types/coach';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { fCurrency } from 'src/utils/format-number';

import { pendingReviews } from 'src/lib/review';
import { useCoach } from 'src/store/coach-context';
import { num, fDate, signed } from 'src/lib/format';
import { DashboardContent } from 'src/layouts/dashboard';
import { SeoIllustration, BookingIllustration, MotivationIllustration } from 'src/assets/illustrations';
import {
  NO_PLAN,
  todayISO,
  isActive,
  lastMonths,
  monthLabel,
  sumPayments,
  checkStatus,
  subscribers,
  incomeOfMonth,
  paymentStatus,
  activePayments,
  upcomingEvents,
  latestMeasurements,
} from 'src/lib/coach';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAccess, useSession } from 'src/auth/session';

import { ForecastCard } from './forecast-card';
import { ClientTable } from '../clients/client-table';
import { AppointmentsCard } from './appointments-card';
import { LatestBadgesCard } from '../badges/badges-card';
import { useClientPanel } from '../clients/client-panel';
import { ClientFormDialog } from '../clients/client-form';
import { PlanLabel, ClientAvatar } from '../clients/parts';
import { PlansWidget, IncomeWidget, BillingChart, ChargesWidget, RadialsWidget, SummaryWidget } from './widgets';

// ----------------------------------------------------------------------

/** OverviewBookingView de Minimals, adaptado a un nutricionista o preparador */
export function DashboardView() {
  const { user } = useSession();
  const { state } = useCoach();
  const { food } = useAccess();
  const openClient = useClientPanel();
  const [creating, setCreating] = useState(false);

  const today = todayISO();
  const { clients, plans } = state;
  // Las cuentas y los totales, solo con clientes activos
  const active = clients.filter(isActive);
  const payments = activePayments(state);
  const months = lastMonths(9);
  const income = months.map((m) => incomeOfMonth(payments, m));
  const [previous, current] = income.slice(-2);
  const by = (status: string) => payments.filter((p) => paymentStatus(p, today) === status);
  const late = active.filter((c) => checkStatus(c, today).days < 0);
  const reviews = pendingReviews(state, food);
  const upcoming = upcomingEvents(state);
  const week = upcoming.filter((e) => dayjs(e.start).isBefore(dayjs().add(7, 'day')));
  const measured = latestMeasurements(active).slice(0, 4);
  const paidTotal = sumPayments(by('paid'));
  const billedTotal = sumPayments(payments);
  const newClients = active.filter((c) => c.createdAt.startsWith(today.slice(0, 7))).length;

  const split = (list: typeof payments) => [sumPayments(list.filter((p) => p.paidAt)), sumPayments(list.filter((p) => !p.paidAt))];
  const billingSeries = (name: string, categories: string[], groups: (typeof payments)[]) => ({
    name,
    categories,
    paid: groups.map((g) => split(g)[0]),
    unpaid: groups.map((g) => split(g)[1]),
  });
  // Un plan borrado conserva sus cobros: van con los que no son de ningún plan
  const known = new Set(plans.map((p) => p.id));
  const byPlan = [
    ...plans.map((p) => ({ name: p.name, list: payments.filter((x) => x.planId === p.id) })),
    { name: 'Otros cobros', list: payments.filter((x) => !x.planId || !known.has(x.planId)) },
  ].filter((g) => g.list.length);
  const billed = active.filter((c) => payments.some((p) => p.clientId === c.id));

  return (
    <DashboardContent maxWidth="xl">
      <Box sx={{ gap: 2, mb: { xs: 3, md: 5 }, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" component="h1">Hola, {user?.name} 👋</Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            {week.length ? `Tienes ${week.length} ${week.length === 1 ? 'cita' : 'citas'} en los próximos 7 días.` : 'No tienes citas en los próximos 7 días.'}
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setCreating(true)}>Nuevo cliente</Button>
      </Box>

      {!!reviews.length && (
        <Alert severity="warning" sx={{ mb: 3 }} action={<Button size="small" color="inherit" component={RouterLink} href={paths.dashboard.reviews}>Ver avisos</Button>}>
          {food ? 'Revisa los macros de' : 'Revisa a'} {reviews.slice(0, 3).map((r) => r.client.name).join(', ')}{reviews.length > 3 && ` y ${reviews.length - 3} más`}: su última medición pide una decisión.
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <SummaryWidget title="Clientes activos" value={num(active.length)} detail={newClients ? `+${newClients} este mes` : 'Sin altas este mes'} tone={newClients ? 'success' : undefined} icon={<BookingIllustration />} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <SummaryWidget title="Ingresos netos" value={fCurrency(paidTotal)} detail={billedTotal > paidTotal ? `Faltan ${fCurrency(billedTotal - paidTotal)} por cobrar` : 'Todo cobrado'} tone={billedTotal > paidTotal ? 'warning' : 'success'} icon={<SeoIllustration hideBackground sx={{ width: 120, height: 120 }} />} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <SummaryWidget title="Mediciones atrasadas" value={num(late.length)} detail={late.length ? late.map((c) => c.name).slice(0, 3).join(', ') : 'Todos al día'} tone={late.length ? 'error' : 'success'} icon={<MotivationIllustration hideBackground sx={{ width: 120, height: 120 }} />} />
        </Grid>

        <Grid size={{ xs: 12, md: 7, lg: 8 }}>
          <Box sx={{ mb: 3, p: { md: 1 }, display: 'flex', gap: { xs: 3, md: 1 }, borderRadius: { md: 2 }, flexDirection: 'column', bgcolor: { md: 'background.neutral' } }}>
            <Box sx={{ p: { md: 1 }, display: 'grid', gap: { xs: 3, md: 0 }, borderRadius: { md: 2 }, bgcolor: { md: 'background.paper' }, gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, 1fr)' }, '& > *': { minWidth: 0 } }}>
              <IncomeWidget
                title="Cobrado este mes"
                total={current}
                percent={previous ? ((current - previous) / previous) * 100 : null}
                compare="frente al mes pasado"
                categories={months.map(monthLabel)}
                data={income}
              />
              <ChargesWidget
                title="Estado de los cobros"
                data={[
                  { label: 'Cobrado', amount: paidTotal, color: 'success' },
                  { label: 'Pendiente', amount: sumPayments(by('pending')), color: 'warning' },
                  { label: 'Vencido', amount: sumPayments(by('overdue')), color: 'error' },
                ]}
                sx={{ boxShadow: { md: 'none' } }}
              />
            </Box>
            <RadialsWidget
              data={[
                { label: 'Clientes con la medición al día', value: `${active.length - late.length} de ${active.length}`, percent: active.length ? ((active.length - late.length) / active.length) * 100 : 0, color: 'primary' },
                { label: 'Facturado hasta hoy', value: fCurrency(billedTotal), percent: billedTotal ? (paidTotal / billedTotal) * 100 : 0, color: 'warning' },
              ]}
              sx={{ boxShadow: { md: 'none' } }}
            />
          </Box>
          <BillingChart
            title="Facturación"
            series={[
              billingSeries('Por plan', byPlan.map((g) => g.name), byPlan.map((g) => g.list)),
              billingSeries('Por mes', months.map(monthLabel), months.map((m) => payments.filter((p) => p.date.startsWith(m)))),
              billingSeries('Por cliente', billed.map((c) => c.name), billed.map((c) => payments.filter((p) => p.clientId === c.id))),
            ]}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 5, lg: 4 }}>
          <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
            <PlansWidget
              title="Clientes activos por plan"
              data={[
                ...plans.map((p) => ({ label: p.name, value: subscribers(state, p).length, color: p.color })),
                { label: NO_PLAN, value: active.filter((c) => !c.plan).length, color: null },
              ]}
            />
            <ForecastCard />
            <LatestBadgesCard />
            <AppointmentsCard />
          </Box>
        </Grid>

        <Grid size={12}>
          <CardHeader title="Últimas mediciones" subheader="Pulsa una para abrir la ficha del cliente" sx={{ p: 0, mb: 3 }} />
          <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
            {measured.map((m) => (
              <MeasurementCard key={`${m.client.id}${m.measurement.date}`} {...m} onOpen={() => openClient(m.client.id, 'progress')} />
            ))}
          </Box>
        </Grid>

        <Grid size={12}>
          <ClientTable
            title="Clientes"
            subheader="Seguimiento y facturación de cada uno"
            clients={clients}
            action={<Button component={RouterLink} href={paths.dashboard.clients} size="small" color="inherit" endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} sx={{ ml: -0.5 }} />}>Ver todos</Button>}
          />
        </Grid>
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
