'use client';

import type { Routine } from 'src/types/routine';
import type { Phase, AppState } from 'src/types/progress';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import MenuItem from '@mui/material/MenuItem';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';
import ListSubheader from '@mui/material/ListSubheader';

import { approveLatest } from 'src/lib/review';
import { useCoach } from 'src/store/coach-context';
import { useProgress } from 'src/store/progress-context';
import { ffmi, targets, simulate } from 'src/lib/nutrition';
import { point, PHASES, PHASE_NAMES, PHASE_COLORS } from 'src/lib/projection';
import { num, fDate, toISO, fMonth, addDays, daysBetween } from 'src/lib/format';
import { byPhase, fitsPhase, saveRoutine, activeRoutine, chooseRoutine, importTemplate } from 'src/lib/routine';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { useAccess } from 'src/auth/session';

import { Page } from '../common/ui';
import { ALL_PHASES } from '../routine/parts';
import { DataTable } from '../common/data-table';
import { LineChart } from '../common/line-chart';
import { useKcalNotice } from '../common/kcal-notice';
import { AccentCard, AccentShape } from '../common/widgets';

// ----------------------------------------------------------------------

const RATES = [1, 1.5, 2];

export function GoalView() {
  const { state, update, latest } = useProgress();
  const { profile, phase } = state;
  const { state: coach } = useCoach();
  const { food, training } = useAccess();
  const [pending, setPending] = useState<Phase | null>(null);
  const [routineId, setRoutineId] = useState('');
  const { goalLeanMin, goalLeanMax, targetBodyFat, leanGainPerYear } = profile;
  const today = toISO(new Date());
  const ffmiLimit = profile.sex === 'h' ? 25 : 22;

  const { lean, fat, weight } = latest;
  const pendingTarget = pending && targets(profile, weight, pending, state.adjustment);
  const { ok, notice } = useKcalNotice(profile, food ? pendingTarget : null);

  const scenarios = useMemo(
    () =>
      lean === null
        ? []
        : RATES.map((rate) => ({
            rate,
            min: simulate(profile, weight, lean, goalLeanMin, rate),
            max: simulate(profile, weight, lean, goalLeanMax, rate),
          })),
    [profile, weight, lean, goalLeanMin, goalLeanMax]
  );

  if (lean === null || fat === null) {
    return (
      <Page title="Objetivo y fases">
        <Alert severity="warning">Revisa cintura y cuello en la última medición: no se puede estimar la masa magra.</Alert>
      </Page>
    );
  }

  const route = simulate(profile, weight, lean, goalLeanMax, leanGainPerYear);
  const dateOf = (week: number) => addDays(latest.date, week * 7);
  const years = (s: { weeks: number; reached: boolean }) => (s.reached ? `${num(s.weeks / 52, 1)} años` : 'Más de 25 años');

  const next: { phase: Phase; text: string } | null =
    phase === 'deficit' && fat <= targetBodyFat
      ? { phase: 'maintenance', text: `Ya está en torno al ${num(targetBodyFat)} % de grasa. Toca mantener dos semanas.` }
      : phase === 'maintenance' && daysBetween(state.phaseStart, today) >= 14
        ? { phase: 'surplus', text: 'Lleva dos semanas manteniendo. Puede empezar a subir despacio.' }
        : phase === 'surplus' && fat >= targetBodyFat + 3
          ? { phase: 'deficit', text: `Ha llegado al ${num(targetBodyFat + 3)} % de grasa. Toca una definición corta.` }
          : null;

  // Al cambiar de fase se puede elegir también la rutina: una suya, una plantilla o seguir igual
  const askPhase = (p: Phase) => {
    setRoutineId('');
    setPending(p);
  };
  const current = activeRoutine(state);
  const fitting = (list: Routine[]) => (pending ? list.filter((r) => fitsPhase(r, pending)).sort(byPhase(pending)) : []);
  const ownRoutines = fitting(state.routines ?? []).filter((r) => r.id !== current.id);
  const templates = fitting(coach.routines);
  const routineLabel = (r: Routine) => `${r.name} · ${r.phase ? PHASE_NAMES[r.phase] : ALL_PHASES}`;

  const changePhase = () => {
    if (!pending) return;
    const own = ownRoutines.find((r) => `own:${r.id}` === routineId);
    const template = templates.find((r) => `template:${r.id}` === routineId);
    const copy = template && importTemplate(template);
    const withRoutine = (s: AppState) => (own ? chooseRoutine(s, own.id) : copy ? saveRoutine(s, copy, true) : s);
    update((prev) => ({
      ...approveLatest(withRoutine(prev)),
      phase: pending,
      // Una medición de hace 3 días o menos vale como punto de partida
      phaseStart: daysBetween(latest.date, today) <= 3 ? latest.date : today,
    }));
    toast.success(`Fase cambiada a ${PHASE_NAMES[pending].toLowerCase()}`);
    setPending(null);
  };

  return (
    <Page
      title={`Objetivo: ${num(goalLeanMin)}–${num(goalLeanMax)} kg de masa magra`}
      description="Se avanza por ciclos: definir hasta bajar la grasa, mantener dos semanas y subir despacio. Así cada kilo nuevo es músculo en la mayor proporción posible."
    >
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' } }}>
        <AccentCard icon="solar:dumbbell-large-minimalistic-bold" color="secondary" label="Masa magra ahora" value={`${num(lean, 1)} kg`} detail={`FFMI ${num(ffmi(lean, profile.height), 1)}`} />
        <AccentCard icon="solar:flag-bold" color="primary" label={`Falta hasta ${num(goalLeanMin)} kg`} value={`${num(Math.max(0, goalLeanMin - lean), 1)} kg`} detail={`FFMI ${num(ffmi(goalLeanMin, profile.height), 1)}`} />
        <AccentCard icon="solar:cup-star-bold" color="warning" label={`Falta hasta ${num(goalLeanMax)} kg`} value={`${num(Math.max(0, goalLeanMax - lean), 1)} kg`} detail={`FFMI ${num(ffmi(goalLeanMax, profile.height), 1)}`} />
        <AccentCard icon="solar:user-id-bold" color="info" label={`Peso en la báscula al ${num(targetBodyFat)} %`} value={`${num(goalLeanMin / (1 - targetBodyFat / 100))}–${num(goalLeanMax / (1 - targetBodyFat / 100))} kg`} detail="Lo que pesaría con el objetivo cumplido" />
      </Box>

      {ffmi(goalLeanMin, profile.height) > ffmiLimit ? (
        <Alert severity="warning" sx={{ my: 3 }}>
          <AlertTitle>Es un objetivo muy por encima de lo habitual</AlertTitle>
          En natural, pocas personas pasan de un FFMI de {ffmiLimit}, y este objetivo pide {num(ffmi(goalLeanMin, profile.height), 0)}–{num(ffmi(goalLeanMax, profile.height), 0)}. El plan va en esa dirección sin sacrificar músculo, pero no se puede asegurar que llegue. Además, la cinta puede fallar 3–4 puntos de grasa: una DEXA diría de cuánta masa magra parte de verdad.
        </Alert>
      ) : (
        <Alert severity="info" sx={{ my: 3 }}>
          La cinta puede fallar 3–4 puntos de grasa: conviene mirar la tendencia más que el dato de un día.
        </Alert>
      )}

      <Card sx={{ p: 3, mb: 3 }}>
        <AccentShape color={PHASE_COLORS[phase]} />
        <Typography variant="h6" sx={{ gap: 1, mb: 1, display: 'flex', alignItems: 'center' }}>Fase actual <Label color={PHASE_COLORS[phase]}>{PHASE_NAMES[phase]}</Label></Typography>
        <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
          Desde el {fDate(state.phaseStart)}. {next ? next.text : { deficit: `Sigue hasta el ${num(targetBodyFat)} % de grasa (ahora ${num(fat, 1)} %).`, maintenance: 'Mantener dos semanas para recuperar fuerza y conocer su gasto real.', surplus: `Sigue subiendo despacio hasta el ${num(targetBodyFat + 3)} % de grasa.` }[phase]}
        </Typography>
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
          {PHASES.map((p) => (
            <Button key={p} disabled={p === phase} color={next?.phase === p ? 'primary' : 'inherit'} variant={next?.phase === p ? 'contained' : 'outlined'} startIcon={<Iconify icon="solar:transfer-horizontal-bold-duotone" />} onClick={() => askPhase(p)}>
              Pasar a {PHASE_NAMES[p].toLowerCase()}
            </Button>
          ))}
        </Box>
      </Card>

      <Box sx={{ mb: 3 }}>
        <DataTable
          title="Cuánto puede tardar"
          subheader="Según el músculo que ganes en un año de volumen. En alguien ya entrenado, entre 1 y 1,5 kg es muy buen resultado."
          headCells={[
            { id: 'rate', label: 'Ritmo en volumen' },
            { id: 'min', label: `Hasta ${num(goalLeanMin)} kg` },
            { id: 'max', label: `Hasta ${num(goalLeanMax)} kg` },
          ]}
          rows={scenarios.map((s) => (
            <TableRow hover key={s.rate} selected={s.rate === leanGainPerYear}>
              <TableCell sx={{ typography: 'subtitle2' }}>{num(s.rate, 1)} kg de músculo al año</TableCell>
              <TableCell>{years(s.min)}</TableCell>
              <TableCell>{years(s.max)}</TableCell>
            </TableRow>
          ))}
          footer={
            <Typography variant="body2" sx={{ p: 3, color: 'text.secondary' }}>
              Incluye el tiempo que pasa definiendo, en el que solo se cuenta con conservar músculo. El cálculo supone un ritmo constante, pero lo normal es ganar cada vez menos: conviene tomar estos plazos como el mejor caso.
            </Typography>
          }
        />
      </Box>

      {route.blocks.length > 0 && (
        <>
          <Box sx={{ mb: 3 }}>
            <LineChart
              title="Camino previsto"
              subheader={`Simulación ganando ${num(leanGainPerYear, 1)} kg de músculo por año de volumen`}
              unit="kg"
              height={340}
              series={[
                { name: 'Masa magra', data: [point(latest.date, lean), ...route.blocks.map((b) => point(dateOf(b.endWeek), b.endLean))] },
                { name: 'Peso total', data: [point(latest.date, weight), ...route.blocks.map((b) => point(dateOf(b.endWeek), b.endWeight))] },
              ]}
            />
          </Box>
          <DataTable
            title="Próximas fases"
            subheader={`${food ? 'Fechas y macros orientativos' : 'Fechas orientativas'}: se recalculan con cada medición`}
            minWidth={food ? 1040 : 760}
            action={
              <TextField
                select
                size="small"
                label="Ritmo"
                value={leanGainPerYear}
                onChange={(e) => update((p) => ({ ...p, profile: { ...p.profile, leanGainPerYear: Number(e.target.value) } }))}
                sx={{ minWidth: 130 }}
              >
                {RATES.map((r) => <MenuItem key={r} value={r}>{num(r, 1)} kg/año</MenuItem>)}
              </TextField>
            }
            headCells={[
              { id: 'phase', label: 'Fase' },
              { id: 'dates', label: 'Fechas' },
              { id: 'weeks', label: 'Semanas' },
              { id: 'weight', label: 'Peso' },
              { id: 'fat', label: 'Grasa al final' },
              ...(food ? [{ id: 'kcal', label: 'Kcal entreno / descanso' }, { id: 'macros', label: 'P / C / G entreno' }] : []),
            ]}
            rows={route.blocks.slice(0, 7).map((b) => {
              const t = targets(profile, b.startWeight, b.phase, state.adjustment);
              return (
                <TableRow hover key={b.startWeek} sx={{ '& td': { whiteSpace: 'nowrap' } }}>
                  <TableCell><Label color={PHASE_COLORS[b.phase]}>{PHASE_NAMES[b.phase]}</Label></TableCell>
                  <TableCell>{fMonth(dateOf(b.startWeek))} – {fMonth(dateOf(b.endWeek))}</TableCell>
                  <TableCell>{b.endWeek - b.startWeek}</TableCell>
                  <TableCell>{num(b.startWeight, 1)} → {num(b.endWeight, 1)} kg</TableCell>
                  <TableCell>{num(b.endBodyFat, 1)} %</TableCell>
                  {food && <TableCell>{num(t.training.kcal)} / {num(t.rest.kcal)}</TableCell>}
                  {food && <TableCell>{num(t.training.p)} / {num(t.training.c)} / {num(t.training.f)} g</TableCell>}
                </TableRow>
              );
            })}
          />
        </>
      )}

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        title="Cambiar de fase"
        content={
          pending && (
            <>
              {notice && <Box sx={{ mb: 2 }}>{notice}</Box>}
              {food
                ? `Pasará a ${PHASE_NAMES[pending].toLowerCase()}: ${num(pendingTarget!.average)} kcal de media al día. El menú y los macros se recalculan.`
                : `Pasará a ${PHASE_NAMES[pending].toLowerCase()}. Su progreso se comparará con lo previsto para esa fase.`}
              {training && (
                <TextField select fullWidth label="Rutina" value={routineId} onChange={(e) => setRoutineId(e.target.value)} helperText="Solo salen las de esa fase y las generales. Las plantillas se copian." sx={{ mt: 3 }} slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}>
                  <MenuItem value="">Seguir con {current.name}</MenuItem>
                  {ownRoutines.length > 0 && <ListSubheader>Sus rutinas</ListSubheader>}
                  {ownRoutines.map((r) => <MenuItem key={r.id} value={`own:${r.id}`}>{routineLabel(r)}</MenuItem>)}
                  {templates.length > 0 && <ListSubheader>Plantillas</ListSubheader>}
                  {templates.map((r) => <MenuItem key={r.id} value={`template:${r.id}`}>{routineLabel(r)}</MenuItem>)}
                </TextField>
              )}
              {training && !routineId && !fitsPhase(current, pending) && <Alert severity="warning" sx={{ mt: 2 }}>{current.name} es para {PHASE_NAMES[current.phase!].toLowerCase()}.</Alert>}
            </>
          )
        }
        action={<Button variant="contained" disabled={!ok} onClick={changePhase}>Cambiar fase</Button>}
      />
    </Page>
  );
}
