import type { Metadata } from 'next';

import { BlocksView } from 'src/sections/blocks/view';

export const metadata: Metadata = { title: 'Bloques y platos | Recomposición' };

export default function Page() {
  return <BlocksView />;
}
