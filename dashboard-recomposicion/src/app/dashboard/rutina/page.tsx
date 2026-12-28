import type { Metadata } from 'next';

import { RoutineView } from 'src/sections/routine/view';

export const metadata: Metadata = { title: 'Rutina | Recomposición' };

export default function Page() {
  return <RoutineView />;
}
