'use client';

import dynamic from 'next/dynamic';

import Skeleton from '@mui/material/Skeleton';

/** El cuadro de subir archivos se descarga solo cuando aparece, con su mismo hueco reservado */
export const Upload = dynamic(() => import('./upload').then((m) => m.Upload), {
  loading: () => <Skeleton variant="rounded" height={310} />,
});
