'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';

import { num, signed } from 'src/lib/format';
import { useCoach } from 'src/store/coach-context';
import { LOW_KCAL, reviewOf } from 'src/lib/review';
import { useProgress } from 'src/store/progress-context';

import { useAccess } from 'src/auth/session';

import { useOpenReview } from '../reviews/review-dialog';

/** Lectura de la última medición. Los cambios se deciden siempre en la ventana de revisión. */
export function DecisionCard() {
  const { client, state } = useProgress();
  const { state: coach } = useCoach();
  const { food } = useAccess();
  const openReview = useOpenReview();
  const review = reviewOf(client, coach, food);
  const { decision, findings, pending, changes, current } = review;
  const inPhase = state.measurements.filter((m) => m.date >= state.phaseStart);
  const [a, b] = inPhase.slice(-2);
  const applied = !!review.decisionKey && state.appliedDecisions.includes(review.decisionKey);
  const [finding] = findings;
  const showFinding = finding && (finding.kind === 'fix' || !decision?.adjustment);

  const low = findings.find((f) => f.title === LOW_KCAL);

  const action = (pending || changes) && (
    <Button color="inherit" size="small" variant="outlined" onClick={() => openReview(client.id)}>Revisar</Button>
  );

  if (!decision && !finding) {
    return (
      <Alert severity="info" action={action}>
        <AlertTitle>Sin cambios por ahora</AlertTitle>
        Con la próxima medición, a los 15 días, verás {food ? 'si conviene mantener, subir o bajar calorías' : 'si va al ritmo de su fase'}.
      </Alert>
    );
  }
  return (
    <Alert severity={finding ? (finding.kind === 'goal' ? 'success' : 'warning') : decision!.severity} action={action}>
      <AlertTitle>{showFinding ? finding.title : decision!.title}</AlertTitle>
      {showFinding ? finding.text : decision!.message}
      <Typography variant="body2" sx={{ mt: 0.5 }}>
        {decision && `En ${num(decision.days)} días: ${signed(b.weight - a.weight)} kg y ${signed(decision.waistChange)} cm de cintura (${signed(decision.weeklyRate, 2)} kg por semana).`}
        {applied && ' Ya revisado y aplicado.'}
        {food && state.adjustment !== 0 && ` Ajuste total: ${signed(state.adjustment, 0)} kcal al día.`}
        {changes && ` Las cantidades del menú siguen siendo para ${num(current.weight, 1)} kg.`}
      </Typography>
      {low && !(showFinding && finding === low) && <Typography variant="body2" sx={{ mt: 0.5 }}><strong>{low.title}.</strong> {low.text}</Typography>}
    </Alert>
  );
}
