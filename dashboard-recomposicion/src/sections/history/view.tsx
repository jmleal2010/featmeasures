'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';

import { Page } from '../common/ui';
import { PhotosCard } from './photos';
import { ClientTimeline } from './timeline';

export function HistoryView() {
  return (
    <Page title="Historial y fotos">
      <Box sx={{ gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, '& > *': { minWidth: 0 } }}>
        <Card>
          <CardHeader title="Línea de tiempo" />
          <Box sx={{ p: 3 }}><ClientTimeline /></Box>
        </Card>
        <PhotosCard />
      </Box>
    </Page>
  );
}
