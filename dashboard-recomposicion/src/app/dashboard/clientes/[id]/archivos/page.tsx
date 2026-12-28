import type { Metadata } from 'next';

import { ClientFilesView } from 'src/sections/files/client-files-view';

export const metadata: Metadata = { title: 'Archivos y copia | FitMeasures' };

export default function Page() {
  return <ClientFilesView />;
}
