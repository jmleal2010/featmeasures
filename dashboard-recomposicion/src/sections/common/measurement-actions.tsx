'use client';

import type { Measurement } from 'src/types/progress';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { num, fDate } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { useAccess } from 'src/auth/session';

import { MeasurementDialog } from './measurement-dialog';

/** Editar y borrar una medición, desde la tabla o desde el historial */
export function MeasurementActions({ measurement }: { measurement: Measurement }) {
  const { state, update } = useProgress();
  const { food } = useAccess();
  const editing = useBoolean();
  const confirm = useBoolean();
  const date = fDate(measurement.date);
  const only = state.measurements.length === 1;
  const last = state.measurements[state.measurements.length - 1];
  const inMenu = (state.menu?.date ?? last.date) === measurement.date;

  const handleDelete = () => {
    confirm.onFalse();
    update((p) => ({ ...p, measurements: p.measurements.filter((m) => m.date !== measurement.date) }));
    toast.success('Medición borrada');
  };

  return (
    <Box sx={{ flexShrink: 0, display: 'inline-flex' }}>
      <Tooltip title="Editar" placement="top" arrow>
        <IconButton aria-label={`Editar medición del ${date}`} onClick={editing.onTrue}><Iconify icon="solar:pen-bold" /></IconButton>
      </Tooltip>
      <Tooltip title="Borrar" placement="top" arrow>
        <IconButton color="error" aria-label={`Borrar medición del ${date}`} onClick={confirm.onTrue}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
      </Tooltip>

      <MeasurementDialog open={editing.value} edit={measurement} onClose={editing.onFalse} />
      {only ? (
        <ConfirmDialog
          open={confirm.value}
          onClose={confirm.onFalse}
          title="Es su única medición"
          content="Hace falta al menos una para empezar. Si está mal, corrígela; si prefieres borrarla, añade antes la buena."
          action={<Button variant="contained" onClick={() => { confirm.onFalse(); editing.onTrue(); }}>Corregir</Button>}
        />
      ) : (
        <ConfirmDialog
          open={confirm.value}
          onClose={confirm.onFalse}
          title="Borrar medición"
          content={
            <Box sx={{ gap: 1.5, display: 'flex', flexDirection: 'column' }}>
              <Typography variant="body2">
                La medición del {date} ({num(measurement.weight, 1)} kg) desaparecerá de su progreso, sus gráficas y su historial. No se puede deshacer.
              </Typography>
              {food && inMenu && (
                <Typography variant="body2">Las cantidades de su menú salen de ella. No cambiarán solas: si toca ajustarlas, te saldrá un aviso.</Typography>
              )}
              {food && state.profile.measured?.date === measurement.date && (
                <Typography variant="body2">Su gasto real también se calculó con ella: revísalo después en la calculadora.</Typography>
              )}
            </Box>
          }
          action={<Button variant="contained" color="error" onClick={handleDelete}>Borrar</Button>}
        />
      )}
    </Box>
  );
}
