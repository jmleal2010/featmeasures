'use client';

import { useProgress } from 'src/store/progress-context';
import { point, expectedWeights } from 'src/lib/projection';

import { LineChart } from '../common/line-chart';

export function WeightChart() {
  const { state, history } = useProgress();
  const start = history.find((m) => m.date >= state.phaseStart) ?? history[history.length - 1];
  const checks = Math.max(4, history.filter((m) => m.date >= start.date).length + 2);
  const expected = expectedWeights(state.profile, state.phase, start.date, start.weight, checks);
  return (
    <LineChart
      title="Peso real y previsto"
      subheader="Previsión de la fase actual. Los primeros días puede variar 1–2 kg por agua."
      unit="kg"
      series={[
        { name: 'Real', data: history.map((m) => point(m.date, m.weight)) },
        { name: 'Previsto', data: expected.map((m) => point(m.date, m.weight)) },
      ]}
      dashed={[false, true]}
      markers={[true, false]}
    />
  );
}
