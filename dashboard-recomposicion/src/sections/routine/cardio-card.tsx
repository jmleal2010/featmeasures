'use client';

import type { CardioLog } from 'src/types/routine';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { fDate } from 'src/lib/format';
import { todayISO } from 'src/lib/coach';
import { useProgress } from 'src/store/progress-context';
import { cardioLabel, activeRoutine, cardioThisWeek } from 'src/lib/routine';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { NumberInput } from 'src/components/number-input';

const SHOWN = 5;

/** El cardio que le toca esta semana y el que ha hecho. No sale hasta que se le pone alguno. */
export function CardioCard() {
  const { state, update } = useProgress();
  const [logging, setLogging] = useState<Pick<CardioLog, 'name' | 'minutes'> | null>(null);
  const planned = activeRoutine(state).cardio ?? [];
  const logs = [...(state.cardio ?? [])].reverse();
  if (!planned.length && !logs.length) return null;
  return (
    <Card>
      <CardHeader title="Cardio" subheader="De lunes a domingo" action={<Button size="small" onClick={() => setLogging({ name: '', minutes: 30 })}>Registrar otro</Button>} />
      <Box sx={{ p: 3, gap: 2, display: 'flex', flexDirection: 'column' }}>
        {planned.map((c) => {
          const done = cardioThisWeek(state, c.name);
          return (
            <Box key={c.id} sx={{ gap: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
              <Box sx={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography variant="subtitle2">{c.name}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>{cardioLabel(c)}</Typography>
              </Box>
              <Label color={done >= c.times ? 'success' : 'default'}>{done} de {c.times}</Label>
              <Button size="small" variant="soft" color="primary" aria-label={`Registrar ${c.name}`} startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setLogging(c)}>Registrar</Button>
            </Box>
          );
        })}
        {logs.slice(0, SHOWN).map((l) => (
          <Box key={l.id} sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
            <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0, color: 'text.secondary', overflowWrap: 'anywhere' }}>{fDate(l.date)}: {l.name}, {l.minutes} min</Typography>
            <IconButton size="small" aria-label={`Borrar ${l.name} del ${fDate(l.date)}`} onClick={() => { update((prev) => ({ ...prev, cardio: prev.cardio?.filter((x) => x.id !== l.id) })); toast.success('Cardio borrado'); }}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
          </Box>
        ))}
      </Box>
      <Dialog open={!!logging} onClose={() => setLogging(null)} fullWidth maxWidth="xs">
        {logging && (
          <LogForm
            start={logging}
            onClose={() => setLogging(null)}
            onSave={(log) => {
              update((prev) => ({ ...prev, cardio: [...(prev.cardio ?? []), log].sort((a, b) => a.date.localeCompare(b.date)) }));
              toast.success('Cardio registrado');
              setLogging(null);
            }}
          />
        )}
      </Dialog>
    </Card>
  );
}

function LogForm({ start, onSave, onClose }: { start: Pick<CardioLog, 'name' | 'minutes'>; onSave: (log: CardioLog) => void; onClose: () => void }) {
  const [name, setName] = useState(start.name);
  const [minutes, setMinutes] = useState<number | null>(start.minutes);
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState('');
  const save = () => {
    if (!name.trim()) return setError('Escribe qué ha hecho.');
    if (!minutes || minutes < 1 || minutes > 600) return setError('Pon los minutos, de 1 a 600.');
    if (!date || date > todayISO()) return setError('Elige una fecha de hoy o anterior.');
    return onSave({ id: crypto.randomUUID(), date, name: name.trim(), minutes: Math.round(minutes) });
  };
  return (
    <>
      <DialogTitle>Registrar cardio</DialogTitle>
      {error && <Alert severity="error" sx={{ mx: 3, mb: 2, flexShrink: 0 }}>{error}</Alert>}
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <TextField label="Actividad" value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
          <NumberInput label="Minutos" captionText="minutos" min={1} max={600} step={5} value={minutes} onChange={(_, v) => setMinutes(v)} />
          <DatePicker label="Fecha" disableFuture value={dayjs(date)} onChange={(v) => setDate(v?.isValid() ? v.format('YYYY-MM-DD') : '')} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={save}>Guardar</Button>
      </DialogActions>
    </>
  );
}
