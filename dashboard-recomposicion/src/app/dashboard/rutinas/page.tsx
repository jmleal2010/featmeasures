import type { Metadata } from 'next';

import { RoutineTemplatesView } from 'src/sections/routine-templates/view';

export const metadata: Metadata = { title: 'Rutinas | FitMeasures' };

export default function Page() {
  return <RoutineTemplatesView />;
}
