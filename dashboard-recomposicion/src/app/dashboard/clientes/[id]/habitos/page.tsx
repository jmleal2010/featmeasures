import type { Metadata } from 'next';

import { HabitsView } from 'src/sections/habits/view';

export const metadata: Metadata = { title: 'Hábitos | FitMeasures' };

export default function Page() {
  return <HabitsView />;
}
