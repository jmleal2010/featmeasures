import type { Metadata } from 'next';

import { CalculatorView } from 'src/sections/calculator/view';

export const metadata: Metadata = { title: 'Calculadora | FitMeasures' };

export default function Page() {
  return <CalculatorView />;
}
