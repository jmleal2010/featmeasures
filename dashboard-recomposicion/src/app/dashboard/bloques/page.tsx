import type { Metadata } from 'next';

import { BlockTemplatesView } from 'src/sections/block-templates/view';

export const metadata: Metadata = { title: 'Comidas | FitMeasures' };

export default function Page() {
  return <BlockTemplatesView />;
}
