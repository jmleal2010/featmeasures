'use client';

import type { Client } from 'src/types/coach';

import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { fCurrency } from 'src/utils/format-number';

import { num, fDate } from 'src/lib/format';
import { useCoach } from 'src/store/coach-context';
import { isActive, fullMonth, isTracked, checkStatus, sumPayments, lastMeasurement } from 'src/lib/coach';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { StatusMenu } from './status-menu';
import { useClientPanel } from './client-panel';
import { DataTable } from '../common/data-table';
import { FichaActions } from '../client-files/ficha-actions';
import { PlanLabel, ClientName, clickableRow } from './parts';

type Props = { clients: Client[]; title?: string; subheader?: string; action?: React.ReactNode; toolbar?: React.ReactNode; emptyText?: string };

/** Al pulsar una fila se abre la ficha completa; el ojo abre la rápida */
export function ClientTable({ clients, ...other }: Props) {
  const { state } = useCoach();
  const router = useRouter();
  const openPanel = useClientPanel();
  return (
    <DataTable
      paginate
      minWidth={960}
      headCells={[
        { id: 'client', label: 'Cliente' },
        { id: 'ficha', label: 'Ficha' },
        { id: 'plan', label: 'Plan' },
        { id: 'last', label: 'Medición' },
        { id: 'next', label: 'Control' },
        { id: 'billed', label: 'Facturado', align: 'right' },
        { id: 'debt', label: 'Sin cobrar', align: 'right' },
        { id: 'status', label: 'Estado' },
        { id: 'quick' },
      ]}
      rows={clients.map((client) => {
        const last = isTracked(client) ? lastMeasurement(client) : null;
        const check = isActive(client) ? checkStatus(client) : null;
        const payments = state.payments.filter((p) => p.clientId === client.id);
        const debt = sumPayments(payments.filter((p) => !p.paidAt));
        return (
          <TableRow key={client.id} {...clickableRow(`Abrir ${client.name}`, () => router.push(paths.client(client.id).root))}>
            <TableCell><ClientName client={client} /></TableCell>
            <TableCell><FichaActions client={client} /></TableCell>
            <TableCell>
              <PlanLabel client={client} />
              {client.status === 'pending' && client.interest && <Box sx={{ mt: 0.5, typography: 'caption', color: 'text.secondary' }}>Desde {fullMonth(client.interest.month)}</Box>}
            </TableCell>
            <TableCell>
              {last ? (
                <>
                  <Box sx={{ typography: 'body2' }}>{num(last.weight, 1)} kg</Box>
                  <Box sx={{ typography: 'caption', color: 'text.secondary' }}>{fDate(last.date)}</Box>
                </>
              ) : '—'}
            </TableCell>
            <TableCell>{check ? <Label color={check.color}>{check.label}</Label> : '—'}</TableCell>
            <TableCell align="right">{fCurrency(sumPayments(payments))}</TableCell>
            <TableCell align="right" sx={debt ? { typography: 'subtitle2', color: 'warning.dark' } : undefined}>{fCurrency(debt)}</TableCell>
            <TableCell><StatusMenu client={client} /></TableCell>
            <TableCell align="right" onClick={(event) => event.stopPropagation()}>
              <Tooltip title="Ficha rápida"><IconButton aria-label={`Ficha rápida de ${client.name}`} onClick={() => openPanel(client.id)}><Iconify icon="solar:eye-bold" /></IconButton></Tooltip>
            </TableCell>
          </TableRow>
        );
      })}
      {...other}
    />
  );
}
