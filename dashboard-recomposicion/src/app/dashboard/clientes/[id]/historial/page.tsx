import type { Metadata } from 'next';

import { HistoryView } from 'src/sections/history/view';

export const metadata: Metadata = { title: 'Historial | FitMeasures' };

export default function Page() {
  return <HistoryView />;
}
