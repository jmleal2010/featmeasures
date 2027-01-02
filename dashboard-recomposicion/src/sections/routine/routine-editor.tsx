'use client';

import type { Phase } from 'src/types/progress';
import type { SetType, Routine, Exercise, RoutineSession } from 'src/types/routine';

import { z } from 'zod';
import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import Autocomplete from '@mui/material/Autocomplete';
import useMediaQuery from '@mui/material/useMediaQuery';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useCoach } from 'src/store/coach-context';
import { routineSchema } from 'src/store/repository';
import { PHASES, PHASE_NAMES } from 'src/lib/projection';
import { SET_TYPES, setTypesOf } from 'src/lib/progression';
import { mediaOf, searchNames, supersetTags, cleanSupersets, toggleSuperset } from 'src/lib/exercises';
import { MAX_REST, TEMPLATES, restLabel, newSession, copySession, newExercise, MAX_SESSIONS } from 'src/lib/routine';

import { Iconify } from 'src/components/iconify';
import { NumberInput } from 'src/components/number-input';

import { ALL_PHASES } from './parts';
import { RoutineExtras } from './routine-extras';
import { progressionOk, ProgressionFields } from './progression-fields';
import { Credit, useExercises, ExerciseImage, ExercisePicker } from './exercise-media';

// ----------------------------------------------------------------------

const MAX_EXERCISES = 20;

/** Repeticiones y notas, con la altura y la letra de NumberInput: toda la fila mide lo mismo */
const sameSize = {
  '& .MuiOutlinedInput-root': { height: 54 },
  '& .MuiOutlinedInput-input, & .MuiInputLabel-root:not(.MuiInputLabel-shrink)': { typography: 'body2' },
};

type Props = {
  /** Lo que se edita. Nulo: cerrado. */
  routine: Routine | null;
  title: string;
  note?: string;
  onSave: (routine: Routine) => void;
  onClose: () => void;
};

/** Editor único de rutinas: sirve igual para una plantilla y para la rutina de un cliente. */
export function RoutineEditor({ routine, ...other }: Props) {
  const small = useMediaQuery((theme) => theme.breakpoints.down('sm'));
  // Solo se cierra con sus botones: un clic fuera no puede tirar lo escrito
  return (
    <Dialog open={!!routine} fullWidth maxWidth="md" fullScreen={small}>
      {routine && <EditorForm key={routine.id} routine={routine} {...other} />}
    </Dialog>
  );
}

type Known = Pick<Exercise, 'muscle' | 'media' | 'video'>;

/** Ejercicios ya usados en cualquier rutina y, detrás, los que traen ilustración */
function useCatalog() {
  const { state } = useCoach();
  const library = useExercises();
  return useMemo(() => {
    const catalog = new Map<string, Known>();
    [...TEMPLATES, ...state.routines, ...state.clients.flatMap((c) => c.state?.routines ?? [])].forEach((r) =>
      r.sessions.forEach((s) => s.exercises.forEach((e) => {
        const known = catalog.get(e.name);
        if (!known?.muscle) catalog.set(e.name, { muscle: e.muscle, media: mediaOf(e), video: e.video ?? known?.video });
        else if (!known.video) known.video = e.video;
      }))
    );
    const sorted = (list: Iterable<string>) => [...new Set(list)].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'));
    const used = sorted(catalog.keys());
    library.forEach((e) => { if (!catalog.has(e.name)) catalog.set(e.name, { muscle: e.muscle, media: e.id }); });
    return { catalog, names: [...used, ...library.map((e) => e.name).filter((name) => !used.includes(name))], muscles: sorted([...catalog.values()].map((e) => e.muscle)) };
  }, [state.routines, state.clients, library]);
}

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** Con todas normales no hace falta guardar nada */
const cleanTypes = (e: Exercise) => (setTypesOf(e).some((t) => t !== 'normal') ? setTypesOf(e) : undefined);

const setsOk = (sets: number | null) => sets !== null && Number.isInteger(sets) && sets >= 1 && sets <= 20;
const restOk = (rest?: number) => rest === undefined || (Number.isInteger(rest) && rest >= 0 && rest <= MAX_REST);
const videoOk = (video?: string) => !video?.trim() || z.url({ protocol: /^https?$/ }).safeParse(video.trim()).success;
const exerciseOk = (e: Exercise) => videoOk(e.video) && !!e.name.trim() && setsOk(e.sets) && restOk(e.rest) && !!e.reps.trim() && progressionOk(e.progression);
const sessionOk = (s: RoutineSession) => !!s.name.trim() && s.exercises.length > 0 && s.exercises.every(exerciseOk);

