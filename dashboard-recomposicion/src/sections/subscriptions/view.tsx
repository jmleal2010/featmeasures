'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';

import { fCurrency } from 'src/utils/format-number';

import { num, fDate } from 'src/lib/format';
import { useCoach } from 'src/store/coach-context';
import { isActive, RECURRENCE, planPayment, subscribers, planProgress } from 'src/lib/coach';

import { Label } from 'src/components/label';

import { Page } from '../common/ui';
import { AccentCard } from '../common/widgets';
import { DataTable } from '../common/data-table';
import { BillingTabs } from '../billing/billing-tabs';
import { useClientPanel } from '../clients/client-panel';
import { NextChargeLabel } from '../billing/next-charges';
import { PlanLabel, ClientName, PaymentLabel, clickableRow } from '../clients/parts';

/** Solo informativo: qué plan tiene cada cliente. Los planes se gestionan en Tarifas. */
export function SubscriptionsView() {
  const { state } = useCoach();
  const openClient = useClientPanel();
  const list = state.clients.filter((c) => isActive(c) && c.plan).sort((a, b) => b.plan!.start.localeCompare(a.plan!.start));
  return (
    <Page title="Suscripciones" description="Qué clientes activos tienen cada plan, a qué precio y hasta cuándo. Es informativo: para venderlos o cambiarlos, ve a Tarifas. Los cobros se anotan en Facturación.">
      <BillingTabs />
      <Stack spacing={3}>
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' } }}>
          <AccentCard icon="solar:users-group-rounded-bold" color="primary" label="Suscripciones en total" value={num(list.length)} />
          {state.plans.map((p) => (
            <AccentCard key={p.id} icon="solar:cup-star-bold" color={p.color} label={p.name} value={num(subscribers(state, p).length)} />
          ))}
        </Box>
        <DataTable
          paginate
          title="Suscripciones"
          minWidth={920}
          emptyText="Nadie tiene un plan todavía"
          headCells={[
            { id: 'client', label: 'Cliente' },
            { id: 'plan', label: 'Plan' },
            { id: 'price', label: 'Precio', align: 'right' },
            { id: 'recurrence', label: 'Recurrencia' },
            { id: 'start', label: 'Empezó' },
            { id: 'end', label: 'Termina' },
            { id: 'payment', label: 'Último pago' },
          ]}
          rows={list.map((client) => {
            const progress = planProgress(client)!;
            const payment = planPayment(state, client);
            return (
              <TableRow key={client.id} {...clickableRow(`Ver el plan de ${client.name}`, () => openClient(client.id, 'plan'))}>
                <TableCell><ClientName client={client} /></TableCell>
                <TableCell><PlanLabel client={client} /></TableCell>
                <TableCell align="right">{fCurrency(client.plan!.price)}</TableCell>
                <TableCell>{RECURRENCE[client.plan!.recurrence]}<NextChargeLabel client={client} /></TableCell>
                <TableCell>{fDate(client.plan!.start)}</TableCell>
                <TableCell>{progress.finished ? <Label color="warning">Terminado</Label> : fDate(progress.end)}</TableCell>
                <TableCell>{payment ? <PaymentLabel payment={payment} /> : '—'}</TableCell>
              </TableRow>
            );
          })}
        />
      </Stack>
    </Page>
  );
}
