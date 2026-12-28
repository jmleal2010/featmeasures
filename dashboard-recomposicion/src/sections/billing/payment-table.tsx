'use client';

import type { ButtonProps } from '@mui/material/Button';
import type { Payment } from 'src/types/coach';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';

import { fCurrency } from 'src/utils/format-number';

import { fDate } from 'src/lib/format';
import { todayISO } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';

import { toast } from 'src/components/snackbar';

import { DataTable } from '../common/data-table';
import { ClientName, PaymentLabel } from '../clients/parts';

// ----------------------------------------------------------------------

/** Marca un cobro como pagado, o deshace la marca */
export function PayButton({ payment, ...other }: ButtonProps & { payment: Payment }) {
  const { update } = useCoach();
  const toggle = () => {
    const paidAt = payment.paidAt ? null : todayISO();
    update((prev) => ({ ...prev, payments: prev.payments.map((p) => (p.id === payment.id ? { ...p, paidAt } : p)) }));
    toast.success(paidAt ? `Cobrados ${fCurrency(payment.amount)}` : 'El cobro vuelve a estar pendiente');
  };
  return (
    <Button size="small" variant={payment.paidAt ? 'text' : 'soft'} color={payment.paidAt ? 'inherit' : 'primary'} onClick={toggle} {...other}>
      {payment.paidAt ? 'Deshacer' : 'Marcar cobrado'}
    </Button>
  );
}

type Props = {
  title?: string;
  subheader?: string;
  action?: React.ReactNode;
  toolbar?: React.ReactNode;
  payments: Payment[];
  withClient?: boolean;
};

export function PaymentTable({ payments, withClient, ...other }: Props) {
  const { state } = useCoach();
  const sorted = [...payments].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <DataTable
      paginate
      emptyText="No hay cobros"
      minWidth={withClient ? 880 : 480}
      headCells={[
        ...(withClient ? [{ id: 'client', label: 'Cliente' }] : []),
        { id: 'concept', label: 'Concepto' },
        ...(withClient ? [{ id: 'date', label: 'Fecha' }] : []),
        { id: 'amount', label: 'Importe', align: 'right' as const },
        { id: 'status', label: 'Estado' },
        { id: 'action' },
      ]}
      rows={sorted.map((p) => {
        const client = state.clients.find((c) => c.id === p.clientId);
        return (
          <TableRow hover key={p.id} sx={{ '& td': { whiteSpace: 'nowrap' } }}>
            {withClient && <TableCell>{client && <ClientName client={client} />}</TableCell>}
            <TableCell>
              {p.concept}
              {/* En la ventana lateral no hay sitio para otra columna */}
              {!withClient && <Box sx={{ typography: 'caption', color: 'text.secondary' }}>{fDate(p.date)}</Box>}
            </TableCell>
            {withClient && <TableCell>{fDate(p.date)}</TableCell>}
            <TableCell align="right"><Box component="span" sx={{ typography: 'subtitle2' }}>{fCurrency(p.amount)}</Box></TableCell>
            <TableCell><PaymentLabel payment={p} /></TableCell>
            <TableCell align="right"><PayButton payment={p} /></TableCell>
          </TableRow>
        );
      })}
      {...other}
    />
  );
}
