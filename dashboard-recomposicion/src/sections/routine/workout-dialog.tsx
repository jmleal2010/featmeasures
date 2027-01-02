'use client';

import type { AppState } from 'src/types/progress';
import type { SetType, Workout, LoggedSet, RoutineSession } from 'src/types/routine';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import useMediaQuery from '@mui/material/useMediaQuery';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { todayISO } from 'src/lib/coach';
import { supersetTags } from 'src/lib/exercises';
import { workoutSchema } from 'src/store/repository';
import { useProgress } from 'src/store/progress-context';
import { isDeload, baseRoutine, activeRoutine } from 'src/lib/routine';
import { nextWeight, saveWorkout, progressionOf } from 'src/lib/workouts';
import { asksRir, SET_TYPES, setTypesOf, workingSets, hasExtraReps } from 'src/lib/progression';

import { toast } from 'src/components/snackbar';
import { NumberInput } from 'src/components/number-input';

import { nextLabel } from './next-weight';

// ----------------------------------------------------------------------

type Row = { type: SetType; weight: number | null; reps: number | null; extraReps: number | null; rir: number | null };
type Block = { exerciseId: string; name: string; planned: number; target?: string; tag?: string; step: number; rir: boolean; rows: Row[] };

const blank = (type: SetType, weight: number | null = null): Row => ({ type, weight, reps: null, extraReps: null, rir: null });
const toRow = ({ type, weight, reps, extraReps, rir }: LoggedSet): Row => ({ type, reps, weight: weight ?? null, extraReps: extraReps ?? null, rir: rir ?? null });

/** Los ejercicios de la sesión, con lo ya apuntado si se está editando */
function createBlocks(state: AppState, session?: RoutineSession, edit?: Workout): Block[] {
  const tags = supersetTags(session?.exercises ?? []);
  const blocks = (session?.exercises ?? []).map((e): Block => {
    const logged = edit?.exercises.find((x) => x.exerciseId === e.id);
    const next = nextWeight(state, e);
    // Las series que no se apuntaron se pueden añadir ahora
    const missing = setTypesOf(e);
    logged?.sets.forEach((s) => { const i = missing.indexOf(s.type); if (i >= 0) missing.splice(i, 1); });
    return {
      exerciseId: e.id,
      name: logged?.name ?? e.name,
      tag: tags.get(e.id)?.tag,
      planned: logged?.planned ?? workingSets(e),
      step: progressionOf(state, e).step,
      rir: progressionOf(state, e).method === 'rir',
      target: [`${workingSets(e)} × ${e.reps}`, !edit && nextLabel(next)].filter(Boolean).join(' · '),
      rows: [...(logged?.sets.map(toRow) ?? []), ...missing.map((type) => blank(type, edit || type === 'warmup' ? null : next?.weight))],
    };
  });
  // Los que ya no están en la rutina
  const gone = (edit?.exercises ?? []).filter((e) => !blocks.some((b) => b.exerciseId === e.exerciseId));
  return [...blocks, ...gone.map((e) => ({ ...e, step: 2.5, rir: false, rows: e.sets.map(toRow) }))];
}

type Props = { session?: RoutineSession; edit?: Workout; onClose: () => void };

/** Apuntar lo que ha hecho en una sesión, o corregirlo */
export function WorkoutDialog({ session, edit, onClose }: Props) {
  const small = useMediaQuery((theme) => theme.breakpoints.down('sm'));
  const open = !!(session || edit);
  // Solo se cierra con sus botones: un clic fuera no puede tirar lo escrito
  return (
    <Dialog open={open} fullWidth maxWidth="md" fullScreen={small}>
      {open && <WorkoutForm session={session} edit={edit} onClose={onClose} />}
    </Dialog>
  );
}