function EditorForm({ routine, title, note, onSave, onClose }: Omit<Props, 'routine'> & { routine: Routine }) {
  const { catalog, names, muscles } = useCatalog();
  const [draft, setDraft] = useState(routine);
  const [tab, setTab] = useState(0);
  const [checked, setChecked] = useState(false);
  const session = draft.sessions[tab];

  const setSessions = (fn: (sessions: RoutineSession[]) => RoutineSession[]) => setDraft((prev) => ({ ...prev, sessions: fn(prev.sessions) }));
  const setSession = (change: Partial<RoutineSession>) =>
    setSessions((list) => list.map((s) => (s.id === session.id ? { ...s, ...change } : s)));
  const setExercises = (fn: (exercises: Exercise[]) => Exercise[]) =>
    setSessions((list) => list.map((s) => (s.id === session.id ? { ...s, exercises: fn(s.exercises) } : s)));
  const setExercise = (id: string, change: Partial<Exercise>) => setExercises((list) => list.map((e) => (e.id === id ? { ...e, ...change } : e)));

  const addSession = (added: RoutineSession) => {
    setSessions((list) => [...list, added]);
    setTab(draft.sessions.length);
  };
  const moveSession = (to: number) => {
    setSessions((list) => move(list, tab, to));
    setTab(to);
  };
  const removeSession = () => {
    setSessions((list) => list.filter((s) => s.id !== session.id));
    setTab(Math.max(0, tab - 1));
  };

  const handleSave = () => {
    const clean = {
      ...draft,
      sessions: draft.sessions.map((s) => ({ ...s, exercises: cleanSupersets(s.exercises).map((e) => ({ ...e, notes: e.notes?.trim() || undefined, video: e.video?.trim() || undefined, setTypes: cleanTypes(e) })) })),
    };
    const result = routineSchema.safeParse({ ...clean, cardio: draft.cardio?.map((c) => ({ ...c, notes: c.notes?.trim() || undefined })) });
    if (result.success) {
      onSave(result.data);
      return;
    }
    setChecked(true);
    const wrong = draft.sessions.findIndex((s) => !sessionOk(s));
    if (sessionOk(session) && wrong >= 0) setTab(wrong);
  };

  const required = (value: string) => checked && !value.trim();
  const incomplete = checked && (!draft.name.trim() || !draft.sessions.every(sessionOk) || draft.cardio?.some((c) => !c.name.trim()));
  const full = draft.sessions.length >= MAX_SESSIONS;
  const tags = supersetTags(session.exercises);

  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      {/* Fuera de lo que se desplaza: se ve aunque se haya bajado */}
      {incomplete && (
        <Alert severity="error" sx={{ mx: 3, mb: 2, flexShrink: 0 }}>
          {session.exercises.length ? 'No se puede guardar: completa los campos marcados en rojo.' : 'No se puede guardar: añade al menos un ejercicio a esta sesión.'}
        </Alert>
      )}
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {note && <Alert severity="info">{note}</Alert>}
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' } }}>
            <TextField label="Nombre de la rutina" value={draft.name} error={required(draft.name)} helperText={required(draft.name) && 'Escribe el nombre'} onChange={(e) => setDraft({ ...draft, name: e.target.value })} slotProps={{ htmlInput: { maxLength: 60 } }} />
            <TextField select label="Fase (opcional)" value={draft.phase ?? 'all'} onChange={(e) => setDraft({ ...draft, phase: e.target.value === 'all' ? null : (e.target.value as Phase) })}>
              <MenuItem value="all">{ALL_PHASES}</MenuItem>
              {PHASES.map((p) => <MenuItem key={p} value={p}>{PHASE_NAMES[p]}</MenuItem>)}
            </TextField>
            <TextField label="Descripción (opcional)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} sx={{ gridColumn: '1 / -1' }} slotProps={{ htmlInput: { maxLength: 300 } }} />
          </Box>

          <Box>
            <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
              <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile aria-label="Sesiones" sx={{ flexGrow: 1, minWidth: 0 }}>
                {draft.sessions.map((s, i) => (
                  <Tab key={s.id} label={s.name.trim() || `Sesión ${i + 1}`} {...(checked && !sessionOk(s) && { iconPosition: 'end', icon: <Iconify icon="solar:danger-triangle-bold" width={18} aria-label="Faltan datos" sx={{ color: 'error.main' }} /> })} />
                ))}
              </Tabs>
              <Button size="small" disabled={full} startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => addSession(newSession())} sx={{ flexShrink: 0 }}>Sesión</Button>
            </Box>
            <Divider />
          </Box>

          <Box sx={{ gap: 1, display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, alignItems: 'flex-start' }}>
            <TextField fullWidth label={`Nombre de la sesión ${tab + 1}`} placeholder="Empuje, Pierna, Torso…" value={session.name} error={required(session.name)} helperText={required(session.name) && 'Escribe el nombre'} onChange={(e) => setSession({ name: e.target.value })} slotProps={{ htmlInput: { maxLength: 40 } }} />
            <Box sx={{ display: 'flex', flexShrink: 0, pt: { sm: 1 } }}>
              <IconButton aria-label="Adelantar sesión" disabled={tab === 0} onClick={() => moveSession(tab - 1)}><Iconify icon="eva:arrow-ios-back-fill" /></IconButton>
              <IconButton aria-label="Retrasar sesión" disabled={tab === draft.sessions.length - 1} onClick={() => moveSession(tab + 1)}><Iconify icon="eva:arrow-ios-forward-fill" /></IconButton>
              <IconButton aria-label="Duplicar sesión" disabled={full} onClick={() => addSession({ ...copySession(session), name: `${session.name} (copia)`.slice(0, 40) })}><Iconify icon="solar:copy-bold" /></IconButton>
              <IconButton aria-label="Quitar sesión" color="error" disabled={draft.sessions.length === 1} onClick={removeSession}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
            </Box>
          </Box>

          {session.exercises.map((e, i) => {
            const label = e.name.trim() || `ejercicio ${i + 1}`;
            const group = tags.get(e.id);
            const joined = !!group && !group.first;
            return (
              <Box key={e.id} sx={{ p: 2, gap: 2, display: 'flex', borderRadius: 1.5, flexDirection: 'column', bgcolor: 'background.neutral' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>Ejercicio {i + 1}{group && ` · ${group.name} ${group.tag}`}</Typography>
                  {e.video === undefined && <Button size="small" color="inherit" aria-label={`Añadir vídeo a ${label}`} onClick={() => setExercise(e.id, { video: '' })}>Añadir vídeo</Button>}
                  {i > 0 && <Button size="small" color={joined ? 'primary' : 'inherit'} aria-pressed={joined} aria-label={`${joined ? 'Separar' : 'Unir'} ${label} ${joined ? 'del' : 'con el'} anterior`} onClick={() => setExercises((list) => toggleSuperset(list, i, crypto.randomUUID()))}>{joined ? 'Separar' : 'Unir al anterior'}</Button>}
                  <IconButton size="small" aria-label={`Subir ${label}`} disabled={i === 0} onClick={() => setExercises((list) => move(list, i, i - 1))}><Iconify icon="eva:arrow-ios-upward-fill" /></IconButton>
                  <IconButton size="small" aria-label={`Bajar ${label}`} disabled={i === session.exercises.length - 1} onClick={() => setExercises((list) => move(list, i, i + 1))}><Iconify icon="eva:arrow-ios-downward-fill" /></IconButton>
                  <IconButton size="small" color="error" aria-label={`Quitar ${label}`} onClick={() => setExercises((list) => list.filter((x) => x.id !== e.id))}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
                </Box>
                <Box sx={{ gap: 2, display: 'flex', alignItems: 'flex-start' }}>
                  <ExercisePicker name={label} media={mediaOf(e)} onPick={(info) => setExercise(e.id, { media: info.id, ...(!e.name.trim() && { name: info.name }), ...(!e.muscle.trim() && { muscle: info.muscle }) })} />
                  <Box sx={{ gap: 2, flexGrow: 1, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' }, '& > *': { minWidth: 0 } }}>
                    <Autocomplete
                      freeSolo
                      options={names}
                      value={e.name}
                      inputValue={e.name}
                      // Con `inputValue` no filtraría: coincide siempre con el valor y el campo cree que no se ha escrito nada
                      filterOptions={(options) => searchNames(options, e.name).slice(0, 50)}
                      // Al escribir otro nombre, la imagen elegida ya no tiene por qué ser la suya
                      onInputChange={(_, name, reason) => setExercise(e.id, { name, ...(reason === 'input' && { media: undefined, video: undefined }) })}
                      onChange={(_, name) => { if (name) setExercise(e.id, { name, media: catalog.get(name)?.media, video: catalog.get(name)?.video, muscle: catalog.get(name)?.muscle || e.muscle }); }}
                      renderOption={({ key, ...props }, name) => {
                        const media = catalog.get(name)?.media;
                        return <Box component="li" key={key} {...props} sx={{ gap: 1.5 }}>{media ? <ExerciseImage still media={media} sx={{ width: 40 }} /> : <Box sx={{ width: 40 }} />}{name}</Box>;
                      }}
                      renderInput={(params) => <TextField {...params} label="Ejercicio" error={required(e.name)} helperText={required(e.name) && 'Elige o escribe uno'} slotProps={{ htmlInput: { ...params.inputProps, maxLength: 80 } }} />}
                    />
                    <Autocomplete
                      freeSolo
                      options={muscles}
                      value={e.muscle}
                      inputValue={e.muscle}
                      onInputChange={(_, muscle) => setExercise(e.id, { muscle })}
                      renderInput={(params) => <TextField {...params} label="Músculo" slotProps={{ htmlInput: { ...params.inputProps, maxLength: 40 } }} />}
                    />
                  </Box>
                </Box>
                <Box sx={{ gap: 2, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr 1fr', sm: '136px 136px 136px 1fr' }, '& > *': { minWidth: 0 }, ...sameSize }}>
                  <NumberInput
                    label={`Series de ${label}`}
                    captionText="series"
                    min={1}
                    max={20}
                    step={1}
                    value={e.sets}
                    error={checked && !setsOk(e.sets)}
                    helperText={checked && !setsOk(e.sets) ? 'De 1 a 20' : undefined}
                    onChange={(_, sets) => setExercise(e.id, { sets: sets as number })}
                  />
                  <TextField label="Repeticiones" placeholder="8-12" value={e.reps} error={required(e.reps)} helperText={required(e.reps) ? 'Escríbelas' : 'O tiempo: 30 s'} onChange={(x) => setExercise(e.id, { reps: x.target.value })} slotProps={{ htmlInput: { maxLength: 20 } }} />
                  <NumberInput
                    label={`Descanso entre series de ${label}, en segundos`}
                    captionText="descanso"
                    min={0}
                    max={MAX_REST}
                    step={15}
                    value={e.rest ?? null}
                    error={checked && !restOk(e.rest)}
                    helperText={checked && !restOk(e.rest) ? `De 0 a ${MAX_REST}` : e.rest !== undefined && e.rest >= 60 && restOk(e.rest) ? restLabel(e.rest) : group && !group.last ? 'Al acabar la ronda' : 'Segundos'}
                    onChange={(_, rest) => setExercise(e.id, { rest: rest ?? undefined })}
                  />
                  <TextField label="Notas" placeholder="Técnica, peso…" value={e.notes ?? ''} onChange={(x) => setExercise(e.id, { notes: x.target.value })} slotProps={{ htmlInput: { maxLength: 200 } }} />
                </Box>
                {e.video !== undefined && (
                  <TextField type="url" label="Vídeo con la técnica (opcional)" placeholder="https://youtu.be/…" value={e.video ?? ''} error={checked && !videoOk(e.video)} helperText={checked && !videoOk(e.video) && 'Pega el enlace entero, con https://'} onChange={(x) => setExercise(e.id, { video: x.target.value })} slotProps={{ htmlInput: { maxLength: 300 } }} />
                )}
                {setsOk(e.sets) && (
                  <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, '& > *': { minWidth: 0 } }}>
                    {setTypesOf(e).map((type, n) => (
                      <TextField
                        key={n}
                        select
                        size="small"
                        label={`Serie ${n + 1}`}
                        value={type}
                        onChange={(x) => setExercise(e.id, { setTypes: setTypesOf(e).map((t, k) => (k === n ? (x.target.value as SetType) : t)) })}
                        slotProps={{ select: { renderValue: (value) => SET_TYPES[value as SetType].label } }}
                      >
                        {(Object.keys(SET_TYPES) as SetType[]).map((t) => (
                          <MenuItem key={t} value={t}>
                            <div>
                              {SET_TYPES[t].label}
                              {SET_TYPES[t].hint && <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>{SET_TYPES[t].hint}</Typography>}
                            </div>
                          </MenuItem>
                        ))}
                      </TextField>
                    ))}
                  </Box>
                )}
                <ProgressionFields inherit label="Progresión" value={e.progression} onChange={(progression) => setExercise(e.id, { progression })} />
              </Box>
            );
          })}
          <div>
            <Button variant="soft" color="primary" disabled={session.exercises.length >= MAX_EXERCISES} startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setExercises((list) => [...list, newExercise()])}>Añadir ejercicio</Button>
            <Box sx={{ mt: 2 }}><Credit /></Box>
          </div>
          <RoutineExtras routine={draft} checked={checked} onChange={(change) => setDraft((prev) => ({ ...prev, ...change }))} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </>
  );
}
