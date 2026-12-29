'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';

import { useCoach } from 'src/store/coach-context';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';

const modeName = (auto: boolean) => (auto ? 'automático' : 'manual');

/** Cómo se cambian las cantidades de este cliente tras una medición */
export function MenuModeCard() {
  const { state, update } = useProgress();
  const { state: coach } = useCoach();
  const value = state.autoMenu === undefined ? 'general' : state.autoMenu ? 'auto' : 'manual';
  const auto = state.autoMenu ?? coach.autoMenu;

  return (
    <Card>
      <CardHeader title="Cantidades del menú" subheader="Qué pasa cuando hay una medición nueva" />
      <Box sx={{ p: 3 }}>
      <TextField
        select
        fullWidth
        label="Modo"
        value={value}
        onChange={(e) => {
          const mode = e.target.value;
          update((s) => ({ ...s, autoMenu: mode === 'general' ? undefined : mode === 'auto' }));
          toast.success('Modo guardado');
        }}
        helperText={auto ? 'Te propongo las cantidades nuevas y tú las apruebas.' : 'Te aviso si se desvía y tú cambias los valores.'}
      >
        <MenuItem value="general">Como en Avisos ({modeName(coach.autoMenu)})</MenuItem>
        <MenuItem value="auto">Automático, con tu aprobación</MenuItem>
        <MenuItem value="manual">Manual</MenuItem>
      </TextField>
      </Box>
    </Card>
  );
}
