import type { Metadata } from 'next';

import { ProgressView } from 'src/sections/progress/view';

export const metadata: Metadata = { title: 'Progreso | FitMeasures' };

export default function Page() {
  return <ProgressView />;
}
