import type { Metadata } from 'next';

import { ClientsView } from 'src/sections/clients/view';

export const metadata: Metadata = { title: 'Clientes | FitMeasures' };

export default function Page() {
  return <ClientsView />;
}
