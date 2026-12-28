import type { Metadata } from 'next';

import { FoodsView } from 'src/sections/foods/view';

export const metadata: Metadata = { title: 'Alimentos | FitMeasures' };

export default function Page() {
  return <FoodsView />;
}
