'use client';

import type { Routine, RoutineSession } from 'src/types/routine';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import AlertTitle from '@mui/material/AlertTitle';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { WEEKDAYS } from 'src/lib/coach';
import { trainingDaysOf } from 'src/lib/plan';
import { PHASE_NAMES } from 'src/lib/projection';
import { progressionOf } from 'src/lib/workouts';
import { useCoach } from 'src/store/coach-context';
import { toISO, daysBetween } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';
import {
  byPhase,
  isDeload,
  fitsPhase,
  cycleWeek,
  newRoutine,
  cycleTexts,
  baseRoutine,
  copyRoutine,
  saveRoutine,
  weekRoutine,
  chooseRoutine,
  chosenRoutine,
  removeRoutine,
  sessionsLabel,
  importTemplate,
  BASE_TEMPLATE_ID,
} from 'src/lib/routine';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page } from '../common/ui';
import { CardioCard } from './cardio-card';
import { ImportDialog } from './import-dialog';
import { WorkoutTable } from './workout-table';
import { StrengthCard } from './strength-card';
import { AccentShape } from '../common/widgets';
import { DataTable } from '../common/data-table';
import { WorkoutDialog } from './workout-dialog';
import { RoutineEditor } from './routine-editor';
import { ProgressionCard } from './progression-fields';
import { PhaseLabel, SessionTable, sessionNames } from './parts';

// ----------------------------------------------------------------------

