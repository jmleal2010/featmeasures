'use client';

import type { Cardio, Routine, RoutineWeek } from 'src/types/routine';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Accordion from '@mui/material/Accordion';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';

import { MAX_WEEKS, MAX_CARDIO, CARDIO_NAMES, EXAMPLE_WEEKS } from 'src/lib/routine';

import { Iconify } from 'src/components/iconify';
import { NumberInput } from 'src/components/number-input';

type Props = { routine: Routine; checked: boolean; onChange: (change: Partial<Pick<Routine, 'weeks' | 'cardio'>>) => void };

const ROW = { p: 2, gap: 2, display: 'grid', borderRadius: 1.5, alignItems: 'start', bgcolor: 'background.neutral', '& > *': { minWidth: 0 } };
const STEPS = [-2, -1, 0, 1, 2, 3, 4];
const plan = (w: RoutineWeek) => (w.deload ? 'deload' : String(w.sets ?? 0));

/** Lo que no es de una sesión: cómo cambia la rutina cada semana y el cardio */
export function RoutineExtras({ routine, checked, onChange }: Props) {
  const weeks = routine.weeks ?? [];
  const cardio = routine.cardio ?? [];
  const setWeeks = (list: RoutineWeek[]) => onChange({ weeks: list.length ? list : undefined });
  const setWeek = (index: number, change: RoutineWeek) => setWeeks(weeks.map((w, i) => (i === index ? change : w)));
  const setCardio = (list: Cardio[]) => onChange({ cardio: list.length ? list : undefined });
  const setItem = (id: string, change: Partial<Cardio>) => setCardio(cardio.map((c) => (c.id === id ? { ...c, ...change } : c)));

  return (
    <Box sx={{ gap: 2, display: 'flex', flexDirection: 'column' }}>
      <Section title="Semanas" detail={weeks.length ? `Bloque de ${weeks.length}` : 'Todas iguales'}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>Cambia el esfuerzo y las series de cada semana sin copiar la rutina. Al acabar la última, vuelve a la primera.</Typography>
        {weeks.map((w, i) => (
          <Box key={i} sx={{ ...ROW, gridTemplateColumns: { xs: '1fr auto', sm: '1fr 220px auto' } }}>
            <TextField size="small" label={`Semana ${i + 1}`} placeholder="2 repeticiones en reserva" value={w.effort} onChange={(e) => setWeek(i, { ...w, effort: e.target.value })} slotProps={{ htmlInput: { maxLength: 80 } }} />
            <TextField
              select
              size="small"
              label="Series por ejercicio"
              value={plan(w)}
              onChange={(e) => setWeek(i, { effort: w.effort, ...(e.target.value === 'deload' ? { deload: true } : Number(e.target.value) && { sets: Number(e.target.value) }) })}
              sx={{ order: { xs: 3, sm: 0 }, gridColumn: { xs: '1 / -1', sm: 'auto' } }}
              slotProps={{ htmlInput: { 'aria-label': `Series de la semana ${i + 1}` } }}
            >
              {STEPS.map((n) => <MenuItem key={n} value={String(n)}>{n ? `${n > 0 ? `${n} más` : `${-n} menos`}` : 'Las de la rutina'}</MenuItem>)}
              <MenuItem value="deload">Descarga: la mitad</MenuItem>
            </TextField>
            <IconButton color="error" aria-label={`Quitar la semana ${i + 1}`} onClick={() => setWeeks(weeks.filter((_, k) => k !== i))}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
          </Box>
        ))}
        <div>
          {weeks.length
            ? <Button size="small" variant="soft" color="primary" disabled={weeks.length >= MAX_WEEKS} startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setWeeks([...weeks, { effort: '' }])}>Añadir semana</Button>
            : <Button size="small" variant="soft" color="primary" onClick={() => setWeeks(EXAMPLE_WEEKS)}>Planificar por semanas</Button>}
        </div>
      </Section>

      <Section title="Cardio" detail={cardio.length ? `${cardio.length} ${cardio.length === 1 ? 'actividad' : 'actividades'}` : 'Ninguno'} forced={checked && cardio.some((c) => !c.name.trim())}>
        {cardio.map((c) => {
          const label = c.name.trim() || 'cardio';
          const wrong = checked && !c.name.trim();
          return (
            <Box key={c.id} sx={{ ...ROW, gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr 136px 136px auto' } }}>
              <TextField label="Actividad" placeholder={CARDIO_NAMES} value={c.name} error={wrong} helperText={wrong && 'Escribe cuál'} onChange={(e) => setItem(c.id, { name: e.target.value })} sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }} slotProps={{ htmlInput: { maxLength: 60 } }} />
              <NumberInput label={`Minutos de ${label}`} captionText="minutos" min={1} max={600} step={5} value={c.minutes} onChange={(_, v) => setItem(c.id, { minutes: Math.round(v ?? 1) })} />
              <NumberInput label={`Veces por semana de ${label}`} captionText="veces/sem." min={1} max={14} value={c.times} onChange={(_, v) => setItem(c.id, { times: Math.round(v ?? 1) })} />
              <IconButton color="error" aria-label={`Quitar ${label}`} onClick={() => setCardio(cardio.filter((x) => x.id !== c.id))} sx={{ justifySelf: 'start' }}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
              <TextField size="small" label="Intensidad y cuándo" placeholder="Zona 2, al acabar las pesas" value={c.notes ?? ''} onChange={(e) => setItem(c.id, { notes: e.target.value })} sx={{ gridColumn: '1 / -1' }} slotProps={{ htmlInput: { maxLength: 200 } }} />
            </Box>
          );
        })}
        <div>
          <Button size="small" variant="soft" color="primary" disabled={cardio.length >= MAX_CARDIO} startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setCardio([...cardio, { id: crypto.randomUUID(), name: '', minutes: 30, times: 2 }])}>Añadir cardio</Button>
        </div>
      </Section>
    </Box>
  );
}

function Section({ title, detail, forced, children }: { title: string; detail: string; forced?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Accordion disableGutters variant="outlined" expanded={open || !!forced} onChange={(_, next) => setOpen(next)} sx={{ borderRadius: 1.5, '&::before': { display: 'none' } }}>
      <AccordionSummary expandIcon={<Iconify icon="eva:arrow-ios-downward-fill" />} sx={{ '&&&': { px: 2 } }}>
        <Typography component="span" variant="subtitle2" sx={{ flexGrow: 1 }}>{title}</Typography>
        <Typography component="span" variant="body2" sx={{ mr: 1, color: 'text.secondary' }}>{detail}</Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ '&&&': { px: 2, pb: 2 }, gap: 2, display: 'flex', flexDirection: 'column' }}>{children}</AccordionDetails>
    </Accordion>
  );
}
