import type { Metadata } from 'next';

import { MicrosView } from 'src/sections/micros/view';

export const metadata: Metadata = { title: 'Micronutrientes | FitMeasures' };

export default function Page() {
  return <MicrosView />;
}