export function RoutineView() {
  const { client, state, update } = useProgress();
  const { update: updateCoach } = useCoach();
  const [logging, setLogging] = useState<RoutineSession | null>(null);
  const [importing, setImporting] = useState(false);
  const [deleting, setDeleting] = useState<Routine | null>(null);
  const [editing, setEditing] = useState<{ routine: Routine; use: boolean } | null>(null);

  const chosen = chosenRoutine(state);
  const base = baseRoutine(state);
  const routine = chosen ?? base;
  const own = [...(state.routines ?? [])].sort(byPhase(state.phase));
  const isNew = !!editing && !own.some((r) => r.id === editing.routine.id);

  const days = trainingDaysOf(state);
  const setDays = (next: number[]) =>
    next.length > 0 &&
    update((prev) => ({ ...prev, routineDays: [...next].sort(), profile: { ...prev.profile, trainingDays: next.length } }));

  // La base se da ya repartida en sus días; las demás se reparten en orden
  const spare = routine.sessions.length - days.length;
  const elapsed = daysBetween(state.planStart, toISO(new Date()));
  const week = cycleWeek(state, toISO(new Date()));
  const cycle = cycleTexts(state);
  // Las tablas enseñan las series de esta semana; al editar se cambia la rutina de partida
  const { sessions } = weekRoutine(state);

  const use = (id: string | undefined, name: string) => {
    update((prev) => chooseRoutine(prev, id));
    toast.success(`${client.name} sigue ahora ${name}`);
  };
  // La base no se guarda en el cliente: al editarla se crea su copia
  const editCurrent = () => setEditing(chosen ? { routine: chosen, use: false } : { routine: importTemplate(base), use: true });

  const handleSave = (saved: Routine) => {
    update((prev) => saveRoutine(prev, saved, editing?.use));
    toast.success('Rutina guardada');
    setEditing(null);
  };

  const saveAsTemplate = () => {
    updateCoach((prev) => ({ ...prev, routines: [...prev.routines, copyRoutine(routine)] }));
    toast.success(`${routine.name} ya está en las plantillas`);
  };

  return (
    <Page
      title="Rutina"
      description={`Lo que cambies aquí es solo para ${client.name}.`}
      action={
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
          <Button variant="outlined" color="inherit" component={RouterLink} href={`${paths.client(client.id).print}?rutina`} startIcon={<Iconify icon="solar:download-bold" />}>Descargar PDF</Button>
          <Button variant="outlined" color="inherit" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing({ routine: newRoutine(), use: true })}>Nueva rutina</Button>
          <Button variant="contained" startIcon={<Iconify icon="solar:import-bold" />} onClick={() => setImporting(true)}>Importar plantilla</Button>
        </Box>
      }
    >
      <Stack spacing={3}>
        <Card sx={{ p: 3 }}>
          <AccentShape color="primary" />
          <Box sx={{ mb: 1, gap: 1, display: 'flex', flexWrap: 'wrap' }}><Label color="primary">En uso</Label><PhaseLabel phase={routine.phase} /></Box>
          <Typography variant="h5" component="h2" sx={{ overflowWrap: 'anywhere' }}>{routine.name}</Typography>
          {routine.description && <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary', overflowWrap: 'anywhere' }}>{routine.description}</Typography>}
          {routine.source && <Typography variant="caption" component="p" sx={{ mt: 0.5, color: 'text.disabled' }}>Copiada de la plantilla {routine.source.name}</Typography>}
          <Box sx={{ my: 2.5, gap: 1, display: 'flex', flexWrap: 'wrap' }}>
            <Button variant="soft" color="primary" startIcon={<Iconify icon="solar:pen-bold" />} onClick={editCurrent}>Editar rutina</Button>
            {chosen && <Button variant="outlined" color="inherit" startIcon={<Iconify icon="solar:copy-bold" />} onClick={saveAsTemplate}>Guardar como plantilla</Button>}
          </Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Días de entreno</Typography>
          <ToggleButtonGroup color="primary" value={days} onChange={(_, value) => setDays(value)} aria-label="Días de entreno" sx={{ flexWrap: 'wrap' }}>
            {WEEKDAYS.map((label, i) => <ToggleButton key={label} value={i}>{label}</ToggleButton>)}
          </ToggleButtonGroup>
          <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>El resto de días descansa y come como día de descanso.</Typography>
        </Card>

        {spare !== 0 && (
          <Alert severity="warning">
            La rutina tiene {sessionsLabel(routine.sessions.length)} y entrena {days.length} {days.length === 1 ? 'día' : 'días'}.{' '}
            {spare > 0 ? 'Las que sobran no se hacen: añade días o quita sesiones.' : 'Hay días de entreno sin sesión: quita días o añade sesiones.'}
          </Alert>
        )}
        {!fitsPhase(routine, state.phase) && (
          <Alert severity="warning" action={<Button color="inherit" size="small" onClick={() => setImporting(true)}>Ver plantillas</Button>}>
            {client.name} está en {PHASE_NAMES[state.phase].toLowerCase()} y esta rutina es para {PHASE_NAMES[routine.phase!].toLowerCase()}.
          </Alert>
        )}
        <ProgressionCard />

        {cycle.length > 0 && (
          <Alert severity="info" action={chosen?.weeks && week > 0 && <Button color="inherit" size="small" onClick={() => use(chosen.id, chosen.name)}>Volver a la semana 1</Button>}>
            <AlertTitle>{elapsed < 0 && !chosen?.weeks ? 'Empieza por la semana 1' : `Semana ${week + 1} de ${cycle.length}`}: {cycle[week]}</AlertTitle>
            {progressionOf(state).method === 'double' && 'Al llegar al máximo de repeticiones en todas las series, toca subir el peso. '}
            En definición, el objetivo es no perder fuerza.{isDeload(state, toISO(new Date())) && ' Lo que registre esta semana no cambia sus pesos.'}
          </Alert>
        )}

        <Box sx={{ gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, '& > *': { minWidth: 0 } }}>
          {sessions.map((s, i) => <SessionTable key={s.id} session={s} onLog={() => setLogging(s)} day={days[i] === undefined ? 'Sin día' : WEEKDAYS[days[i]]} />)}
        </Box>

        <CardioCard />
        <StrengthCard />
        <WorkoutTable />

        <DataTable
          title="Sus rutinas"
          subheader="Primero las de su fase. Solo una está en uso."
          minWidth={720}
          headCells={[
            { id: 'name', label: 'Rutina' },
            { id: 'phase', label: 'Fase' },
            { id: 'sessions', label: 'Sesiones', align: 'right' },
            { id: 'actions', label: '', width: 200 },
          ]}
          rows={[...own, { ...base, name: 'Rutina base' }].map((r) => {
            const isBase = r.id === BASE_TEMPLATE_ID;
            const active = isBase ? !chosen : chosen?.id === r.id;
            return (
              <TableRow hover key={r.id} selected={active}>
                <TableCell>
                  <Typography variant="subtitle2">{r.name}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>{isBase ? base.name : sessionNames(r)}</Typography>
                </TableCell>
                <TableCell><PhaseLabel phase={r.phase} /></TableCell>
                <TableCell align="right">{r.sessions.length}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {active ? <Label color="primary">En uso</Label> : <Button size="small" variant="soft" aria-label={`Usar ${r.name}`} onClick={() => use(isBase ? undefined : r.id, r.name)}>Usar</Button>}
                  {!isBase && (
                    <>
                      <Tooltip title="Editar"><IconButton aria-label={`Editar ${r.name}`} onClick={() => setEditing({ routine: r, use: false })} sx={{ ml: 1 }}><Iconify icon="solar:pen-bold" /></IconButton></Tooltip>
                      <Tooltip title="Borrar"><IconButton color="error" aria-label={`Borrar ${r.name}`} onClick={() => setDeleting(r)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton></Tooltip>
                    </>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        />
      </Stack>

      <WorkoutDialog session={logging ?? undefined} onClose={() => setLogging(null)} />
      <ImportDialog open={importing} clientId={client.id} onClose={() => setImporting(false)} />
      <RoutineEditor
        routine={editing?.routine ?? null}
        title={isNew ? `Nueva rutina de ${client.name}` : `Editar rutina de ${client.name}`}
        note={editing?.routine.source && 'Es su copia: la plantilla no cambia.'}
        onSave={handleSave}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Borrar rutina"
        content={`Se borrará ${deleting?.name} de ${client.name}. ${deleting?.id === chosen?.id ? 'Es la que está en uso: pasará a la rutina base. ' : ''}Las plantillas no cambian.`}
        action={
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              if (deleting) update((prev) => removeRoutine(prev, deleting.id));
              setDeleting(null);
              toast.success('Rutina borrada');
            }}
          >
            Borrar
          </Button>
        }
      />
    </Page>
  );
}
