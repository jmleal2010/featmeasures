'use client';

import type { Phase, Profile, BmrFormula } from 'src/types/progress';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Accordion from '@mui/material/Accordion';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';

import { num, signed } from 'src/lib/format';
import { routineDaysFor } from 'src/lib/plan';
import { PHASE_NAMES } from 'src/lib/projection';
import { profileSchema } from 'src/store/repository';
import { useProgress } from 'src/store/progress-context';
import { menuWeight, approveLatest } from 'src/lib/review';
import { ffmi, bodyFat, targets, FORMULA_NAMES } from 'src/lib/nutrition';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { NumberInput } from 'src/components/number-input';

import { Page } from '../common/ui';
import { KpiCard } from '../common/widgets';
import { ChecksTable } from './checks-table';
import { FormulasTab } from './formulas-tab';
import { ActivityCard } from './activity-card';
import { RealExpenditure } from './real-expenditure';
import { useKcalNotice } from '../common/kcal-notice';
import { TargetTable } from '../common/target-tables';

// ----------------------------------------------------------------------

const FIELDS = [
  { key: 'weight', label: 'Peso', unit: 'kg', min: 40, max: 250, step: 0.1 },
  { key: 'waist', label: 'Cintura', unit: 'cm', min: 50, max: 200, step: 0.5 },
  { key: 'neck', label: 'Cuello', unit: 'cm', min: 25, max: 70, step: 0.5 },
  { key: 'height', label: 'Altura', unit: 'cm', min: 130, max: 220, step: 1 },
  { key: 'age', label: 'Edad', unit: 'años', min: 18, max: 90, step: 1 },
  { key: 'trainingDays', label: 'Entrenos', unit: 'por semana', min: 1, max: 7, step: 1 },
  { key: 'deficit', label: 'Déficit', unit: '%', min: 5, max: 25, step: 1 },
  { key: 'surplus', label: 'Superávit', unit: 'kcal', min: 50, max: 500, step: 10 },
  { key: 'proteinPerKg', label: 'Proteína', unit: 'g/kg', min: 1.4, max: 2.6, step: 0.1 },
  { key: 'targetBodyFat', label: 'Grasa objetivo', unit: '%', min: 8, max: 35, step: 1 },
  { key: 'goalLeanMin', label: 'Magra mín.', unit: 'kg', min: 40, max: 130, step: 1 },
  { key: 'goalLeanMax', label: 'Magra máx.', unit: 'kg', min: 40, max: 130, step: 1 },
] as const;

type Key = (typeof FIELDS)[number]['key'];

/** Se tocan una vez o nunca */
const ADVANCED = new Set<Key>(['targetBodyFat', 'goalLeanMin', 'goalLeanMax']);

