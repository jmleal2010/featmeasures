import type { Metadata } from 'next';

import { OverviewView } from 'src/sections/overview/view';

export const metadata: Metadata = { title: 'Resumen | Recomposición' };

export default function Page() {
  return <OverviewView />;
}
