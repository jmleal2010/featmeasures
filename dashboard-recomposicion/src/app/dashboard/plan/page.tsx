import type { Metadata } from 'next';

import { PlanView } from 'src/sections/plan/view';

export const metadata: Metadata = { title: 'Menú semanal | Recomposición' };

export default function Page() {
  return <PlanView />;
}
