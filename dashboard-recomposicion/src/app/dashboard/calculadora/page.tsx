import type { Metadata } from 'next';

import { CalculatorView } from 'src/sections/calculator/view';

export const metadata: Metadata = { title: 'Calculadora | Recomposición' };

export default function Page() {
  return <CalculatorView />;
}
