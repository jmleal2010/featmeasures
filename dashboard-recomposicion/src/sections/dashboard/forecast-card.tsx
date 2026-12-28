'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { fCurrency } from 'src/utils/format-number';

import { useCoach } from 'src/store/coach-context';
import { forecast, fullMonth } from 'src/lib/coach';

/** Previsión del panel, aparte de las cuentas: siempre dice de qué mes es cada importe */
export function ForecastCard() {
  const { state } = useCoach();
  const months = forecast(state);
  return (
    <Card>
      <CardHeader
        title="Ingresos previstos"
        subheader="Si contratan tus clientes pendientes"
        action={<Button component={RouterLink} href={`${paths.dashboard.clients}?estado=pendientes`} size="small">Ver todos</Button>}
      />
      <Box component="ul" sx={{ m: 0, p: 3, gap: 2, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
        {months.slice(0, 4).map((m) => (
          <Box component="li" key={m.month} sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="subtitle2" sx={{ '&::first-letter': { textTransform: 'uppercase' } }}>{fullMonth(m.month)}</Typography>
              <Typography variant="caption" noWrap component="p" sx={{ color: 'text.secondary' }}>{m.clients.map((c) => c.name).join(', ')}</Typography>
            </Box>
            <Typography variant="subtitle1">{fCurrency(m.amount)}</Typography>
          </Box>
        ))}
        {!months.length && <Typography component="li" variant="body2" sx={{ color: 'text.secondary' }}>Añade a quien esté interesado como cliente pendiente, con el mes en que empezaría.</Typography>}
      </Box>
    </Card>
  );
}
