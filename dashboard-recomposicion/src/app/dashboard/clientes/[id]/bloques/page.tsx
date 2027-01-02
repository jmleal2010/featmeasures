import type { Metadata } from 'next';

import { BlocksView } from 'src/sections/blocks/view';

export const metadata: Metadata = { title: 'Comidas y platos | FitMeasures' };

export default function Page() {
  return <BlocksView />;
}
