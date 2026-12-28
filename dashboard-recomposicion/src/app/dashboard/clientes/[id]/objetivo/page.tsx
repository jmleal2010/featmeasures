import type { Metadata } from 'next';

import { GoalView } from 'src/sections/goal/view';

export const metadata: Metadata = { title: 'Objetivo y fases | FitMeasures' };

export default function Page() {
  return <GoalView />;
}
