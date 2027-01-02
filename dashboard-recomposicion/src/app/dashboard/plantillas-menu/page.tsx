import type { Metadata } from 'next';

import { MenuTemplatesView } from 'src/sections/menu-templates/view';

export const metadata: Metadata = { title: 'Plantillas de menú | FitMeasures' };

export default function Page() {
  return <MenuTemplatesView />;
}
