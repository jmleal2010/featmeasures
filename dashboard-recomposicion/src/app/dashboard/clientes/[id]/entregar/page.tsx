import type { Metadata } from 'next';

import { PrintView } from 'src/sections/print/view';

export const metadata: Metadata = { title: 'Plan en PDF | FitMeasures' };

type Props = { searchParams: Promise<{ semana?: string; rutina?: string }> };

export default async function Page({ searchParams }: Props) {
  const { semana, rutina } = await searchParams;
  return <PrintView week={Number(semana) || 1} fromRoutine={rutina !== undefined} />;
}
