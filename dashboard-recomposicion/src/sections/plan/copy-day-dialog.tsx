'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Checkbox from '@mui/material/Checkbox';
import FormGroup from '@mui/material/FormGroup';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import FormControlLabel from '@mui/material/FormControlLabel';

import { WEEKDAYS } from 'src/lib/coach';
import { useDiet, useCurrentClient } from 'src/store/progress-context';

import { useAvoidCheck } from '../foods/allergens';

type Props = { open: boolean; from: string; weeks: number; foods: string[]; onCopy: (weeks: number[], days: number[]) => void; onClose: () => void };

/** Repetir un día del menú en otros días y semanas */
export function CopyDayDialog({ open, onClose, ...other }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && <CopyForm onClose={onClose} {...other} />}
    </Dialog>
  );
}

const toggle = (list: number[], value: number) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

function CopyForm({ from, weeks: count, foods, onCopy, onClose }: Omit<Props, 'open'>) {
  const { blocked, notice } = useAvoidCheck({ diet: useDiet(), avoid: useCurrentClient()?.avoid, foods });
  const [weeks, setWeeks] = useState<number[]>([]);
  const [days, setDays] = useState<number[]>([]);
  const groups = [
    { title: 'Semanas', options: Array.from({ length: count }, (_, i) => `Semana ${i + 1}`), value: weeks, set: setWeeks },
    { title: 'Días', options: WEEKDAYS, value: days, set: setDays },
  ];
  return (
    <>
      <DialogTitle>Copiar {from}</DialogTitle>
      <DialogContent>
        {notice && <Box sx={{ mb: 2 }}>{notice}</Box>}
        {!(weeks.length && days.length) && <Alert severity="info" sx={{ mb: 2 }}>Elige al menos una semana y un día.</Alert>}
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          {groups.map((g) => (
            <div key={g.title}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>{g.title}</Typography>
              <FormGroup>
                {g.options.map((label, i) => (
                  <FormControlLabel key={label} label={label} control={<Checkbox checked={g.value.includes(i)} onChange={() => g.set(toggle(g.value, i))} />} />
                ))}
              </FormGroup>
            </div>
          ))}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={blocked || !weeks.length || !days.length} onClick={() => { onCopy(weeks, days); onClose(); }}>Copiar</Button>
      </DialogActions>
    </>
  );
}