export function CalculatorView() {
  const { state, update, latest } = useProgress();
  const { profile } = state;
  const [tab, setTab] = useState('targets');
  const [more, setMore] = useState(false);
  const [formula, setFormula] = useState<BmrFormula>(profile.bmrFormula ?? 'tenHaaf');
  const [phase, setPhase] = useState<Phase>(state.phase);
  const [sex, setSex] = useState(profile.sex);
  const [activity, setActivity] = useState(profile.activity);
  const [hip, setHip] = useState<number | null>(profile.hip ?? null);
  const [form, setForm] = useState<Record<Key, number | null>>(
    () =>
      Object.fromEntries(
        FIELDS.map(({ key }) => {
          const value =
            key === 'weight' || key === 'waist' || key === 'neck'
              ? latest[key]
              : key === 'deficit'
                ? Math.round(profile.deficit * 100)
                : profile[key];
          return [key, value];
        })
      ) as Record<Key, number | null>
  );

  const invalid = (key: Key) => {
    const field = FIELDS.find((f) => f.key === key)!;
    const value = form[key];
    return value === null || value < field.min || value > field.max;
  };
  const draft: Profile = {
    sex,
    activity,
    bmrFormula: formula,
    measured: profile.measured,
    hip: hip ?? undefined,
    height: Number(form.height),
    age: Number(form.age),
    trainingDays: Number(form.trainingDays),
    deficit: Number(form.deficit) / 100,
    surplus: Number(form.surplus),
    proteinPerKg: Number(form.proteinPerKg),
    targetBodyFat: Number(form.targetBodyFat),
    goalLeanMin: Number(form.goalLeanMin),
    goalLeanMax: Number(form.goalLeanMax),
    leanGainPerYear: profile.leanGainPerYear,
  };
  const goalsOk = draft.goalLeanMin <= draft.goalLeanMax;
  const valid = !FIELDS.some((f) => invalid(f.key)) && goalsOk && profileSchema.safeParse(draft).success;

  const weight = Number(form.weight);
  const fat = valid ? bodyFat(draft, Number(form.waist), Number(form.neck)) : null;
  const lean = fat === null ? null : weight * (1 - fat / 100);
  const result = valid ? targets(draft, weight, phase, state.adjustment) : null;

  const saved = targets(profile, menuWeight(state), phase, state.adjustment);

  // Al guardar no cambian ni la fase ni el peso: aquí solo son para probar
  const { ok, notice } = useKcalNotice(draft, valid ? targets(draft, latest.weight, state.phase, state.adjustment) : null, { verb: 'Al guardar el perfil quedaría en' });

  const handleSave = () => {
    update((prev) => ({
      ...approveLatest(prev),
      profile: draft,
      // Si cambian los entrenos por semana, se reparten de nuevo
      ...(draft.trainingDays !== prev.profile.trainingDays && { routineDays: routineDaysFor(draft.trainingDays) }),
    }));
    toast.success('Perfil guardado: menú y macros actualizados');
  };

  const renderField = (f: (typeof FIELDS)[number]) => (
              <div key={f.key}>
                <Typography variant="subtitle2" noWrap sx={{ mb: 1 }}>{f.label}</Typography>
                <NumberInput
                  label={f.label}
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  captionText={f.unit}
                  value={form[f.key]}
                  error={invalid(f.key)}
                  helperText={invalid(f.key) ? `Entre ${num(f.min, f.min % 1 ? 1 : 0)} y ${num(f.max, f.max % 1 ? 1 : 0)}` : undefined}
                  onChange={(_, value) => setForm((p) => ({ ...p, [f.key]: value }))}
                />
              </div>
  );
  /** Lo que impide guardar no puede quedarse escondido */
  const hidden = !goalsOk || FIELDS.some((f) => (ADVANCED.has(f.key) || f.key === (phase === 'surplus' ? 'deficit' : 'surplus')) && invalid(f.key));

  return (
    <Page
      title="Calculadora"
      description="Prueba números sin miedo: nada cambia hasta que guardes el perfil. El peso, la cintura y el cuello se guardan como medición, en Progreso."
      action={<Button variant="contained" disabled={!valid || !ok} onClick={handleSave}>Guardar perfil</Button>}
    >
      {notice && <Box sx={{ mb: 3 }}>{notice}</Box>}
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile aria-label="Calculadoras" sx={{ mb: 3 }}>
        <Tab value="targets" label="Calorías y macros" />
        <Tab value="real" label="Gasto real" />
        <Tab value="formulas" label="Fórmulas y estudios" />
      </Tabs>

      {tab === 'real' && <RealExpenditure />}
      {tab === 'formulas' && (valid ? <FormulasTab profile={draft} weight={weight} waist={Number(form.waist)} fat={fat} /> : <Alert severity="warning">Corrige los campos marcados en Calorías y macros.</Alert>)}

      <Box sx={{ gap: 3, display: tab === 'targets' ? 'grid' : 'none', alignItems: 'start', gridTemplateColumns: { xs: '1fr', lg: '360px 1fr' }, '& > *': { minWidth: 0 } }}>
        <Stack spacing={3}>
        <Card sx={{ p: 3 }}>
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <TextField select label="Fase" value={phase} onChange={(e) => setPhase(e.target.value as Phase)} sx={{ gridColumn: '1 / -1' }}>
              {(Object.keys(PHASE_NAMES) as Phase[]).map((p) => <MenuItem key={p} value={p}>{PHASE_NAMES[p]}</MenuItem>)}
            </TextField>
            <TextField select label="Sexo" value={sex} onChange={(e) => setSex(e.target.value as Profile['sex'])}>
              <MenuItem value="h">Hombre</MenuItem>
              <MenuItem value="m">Mujer</MenuItem>
            </TextField>
            <TextField select label="Actividad" value={activity} onChange={(e) => setActivity(Number(e.target.value))}>
              <MenuItem value={1.4}>Baja (1,4)</MenuItem>
              <MenuItem value={1.55}>Media (1,55)</MenuItem>
              <MenuItem value={1.7}>Alta (1,7)</MenuItem>
              <MenuItem value={1.85}>Muy alta (1,85)</MenuItem>
              {![1.4, 1.55, 1.7, 1.85].includes(activity) && <MenuItem value={activity}>{`A medida (${num(activity, 2)})`}</MenuItem>}
            </TextField>
            {FIELDS.filter((f) => !ADVANCED.has(f.key) && f.key !== (phase === 'surplus' ? 'deficit' : 'surplus')).map(renderField)}
            {sex === 'm' && (
              <div>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Cadera</Typography>
                <NumberInput label="Cadera" min={60} max={200} step={0.5} captionText="cm" value={hip} onChange={(_, value) => setHip(value)} />
              </div>
            )}
          </Box>
          <Accordion disableGutters variant="outlined" expanded={more || hidden} onChange={(_, open) => setMore(open)} sx={{ mt: 3, borderRadius: 1.5, overflow: 'hidden', '&&': { border: '1px solid', borderColor: 'divider' }, '&::before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<Iconify icon="eva:arrow-ios-downward-fill" />} sx={{ '&&&': { px: 2 } }}>
              <Typography component="span" variant="subtitle2">Avanzado</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ '&&&': { px: 2, pb: 2 }, gap: 2, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
              <TextField select label="Fórmula del metabolismo basal" value={formula} onChange={(e) => setFormula(e.target.value as BmrFormula)} sx={{ gridColumn: '1 / -1' }}>
                {(Object.keys(FORMULA_NAMES) as BmrFormula[]).map((f) => <MenuItem key={f} value={f}>{FORMULA_NAMES[f]}</MenuItem>)}
              </TextField>
              {FIELDS.filter((f) => ADVANCED.has(f.key) || f.key === (phase === 'surplus' ? 'deficit' : 'surplus')).map(renderField)}
              {!goalsOk && <Alert severity="error" sx={{ gridColumn: '1 / -1' }}>El objetivo mínimo no puede superar al máximo.</Alert>}
            </AccordionDetails>
          </Accordion>
        </Card>
        {result && more && <ActivityCard bmr={result.bmr} weight={weight} days={draft.trainingDays} onApply={setActivity} />}
        </Stack>

        {result ? (
          <Stack spacing={3}>
            {Math.abs(result.average - saved.average) >= 25 && (
              <Alert severity="info">
                El plan guardado sigue en {num(saved.average)} kcal de media. Con estos datos serían {num(result.average)}: solo cambia si guardas el perfil.
              </Alert>
            )}
            <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              <KpiCard icon="fat" color="warning" title="Grasa estimada" value={fat === null ? '—' : `${num(fat, 1)} %`} detail={fat === null ? 'Revisa cintura y cuello' : 'Margen de 3–4 puntos'} />
              <KpiCard icon="muscle" color="secondary" title="Masa magra" value={lean === null ? '—' : `${num(lean, 1)} kg`} detail={lean === null ? 'Revisa cintura y cuello' : `FFMI ${num(ffmi(lean, draft.height), 1)} · faltan ${num(Math.max(0, draft.goalLeanMin - lean), 1)} kg`} />
              <KpiCard icon="energy" color="info" title={draft.measured ? 'Gasto diario medido' : 'Gasto diario estimado'} value={`${num(result.tdee)} kcal`} detail={`Metabolismo basal: ${num(result.bmr)} kcal`} />
              <KpiCard icon="food" color="primary" title="Media que debe comer" value={`${num(result.average)} kcal`} detail={`${signed(result.weeklyChange, 2)} kg por semana previstos`} />
            </Box>
            {lean !== null && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Al {num(draft.targetBodyFat)} % de grasa, conservando todo el músculo, pesaría {num(lean / (1 - draft.targetBodyFat / 100), 1)} kg.
                {state.adjustment !== 0 && ` Incluye el ajuste de ${signed(state.adjustment, 0)} kcal.`}
              </Typography>
            )}
            <ChecksTable profile={draft} weight={weight} lean={lean} phase={phase} result={result} />
            <TargetTable title="Día de entrenamiento" type="training" target={result.training} training={result.training} />
            {draft.trainingDays < 7 && <TargetTable title="Día de descanso" type="rest" target={result.rest} training={result.training} />}
          </Stack>
        ) : (
          <Alert severity="warning">Corrige los campos marcados para ver el resultado.</Alert>
        )}
      </Box>
    </Page>
  );
}
