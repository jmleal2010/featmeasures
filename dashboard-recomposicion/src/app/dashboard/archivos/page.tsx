import type { Metadata } from 'next';

import { FilesView } from 'src/sections/files/view';

export const metadata: Metadata = { title: 'Archivos y copia | Recomposición' };

export default function Page() {
  return <FilesView />;
}
