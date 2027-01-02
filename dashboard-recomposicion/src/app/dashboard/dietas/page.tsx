import type { Metadata } from 'next';

import { DietsView } from 'src/sections/diets/view';

export const metadata: Metadata = { title: 'Dietas | FitMeasures' };

export default function Page() {
  return <DietsView />;
}
