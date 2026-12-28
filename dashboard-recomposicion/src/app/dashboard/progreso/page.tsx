import type { Metadata } from 'next';

import { ProgressView } from 'src/sections/progress/view';

export const metadata: Metadata = { title: 'Progreso | Recomposición' };

export default function Page() {
  return <ProgressView />;
}
