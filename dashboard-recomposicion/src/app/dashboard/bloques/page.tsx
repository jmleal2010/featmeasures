import type { Metadata } from 'next';

import { BlockTemplatesView } from 'src/sections/block-templates/view';

export const metadata: Metadata = { title: 'Bloques | FitMeasures' };

export default function Page() {
  return <BlockTemplatesView />;
}