function WorkoutForm({ session: picked, edit, onClose }: Props) {
  const { state, update } = useProgress();
  const session = picked ?? [baseRoutine(state), ...(state.routines ?? [])].flatMap((r) => r.sessions).find((s) => s.id === edit?.sessionId);
  const [date, setDate] = useState(edit?.date ?? todayISO());
  const [blocks, setBlocks] = useState(() => createBlocks(state, session, edit));
  const [error, setError] = useState('');

  const deload = edit?.date === date ? !!edit.deload : isDeload(state, date);

  const setRow = (b: number, r: number, change: Partial<Row>) => {
    setError('');
    setBlocks((list) =>
      list.map((block, i) => {
        if (i !== b) return block;
        const before = block.rows[r];
        return {
          ...block,
          rows: block.rows.map((row, k) => {
            if (k === r) return { ...row, ...change };
            // El peso pasa a las series siguientes que aún no se han hecho y llevaban el mismo
            const follows = k > r && 'weight' in change && before.type !== 'warmup' && row.type !== 'warmup' && row.reps === null && row.weight === before.weight;
            return follows ? { ...row, weight: change.weight! } : row;
          }),
        };
      })
    );
  };

  const handleSave = () => {
    if (!dayjs(date).isValid() || date > todayISO()) {
      setError('Elige una fecha de hoy o anterior.');
      return;
    }
    const exercises = blocks
      .map(({ exerciseId, name, planned, rows }) => ({
        exerciseId,
        name,
        planned,
        sets: rows
          .filter((r) => r.reps !== null)
          .map((r) => ({ type: r.type, reps: r.reps!, weight: r.weight || undefined, extraReps: r.extraReps ?? undefined, rir: r.rir ?? undefined })),
      }))
      .filter((e) => e.sets.length);
    if (!exercises.length) {
      setError('Apunta las repeticiones de al menos una serie.');
      return;
    }
    const result = workoutSchema.safeParse({
      id: edit?.id ?? crypto.randomUUID(),
      date,
      routineId: edit?.routineId ?? activeRoutine(state).id,
      sessionId: edit?.sessionId ?? session!.id,
      name: edit?.name ?? session!.name,
      deload: deload || undefined,
      exercises,
    });
    if (!result.success) {
      setError('Revisa los números: las repeticiones van sin decimales, hasta 1000 kg y RIR de 0 a 10.');
      return;
    }
    update((prev) => saveWorkout(prev, result.data));
    toast.success(edit ? 'Sesión actualizada' : 'Sesión registrada');
    onClose();
  };

  return (
    <>
      <DialogTitle>{edit ? 'Editar' : 'Registrar'} {edit?.name ?? session?.name}</DialogTitle>
      {/* Fuera de lo que se desplaza: se ve aunque se haya bajado */}
      {error && <Alert severity="error" sx={{ mx: 3, mb: 2, flexShrink: 0 }}>{error}</Alert>}
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <DatePicker label="Fecha" disableFuture value={dayjs(date)} onChange={(value) => { setError(''); setDate(value?.isValid() ? value.format('YYYY-MM-DD') : ''); }} />
          <Alert severity="info">
            {deload ? 'Semana de descarga: se guarda, pero no cambia sus próximos pesos.' : 'Deja en blanco las repeticiones de las series que no haya hecho. Sin kilos, cuenta como peso corporal.'}
          </Alert>
          {blocks.map((block, b) => (
            <Box key={block.exerciseId} sx={{ p: 2, gap: 2, display: 'flex', borderRadius: 1.5, flexDirection: 'column', bgcolor: 'background.neutral' }}>
              <div>
                <Typography variant="subtitle2">{block.tag && `${block.tag} · `}{block.name}</Typography>
                {block.target && <Typography variant="caption" sx={{ color: 'text.secondary' }}>{block.target}</Typography>}
              </div>
              {block.rows.map((row, r) => {
                const name = `serie ${r + 1} de ${block.name}`;
                return (
                  <Box key={r} sx={{ gap: 1.5, display: 'grid', alignItems: 'center', gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr repeat(3, 136px)' }, '& > *': { minWidth: 0 } }}>
                    <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
                      <Typography variant="body2">Serie {r + 1}</Typography>
                      {row.type !== 'normal' && <Typography variant="caption" sx={{ color: 'text.secondary' }}>{SET_TYPES[row.type].label}</Typography>}
                    </Box>
                    <NumberInput label={`Kilos, ${name}`} captionText="kg" max={1000} step={block.step} value={row.weight} onChange={(_, weight) => setRow(b, r, { weight })} />
                    <NumberInput label={`Repeticiones, ${name}`} captionText="reps" max={999} value={row.reps} onChange={(_, reps) => setRow(b, r, { reps })} />
                    {hasExtraReps(row.type) && <NumberInput label={`Repeticiones extra, ${name}`} captionText="reps extra" max={999} value={row.extraReps} onChange={(_, extraReps) => setRow(b, r, { extraReps })} />}
                    {asksRir(row.type) && (block.rir || row.rir !== null) && <NumberInput label={`RIR, ${name}`} captionText="RIR" max={10} value={row.rir} onChange={(_, rir) => setRow(b, r, { rir })} />}
                  </Box>
                );
              })}
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </>
  );
}
