import type { Metadata } from 'next';

import { PlansView } from 'src/sections/plans/view';

export const metadata: Metadata = { title: 'Planes | FitMeasures' };

export default function Page() {
  return <PlansView />;
}
