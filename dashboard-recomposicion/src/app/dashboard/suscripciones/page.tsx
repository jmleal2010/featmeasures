import type { Metadata } from 'next';

import { SubscriptionsView } from 'src/sections/subscriptions/view';

export const metadata: Metadata = { title: 'Suscripciones | FitMeasures' };

export default function Page() {
  return <SubscriptionsView />;
}
