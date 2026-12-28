import type { Metadata } from 'next';

import { BillingView } from 'src/sections/billing/view';

export const metadata: Metadata = { title: 'Facturación | FitMeasures' };

export default function Page() {
  return <BillingView />;
}
