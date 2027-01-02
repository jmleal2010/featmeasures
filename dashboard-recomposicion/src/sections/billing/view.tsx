'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';

import { fPercent, fCurrency } from 'src/utils/format-number';

import { fDate } from 'src/lib/format';
import { useCoach } from 'src/store/coach-context';
import { STATUS, NO_PLAN, accounts, isActive, lastMonths, monthLabel, subscribers, sumPayments, incomeOfMonth, paymentStatus, PAYMENT_STATUS } from 'src/lib/coach';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { Page } from '../common/ui';
import { BillingTabs } from './billing-tabs';
import { AccentCard } from '../common/widgets';
import { PaymentTable } from './payment-table';
import { PaymentDialog } from './payment-dialog';
import { DataTable } from '../common/data-table';
import { NextChargesTable } from './next-charges';
import { useClientPanel } from '../clients/client-panel';
import { ForecastCard } from '../dashboard/forecast-card';
import { PlansWidget, BillingChart } from '../dashboard/widgets';
import { PlanLabel, ClientName, clickableRow } from '../clients/parts';

// ----------------------------------------------------------------------

const TABS = ['all', 'pending', 'overdue', 'paid'] as const;

export function BillingView() {
  const { state } = useCoach();
  const openClient = useClientPanel();
  const [tab, setTab] = useState<(typeof TABS)[number]>('all');
  const [creating, setCreating] = useState(false);
  const { payments } = state;
  const { paid, pending, overdue, inactiveDebt } = accounts(state);
  const inactiveNames = state.clients.filter((c) => inactiveDebt.some((p) => p.clientId === c.id)).map((c) => c.name);
  const clients = state.clients.filter((c) => isActive(c) || payments.some((p) => p.clientId === c.id));
  const by = (status: (typeof TABS)[number]) => (status === 'all' ? payments : payments.filter((p) => paymentStatus(p) === status));
  const months = lastMonths(12);
  const [previous, current] = months.slice(-2).map((m) => incomeOfMonth(payments, m));
  const serie = (name: string, categories: string[], groups: (typeof payments)[]) => ({
    name,
    categories,
    paid: groups.map((l) => sumPayments(l.filter((p) => p.paidAt))),
    unpaid: groups.map((l) => sumPayments(l.filter((p) => !p.paidAt))),
  });
  // Un plan borrado conserva sus cobros: van con los que no son de ningún plan
  const known = new Set(state.plans.map((p) => p.id));
  const byPlan = [
    ...state.plans.map((p) => ({ name: p.name, list: payments.filter((x) => x.planId === p.id) })),
    { name: 'Otros cobros', list: payments.filter((x) => !x.planId || !known.has(x.planId)) },
  ].filter((g) => g.list.length);
  const billed = state.clients.filter((c) => payments.some((p) => p.clientId === c.id));

  return (
    <Page
      title="Facturación"
      description="Todos tus cobros, también los de clientes en pausa. A los 5 días sin cobrar pasan a vencidos."
      action={<Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setCreating(true)}>Nuevo cobro</Button>}
    >
      <BillingTabs />
      <Stack spacing={3}>
        {inactiveDebt.length > 0 && (
          <Alert severity="info">
            Lo que falta por cobrar incluye {fCurrency(sumPayments(inactiveDebt))} de clientes que no están activos: {inactiveNames.join(', ')}.
          </Alert>
        )}
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' } }}>
          <AccentCard icon="solar:wad-of-money-bold" color="success" label="Cobrado este mes" value={fCurrency(current)} detail={previous ? `${fPercent(((current - previous) / previous) * 100)} frente al mes pasado` : undefined} />
          <AccentCard icon="solar:clock-circle-bold" color="warning" label="Pendiente" value={fCurrency(pending)} />
          <AccentCard icon="solar:danger-triangle-bold" color="error" label="Vencido" value={fCurrency(overdue)} />
          <AccentCard icon="solar:cup-star-bold" color="info" label="Total cobrado" value={fCurrency(paid)} detail="Desde el principio, sin descontar gastos" />
        </Box>
        <NextChargesTable />
        <BillingChart
          title="Facturación"
          subheader="Por mes, los últimos 12. Por plan y por cliente, desde el principio"
          series={[
            serie('Por mes', months.map(monthLabel), months.map((m) => payments.filter((p) => p.date.startsWith(m)))),
            serie('Por plan', byPlan.map((g) => g.name), byPlan.map((g) => g.list)),
            serie('Por cliente', billed.map((c) => c.name), billed.map((c) => payments.filter((p) => p.clientId === c.id))),
          ]}
        />
        <Box sx={{ gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          <PlansWidget
            title="Clientes activos por plan"
            data={[
              ...state.plans.map((p) => ({ label: p.name, value: subscribers(state, p).length, color: p.color })),
              { label: NO_PLAN, value: state.clients.filter((c) => isActive(c) && !c.plan).length, color: null },
            ]}
          />
          <ForecastCard />
        </Box>
        <DataTable
          paginate
          title="Facturación por cliente"
          minWidth={800}
          headCells={[
            { id: 'client', label: 'Cliente' },
            { id: 'plan', label: 'Plan' },
            { id: 'start', label: 'Contratado' },
            { id: 'total', label: 'Facturado', align: 'right' },
            { id: 'paid', label: 'Cobrado', align: 'right' },
            { id: 'unpaid', label: 'Sin cobrar', align: 'right' },
          ]}
          rows={clients
            .map((client) => ({ client, list: payments.filter((p) => p.clientId === client.id) }))
            .sort((a, b) => sumPayments(b.list) - sumPayments(a.list))
            .map(({ client, list }) => (
              <TableRow key={client.id} {...clickableRow(`Ver el plan de ${client.name}`, () => openClient(client.id, 'plan'))}>
                <TableCell><ClientName client={client} secondary={isActive(client) ? undefined : STATUS[client.status].label} /></TableCell>
                <TableCell><PlanLabel client={client} /></TableCell>
                <TableCell>{client.plan ? fDate(client.plan.start) : '—'}</TableCell>
                <TableCell align="right">{fCurrency(sumPayments(list))}</TableCell>
                <TableCell align="right">{fCurrency(sumPayments(list.filter((p) => p.paidAt)))}</TableCell>
                <TableCell align="right">{fCurrency(sumPayments(list.filter((p) => !p.paidAt)))}</TableCell>
              </TableRow>
            ))}
        />
        <PaymentTable
          withClient
          payments={by(tab)}
          title="Cobros"
          toolbar={
            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile aria-label="Estado del cobro" sx={{ px: 2.5, borderBottom: 1, borderColor: 'divider' }}>
              {TABS.map((t) => {
                const status = t === 'all' ? { label: 'Todos', color: 'default' as const } : PAYMENT_STATUS[t];
                return <Tab key={t} value={t} label={status.label} iconPosition="end" icon={<Label color={status.color} variant={t === tab ? 'filled' : 'soft'}>{by(t).length}</Label>} />;
              })}
            </Tabs>
          }
        />
      </Stack>
      <PaymentDialog open={creating} onClose={() => setCreating(false)} />
    </Page>
  );
}
