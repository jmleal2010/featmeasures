import type { Metadata } from 'next';

import { BadgesView } from 'src/sections/badges/view';

export const metadata: Metadata = { title: 'Insignias | FitMeasures' };

export default function Page() {
  return <BadgesView />;
}
