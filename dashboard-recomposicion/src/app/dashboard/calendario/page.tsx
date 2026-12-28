import type { Metadata } from 'next';

import { CalendarView } from 'src/sections/calendar/view';

export const metadata: Metadata = { title: 'Calendario | FitMeasures' };

export default function Page() {
  return <CalendarView />;
}
