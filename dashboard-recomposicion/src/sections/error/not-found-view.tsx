'use client';

import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { RouterLink } from 'src/routes/components';

export function NotFoundView() {
  return (
    <Container sx={{ py: 15, textAlign: 'center' }}>
      <Typography variant="h3" component="h1">Página no encontrada</Typography>
      <Typography sx={{ my: 2, color: 'text.secondary' }}>Esa dirección no existe en tu panel.</Typography>
      <Button component={RouterLink} href="/" variant="contained">Ir al resumen</Button>
    </Container>
  );
}
