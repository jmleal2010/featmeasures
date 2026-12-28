'use client';

import type { EventType, CoachEvent } from 'src/types/coach';

import { z } from 'zod';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { useBoolean } from 'minimal-shared/hooks';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useCoach } from 'src/store/coach-context';
import { newId, EVENT_TYPES } from 'src/lib/coach';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';
import { ConfirmDialog } from 'src/components/custom-dialog';

// ----------------------------------------------------------------------

export type EventDraft = Partial<CoachEvent>;

const LOCAL = 'YYYY-MM-DDTHH:mm:ss';

const schema = z
  .object({
    title: z.string().max(120, 'Máximo 120 caracteres'),
    clientId: z.string(),
    type: z.enum(['review', 'measurement', 'training', 'call', 'other']),
    allDay: z.boolean(),
    start: z.string({ error: 'Elige cuándo empieza' }).refine((v) => dayjs(v).isValid(), 'La fecha no es válida'),
    end: z.string({ error: 'Elige cuándo termina' }).refine((v) => dayjs(v).isValid(), 'La fecha no es válida'),
    notes: z.string().max(500, 'Máximo 500 caracteres'),
  })
  .refine((v) => (v.allDay ? !dayjs(v.end).isBefore(v.start, 'day') : dayjs(v.end).isAfter(v.start)), {
    path: ['end'],
    message: 'Debe terminar después de empezar',
  })
  .refine((v) => v.title.trim() || v.clientId, { path: ['title'], message: 'Escribe un título o elige un cliente' });

type Props = { open: boolean; event?: EventDraft; onClose: () => void };

/** Crear o editar una cita. Con `id` edita la existente. */
export function EventDialog({ open, event, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && <EventForm event={event ?? {}} onClose={onClose} />}
    </Dialog>
  );
}

const nextHour = () => dayjs().add(1, 'hour').startOf('hour');
const plainSelect = { select: { sx: { textTransform: 'none' } } };

function EventForm({ event, onClose }: { event: EventDraft; onClose: () => void }) {
  const { state, update } = useCoach();
  const confirm = useBoolean();
  const start = event.start ? dayjs(event.start) : nextHour();
  // En los eventos de día completo el calendario guarda el día siguiente al último
  const end = event.end
    ? event.allDay
      ? dayjs(event.end).subtract(1, 'day')
      : dayjs(event.end)
    : event.allDay
      ? start
      : start.add(1, 'hour');

  const methods = useForm<z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: event.title ?? '',
      clientId: event.clientId ?? '',
      type: event.type ?? 'review',
      allDay: event.allDay ?? false,
      start: start.format(LOCAL),
      end: end.format(LOCAL),
      notes: event.notes ?? '',
    },
  });
  const allDay = methods.watch('allDay');

  const onSubmit = methods.handleSubmit((data) => {
    const client = state.clients.find((c) => c.id === data.clientId);
    const item: CoachEvent = {
      id: event.id ?? newId(),
      type: data.type,
      allDay: data.allDay,
      notes: data.notes.trim(),
      clientId: data.clientId || null,
      title: data.title.trim() || `${EVENT_TYPES[data.type]} de ${client?.name}`,
      start: dayjs(data.start).format(data.allDay ? 'YYYY-MM-DD' : LOCAL),
      end: data.allDay ? dayjs(data.end).add(1, 'day').format('YYYY-MM-DD') : dayjs(data.end).format(LOCAL),
    };
    update((prev) => ({ ...prev, events: [...prev.events.filter((e) => e.id !== item.id), item] }));
    toast.success(event.id ? 'Cita actualizada' : 'Cita creada');
    onClose();
  });

  const handleDelete = () => {
    update((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== event.id) }));
    toast.success('Cita borrada');
    onClose();
  };

  const Picker = allDay ? Field.DatePicker : Field.DateTimePicker;

  return (
    <>
      <Form methods={methods} onSubmit={onSubmit}>
        <DialogTitle>{event.id ? 'Editar cita' : 'Nueva cita'}</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
            <Field.Select name="clientId" label="Cliente" slotProps={plainSelect}>
              <MenuItem value="">Sin cliente</MenuItem>
              {state.clients.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
            </Field.Select>
            <Field.Select name="type" label="Tipo" slotProps={plainSelect}>
              {(Object.keys(EVENT_TYPES) as EventType[]).map((t) => <MenuItem key={t} value={t}>{EVENT_TYPES[t]}</MenuItem>)}
            </Field.Select>
            <Field.Text name="title" label="Título" placeholder="Si lo dejas vacío, se pone solo" slotProps={{ inputLabel: { shrink: true } }} />
            <Field.Switch name="allDay" label="Todo el día" />
            <Picker name="start" label="Empieza" />
            <Picker name="end" label="Termina" />
            <Field.Text name="notes" label="Notas (opcional)" multiline minRows={2} />
          </Box>
        </DialogContent>
        <DialogActions>
          {event.id && (
            <IconButton color="error" aria-label="Borrar cita" onClick={confirm.onTrue}>
              <Iconify icon="solar:trash-bin-trash-bold" />
            </IconButton>
          )}
          <Box sx={{ flexGrow: 1 }} />
          <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="contained">Guardar</Button>
        </DialogActions>
      </Form>
      <ConfirmDialog
        open={confirm.value}
        onClose={confirm.onFalse}
        title="Borrar cita"
        content={`Se borrará «${event.title}». No se puede deshacer.`}
        action={<Button variant="contained" color="error" onClick={handleDelete}>Borrar</Button>}
      />
    </>
  );
}
