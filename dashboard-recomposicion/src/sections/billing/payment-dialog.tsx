'use client';

import { z } from 'zod';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useCoach } from 'src/store/coach-context';
import { newId, isActive, todayISO } from 'src/lib/coach';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

const schema = z.object({
  clientId: z.string().min(1, 'Elige un cliente'),
  concept: z.string().trim().min(1, 'Escribe el concepto').max(120, 'Máximo 120 caracteres'),
  amount: z.number({ error: 'Rellena este campo' }).min(1, 'Mínimo 1').max(10000, 'Máximo 10.000'),
  date: z.string({ error: 'Elige una fecha' }).refine((v) => dayjs(v).isValid(), 'La fecha no es válida'),
  paid: z.boolean(),
});
type Output = z.output<typeof schema>;
type Input = Omit<Output, 'amount'> & { amount: number | null };

type Props = { open: boolean; clientId?: string; onClose: () => void };

/** Cobro suelto, aparte de la suscripción */
export function PaymentDialog({ open, clientId, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && <PaymentForm clientId={clientId} onClose={onClose} />}
    </Dialog>
  );
}

function PaymentForm({ clientId = '', onClose }: Omit<Props, 'open'>) {
  const { state, update } = useCoach();
  const methods = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema) as any,
    defaultValues: { clientId, concept: '', amount: null, date: todayISO(), paid: false },
  });
  const onSubmit = methods.handleSubmit(({ paid, ...data }) => {
    const date = dayjs(data.date).format('YYYY-MM-DD');
    update((prev) => ({
      ...prev,
      payments: [...prev.payments, { ...data, id: newId(), date, paidAt: paid ? todayISO() : null }],
    }));
    toast.success('Cobro añadido');
    onClose();
  });
  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>Nuevo cobro</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.Select name="clientId" label="Cliente" slotProps={{ select: { sx: { textTransform: 'none' } } }}>
            {state.clients.filter(isActive).map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
          </Field.Select>
          <Field.Text name="concept" label="Concepto" placeholder="Sesión suelta, valoración inicial…" />
          <div>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Importe</Typography>
            <Field.NumberInput name="amount" captionText="€" min={1} max={10000} step={1} />
          </div>
          <Field.DatePicker name="date" label="Fecha" />
          <Field.Switch name="paid" label="Ya está cobrado" />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained">Añadir</Button>
      </DialogActions>
    </Form>
  );
}
