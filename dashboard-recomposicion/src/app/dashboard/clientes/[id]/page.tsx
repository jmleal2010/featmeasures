import type { Metadata } from 'next';

import { OverviewView } from 'src/sections/overview/view';

export const metadata: Metadata = { title: 'Ficha de cliente | FitMeasures' };

export default function Page() {
  return <OverviewView />;
}
