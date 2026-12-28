'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import AlertTitle from '@mui/material/AlertTitle';

import { num, signed } from 'src/lib/format';
import { decide, decisionId } from 'src/lib/nutrition';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';

export function DecisionCard() {
  const { state, update } = useProgress();
  const { measurements, phase, phaseStart, adjustment } = state;
  // Solo se comparan mediciones de la fase actual
  const inPhase = measurements.filter((m) => m.date >= phaseStart);

  if (inPhase.length < 2) {
    return (
      <Alert severity="info">
        <AlertTitle>Sin cambios por ahora</AlertTitle>
        Con la próxima medición, a los 15 días, verás si conviene mantener, subir o bajar calorías.
      </Alert>
    );
  }
  const [a, b] = inPhase.slice(-2);
  const decision = decide(a, b, phase, inPhase.length === 2);
  const id = decisionId(phase, a, b);
  const applied = state.appliedDecisions.includes(id);

  const handleApply = () => {
    update((prev) => ({
      ...prev,
      adjustment: prev.adjustment + decision.adjustment,
      appliedDecisions: [...prev.appliedDecisions, id],
    }));
    toast.success('Ajuste aplicado: menú y macros actualizados');
  };

  return (
    <Alert
      severity={decision.severity}
      action={
        decision.adjustment !== 0 && !applied ? (
          <Button color="inherit" size="small" variant="outlined" onClick={handleApply}>
            Aplicar {signed(decision.adjustment, 0)} kcal
          </Button>
        ) : undefined
      }
    >
      <AlertTitle>{decision.title}</AlertTitle>
      {decision.message}
      <Typography variant="body2" sx={{ mt: 0.5 }}>
        En {num(decision.days)} días: {signed(b.weight - a.weight)} kg y {signed(decision.waistChange)} cm de
        cintura ({signed(decision.weeklyRate, 2)} kg por semana).
        {applied && ' Ajuste ya aplicado.'}
        {adjustment !== 0 && ` Ajuste total: ${signed(adjustment, 0)} kcal al día.`}
      </Typography>
    </Alert>
  );
}
