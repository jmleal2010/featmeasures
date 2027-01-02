import type { Metadata } from 'next';

import { ClientSettingsView } from 'src/sections/client-settings/view';

export const metadata: Metadata = { title: 'Datos personales | FitMeasures' };

export default function Page() {
  return <ClientSettingsView />;
}
