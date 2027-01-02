'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { useProgress } from 'src/store/progress-context';
import { num, fDate, signed, daysBetween } from 'src/lib/format';
import { reviewKey, menuWeight, approveLatest } from 'src/lib/review';
import { BMR, targets, decisionId, realExpenditure, MIN_DAYS_TO_MEASURE } from 'src/lib/nutrition';

import { toast } from 'src/components/snackbar';
import { NumberInput } from 'src/components/number-input';

import { KpiCard } from '../common/widgets';
import { useKcalNotice } from '../common/kcal-notice';

// ----------------------------------------------------------------------

export function RealExpenditure() {
  const { state, update, target, latest } = useProgress();
  const { profile, measurements, phase, phaseStart } = state;
  const earlier = measurements.slice(0, -1);
  // La más reciente que ya cubre 28 días o, si no hay, la más antigua
  const best = earlier.filter((m) => daysBetween(m.date, latest.date) >= MIN_DAYS_TO_MEASURE).at(-1) ?? earlier[0];
  const [from, setFrom] = useState(best?.date ?? '');
  const [intake, setIntake] = useState<number | null>(Math.round(target.average));

  const start = earlier.find((m) => m.date === from) ?? best;
  const intakeOk = intake !== null && intake >= 1000 && intake <= 7000;
  const real = start && intakeOk ? realExpenditure(start, latest, intake) : null;
  const measuredProfile = real && { ...profile, measured: { date: latest.date, kcal: Math.round(real.kcal), weight: (start.weight + latest.weight) / 2 } };
  const applying = useKcalNotice(profile, measuredProfile && targets(measuredProfile, latest.weight, phase, 0), { verb: 'Con su gasto real quedaría en' });
  const reverting = useKcalNotice(profile, profile.measured ? targets({ ...profile, measured: undefined }, menuWeight(state), phase, state.adjustment) : null, { verb: 'Con la fórmula quedaría en' });

  const measuredCard = profile.measured && (
    <>
    {reverting.severity !== 'info' && reverting.notice}
    <Alert
      severity="success"
      action={
        <Button
          color="inherit"
          size="small"
          variant="outlined"
          disabled={!reverting.ok}
          onClick={() => {
            update((p) => ({ ...p, profile: { ...p.profile, measured: undefined } }));
            toast.success('El plan vuelve a usar la fórmula');
          }}
        >
          Volver a la fórmula
        </Button>
      }
    >
      El plan usa un gasto medido de {num(profile.measured.kcal)} kcal, del {fDate(profile.measured.date)}.
    </Alert>
    </>
  );

  if (!start) {
    return (
      <Stack spacing={3}>
        {measuredCard}
        <Alert severity="info">
          Aquí verás cuánto gasta de verdad, a partir de lo que come y de cómo cambia su peso. Hacen falta al menos dos mediciones separadas {MIN_DAYS_TO_MEASURE} días. Mientras, sigue el menú y apunta lo que comas fuera de él.
        </Alert>
      </Stack>
    );
  }

  const bmr = BMR.tenHaaf(profile, latest.weight);
  const plausible = real !== null && real.kcal >= bmr * 1.1 && real.kcal <= bmr * 2.4;
  const alreadyUsed = profile.measured?.date === latest.date;
  const enoughDays = real !== null && real.days >= MIN_DAYS_TO_MEASURE;

  const handleApply = () => {
    if (!measuredProfile) return;
    update((prev) => {
      const inPhase = prev.measurements.filter((m) => m.date >= phaseStart);
      const [a, b] = inPhase.slice(-2);
      // El gasto medido ya incluye lo que corregían los ajustes: no se suman dos veces
      const done = a && b ? [decisionId(phase, a, b)] : [];
      return {
        ...approveLatest(prev),
        reviewed: reviewKey(prev, latest),
        adjustment: 0,
        appliedDecisions: [...new Set([...prev.appliedDecisions, ...done])],
        profile: { ...prev.profile, measured: measuredProfile.measured },
      };
    });
    toast.success('El plan usa ya su gasto real');
  };

  return (
    <Stack spacing={3}>
      {measuredCard}
      <Box sx={{ gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', lg: '360px 1fr' }, '& > *': { minWidth: 0 } }}>
        <Card>
          <CardHeader title="Lo que ha comido" subheader={`Hasta la medición del ${fDate(latest.date)}`} />
          <Stack spacing={2} sx={{ p: 3 }}>
            <TextField select label="Desde la medición" value={start.date} onChange={(e) => setFrom(e.target.value)}>
              {earlier.map((m) => <MenuItem key={m.date} value={m.date}>{fDate(m.date)} · {num(m.weight, 1)} kg</MenuItem>)}
            </TextField>
            <div>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Calorías medias al día</Typography>
              <NumberInput
                label="Calorías medias al día"
                min={1000}
                max={7000}
                step={50}
                captionText="kcal"
                value={intake}
                error={!intakeOk}
                helperText={intakeOk ? undefined : 'Entre 1.000 y 7.000'}
                onChange={(_, value) => setIntake(value)}
              />
            </div>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Son las de su plan actual. Cámbialas si comió más o menos, contando los días libres.
            </Typography>
          </Stack>
        </Card>

        {real && (
          <Stack spacing={3}>
            <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              <KpiCard icon="energy" color="info" title="Gasto real" value={`${num(real.kcal)} kcal`} detail={`Margen de ±${num(real.margin)} kcal por cambios de agua`} />
              <KpiCard icon="weight" color="primary" title="Cambio de peso" value={`${signed(real.change)} kg`} detail={`En ${num(real.days)} días`} />
            </Box>
            {alreadyUsed ? (
              <Alert severity="info">Ya está aplicado con esta medición. Podrás actualizarlo con la próxima.</Alert>
            ) : !enoughDays ? (
              <Alert severity="warning">Con menos de {MIN_DAYS_TO_MEASURE} días, el agua pesa demasiado en el resultado. Míralo como orientación: podrás aplicarlo más adelante.</Alert>
            ) : !plausible ? (
              <Alert severity="warning">El resultado no es creíble para su cuerpo. Revisa las calorías que has puesto.</Alert>
            ) : (
              <>
                {applying.notice}
                <Alert severity="info" action={<Button color="inherit" size="small" variant="outlined" disabled={!applying.ok} onClick={handleApply}>Usar en mi plan</Button>}>
                  Sustituye a la fórmula y pone a cero los ajustes quincenales, porque ya los incluye.
                </Alert>
              </>
            )}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
