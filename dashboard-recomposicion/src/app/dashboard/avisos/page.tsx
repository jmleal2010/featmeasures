import type { Metadata } from 'next';

import { ReviewsView } from 'src/sections/reviews/view';

export const metadata: Metadata = { title: 'Avisos | FitMeasures' };

export default function Page() {
  return <ReviewsView />;
}
