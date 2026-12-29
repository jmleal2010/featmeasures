import type { Metadata } from 'next';

import { FoodTemplatesView } from 'src/sections/food-templates/view';

export const metadata: Metadata = { title: 'Alimentos | FitMeasures' };

export default function Page() {
  return <FoodTemplatesView />;
}
