'use client';

import type { Client } from 'src/types/coach';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';

import { fCurrency } from 'src/utils/format-number';

import { fDate } from 'src/lib/format';
import { useCoach } from 'src/store/coach-context';
import { addCharge, nextCharge } from 'src/lib/coach';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';

import { DataTable } from '../common/data-table';
import { PlanLabel, ClientName } from '../clients/parts';

/** Debajo de la recurrencia: cuándo es el próximo cobro del plan, o que ya toca */
export function NextChargeLabel({ client }: { client: Client }) {
  const { state } = useCoach();
  const next = nextCharge(client, state.payments);
  if (!next) return null;
  return <Box sx={{ mt: 0.5, typography: 'caption', color: 'text.secondary' }}>{next.due ? <Label color="info">Toca cobrar</Label> : `Próximo cobro: ${fDate(next.date)}`}</Box>;
}

/** Planes que se cobran cada cierto tiempo. Aquí no se anota nada hasta que se pulsa el botón. */
export function NextChargesTable() {
  const { state, update } = useCoach();
  const list = state.clients
    .flatMap((client) => {
      const next = nextCharge(client, state.payments);
      return next ? [{ client, ...next }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!list.length) return null;

  const handleAdd = (client: Client, date: string) => {
    update((prev) => addCharge(prev, client.id, date));
    toast.success(`Cobro de ${client.name} anotado. Márcalo como cobrado cuando te pague`);
  };

  return (
    <DataTable
      paginate
      title="Próximos cobros"
      subheader="Los planes que se cobran cada cierto tiempo. No cuentan en tus cifras hasta que los anotes. Solo sale la última fecha de cada uno: si te falta una anterior, añádela con «Nuevo cobro»."
      minWidth={880}
      headCells={[
        { id: 'client', label: 'Cliente' },
        { id: 'plan', label: 'Plan' },
        { id: 'last', label: 'Último anotado' },
        { id: 'date', label: 'Próximo cobro' },
        { id: 'amount', label: 'Importe', align: 'right' },
        { id: 'action' },
      ]}
      rows={list.map(({ client, plan, last, date, due }) => (
        <TableRow hover key={client.id} sx={{ '& td': { whiteSpace: 'nowrap' } }}>
          <TableCell><ClientName client={client} /></TableCell>
          <TableCell><PlanLabel client={client} /></TableCell>
          <TableCell>{last ? fDate(last) : '—'}</TableCell>
          <TableCell>{fDate(date)}{due && <Label color="info" sx={{ ml: 1 }}>Toca cobrar</Label>}</TableCell>
          <TableCell align="right">{fCurrency(plan.price)}</TableCell>
          <TableCell align="right">
            {due && <Button size="small" variant="soft" color="primary" aria-label={`Anotar cobro de ${client.name}`} onClick={() => handleAdd(client, date)}>Anotar cobro</Button>}
          </TableCell>
        </TableRow>
      ))}
    />
  );
}
