import type { Metadata } from 'next';

import { GoalView } from 'src/sections/goal/view';

export const metadata: Metadata = { title: 'Objetivo y fases | Recomposición' };

export default function Page() {
  return <GoalView />;
}
