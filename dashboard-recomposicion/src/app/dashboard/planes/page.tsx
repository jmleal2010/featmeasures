import type { Metadata } from 'next';

import { PlansView } from 'src/sections/plans/view';

export const metadata: Metadata = { title: 'Tarifas | FitMeasures' };

export default function Page() {
  return <PlansView />;
}
