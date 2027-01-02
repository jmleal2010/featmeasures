'use client';

import type { Phase } from 'src/types/progress';
import type { Routine, Exercise, RoutineSession } from 'src/types/routine';

import { countBy } from 'es-toolkit';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';

import { countSets, restLabel } from 'src/lib/routine';
import { mediaOf, supersetTags } from 'src/lib/exercises';
import { PHASE_NAMES, PHASE_COLORS } from 'src/lib/projection';
import { METHODS, SET_TYPES, setTypesOf, workingSets } from 'src/lib/progression';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { NextWeightCell } from './next-weight';
import { ExerciseThumb } from './exercise-media';
import { DataTable } from '../common/data-table';

// ----------------------------------------------------------------------

export const ALL_PHASES = 'Todas las fases';

export function PhaseLabel({ phase }: { phase: Phase | null }) {
  return <Label color={phase ? PHASE_COLORS[phase] : 'default'}>{phase ? PHASE_NAMES[phase] : ALL_PHASES}</Label>;
}

const sessionColor = (name: string) =>
  name.startsWith('Empuje') ? 'primary' : name.startsWith('Tirón') ? 'secondary' : name.startsWith('Pierna') ? 'warning' : 'info';

/** «1 calentamiento · 2 dropset». Vacío si todas son normales. */
const typesLabel = (e: Exercise) =>
  Object.entries(countBy(setTypesOf(e).filter((t) => t !== 'normal'), (t) => SET_TYPES[t].label.toLowerCase())).map(([label, n]) => `${n} ${label}`).join(' · ');

export function SessionTable({ session, day, onLog }: { session: RoutineSession; day?: string; onLog: () => void }) {
  const color = sessionColor(session.name);
  const count = session.exercises.length;
  const tags = supersetTags(session.exercises);
  return (
    <DataTable
      minWidth={600}
      title={day ? `${day}: ${session.name}` : session.name}
      subheader={`${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`}
      action={
        <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
          <Label color={color}>{countSets(session)} series</Label>
          <Button size="small" variant="soft" color="primary" aria-label={`Registrar ${session.name}`} startIcon={<Iconify icon="mingcute:add-line" />} onClick={onLog}>Registrar</Button>
        </Box>
      }
      headCells={[
        { id: 'exercise', label: 'Ejercicio' },
        { id: 'muscle', label: 'Músculo' },
        { id: 'sets', label: 'Series × reps', align: 'right' },
        { id: 'rest', label: 'Descanso', align: 'right' },
        { id: 'next', label: 'Próximo peso', align: 'right' },
      ]}
      rows={session.exercises.map((e) => {
        const media = mediaOf(e);
        const group = tags.get(e.id);
        return (
          <TableRow hover key={e.id}>
            <TableCell>
              <Box sx={{ gap: 1.5, minWidth: 200, display: 'flex', alignItems: 'center' }}>
                {media && <ExerciseThumb media={media} name={e.name} />}
                <div>
                  {group && <Label color="info">{group.name} {group.tag}</Label>}
                  <Typography variant="subtitle2">{e.name}</Typography>
                  {e.notes && <Typography variant="caption" sx={{ color: 'text.secondary' }}>{e.notes}</Typography>}
                  {e.video && <Link href={e.video} target="_blank" rel="noopener noreferrer" variant="caption" aria-label={`Ver el vídeo de ${e.name}`} sx={{ display: 'block' }}>Ver vídeo</Link>}
                  {e.progression && <Typography variant="caption" component="p" sx={{ color: 'text.disabled' }}>{METHODS[e.progression.method].label}</Typography>}
                </div>
              </Box>
            </TableCell>
            <TableCell>{e.muscle ? <Label color={color}>{e.muscle}</Label> : '—'}</TableCell>
            <TableCell align="right">
              <Box sx={{ whiteSpace: 'nowrap' }}>{workingSets(e)} × {e.reps}</Box>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>{typesLabel(e)}</Typography>
            </TableCell>
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{group && !group.last ? 'Sin descanso' : e.rest === undefined ? '—' : restLabel(e.rest)}</TableCell>
            <NextWeightCell exercise={e} />
          </TableRow>
        );
      })}
    />
  );
}

/** Resumen de una línea: sus sesiones, en orden */
export const sessionNames = (routine: Routine) => routine.sessions.map((s) => s.name).join(' · ');
