'use client';

import { useMemo } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';

import { isActive } from 'src/lib/coach';
import { num, fDate } from 'src/lib/format';
import { noticesFor } from 'src/lib/notices';
import { useCoach } from 'src/store/coach-context';
import { reviewOf, reviewTitle } from 'src/lib/review';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';

import { useAccess } from 'src/auth/session';

import { Page } from '../common/ui';
import { useOpenReview } from './review-dialog';
import { ClientAvatar } from '../clients/parts';
import { DataTable } from '../common/data-table';
import { KindLabel, NoticeStatus, useOpenNotice } from './review-item';

/** Estado de cada cliente activo según su última medición */
export function ReviewsView() {
  const { state, update } = useCoach();
  const { food } = useAccess();
  const openReview = useOpenReview();
  const openNotice = useOpenNotice();
  const reviews = useMemo(
    () =>
      state.clients
        .filter(isActive)
        .map((c) => reviewOf(c, state, food))
        .sort((a, b) => Number(b.pending) - Number(a.pending) || b.measurement.date.localeCompare(a.measurement.date)),
    [state, food]
  );
  const waiting = reviews.filter((r) => r.pending).length;

  return (
    <Page title="Avisos" description={`Cada medición se compara con lo que debería pasar en su fase. Si un cliente se aleja, llega a su objetivo o lo supera, aparece aquí para que ${food ? 'revises sus macros' : 'lo revises'}.`}>
      {food && (
        <Card sx={{ p: 3, mb: 3 }}>
          <FormControlLabel
            label="Preparar los cambios automáticamente"
            slotProps={{ typography: { variant: 'subtitle1' } }}
            control={
              <Switch
                checked={state.autoMenu}
                onChange={(e) => {
                  const autoMenu = e.target.checked;
                  update((prev) => ({ ...prev, autoMenu }));
                  toast.success(autoMenu ? 'Modo automático' : 'Modo manual');
                }}
              />
            }
          />
          <Typography variant="body2" sx={{ mt: 1, maxWidth: 720, color: 'text.secondary' }}>
            {state.autoMenu
              ? 'Tras cada medición te propongo las cantidades nuevas, con una vista previa. No cambia nada hasta que lo apruebes.'
              : 'Solo te aviso de los desvíos y tú cambias los valores a mano.'}{' '}
            Cada cliente puede tener su propio modo en su Ficha, en Datos personales.
          </Typography>
        </Card>
      )}

      <DataTable
        paginate
        rowsPerPage={10}
        minWidth={860}
        title="Clientes activos"
        subheader={waiting ? `${waiting} por revisar` : 'Todo revisado'}
        emptyText="No hay clientes activos"
        headCells={[
          { id: 'client', label: 'Cliente' },
          { id: 'measurement', label: 'Última medición' },
          { id: 'status', label: 'Estado' },
          ...(food ? [{ id: 'mode', label: 'Modo' }] : []),
          { id: 'actions' },
        ]}
        rows={reviews.map((r) => (
          <TableRow hover key={r.client.id}>
            <TableCell>
              <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                <ClientAvatar client={r.client} />
                <Box sx={{ typography: 'subtitle2' }}>{r.client.name}</Box>
              </Box>
            </TableCell>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>
              {num(r.measurement.weight, 1)} kg
              <Box sx={{ typography: 'caption', color: 'text.secondary' }}>{fDate(r.measurement.date)}</Box>
            </TableCell>
            <TableCell>
              {r.pending ? (
                <KindLabel kind={r.findings[0]?.kind ?? 'approve'} />
              ) : r.client.state.reviewed === r.key ? (
                <Label color="success">Revisado</Label>
              ) : r.decision && r.decision.days >= 10 ? (
                <Label color="success">Según lo previsto</Label>
              ) : (
                <Label>Falta otra medición</Label>
              )}
              {r.pending && <Box sx={{ mt: 0.5, typography: 'caption', color: 'text.secondary' }}>{reviewTitle(r)}</Box>}
            </TableCell>
            {food && <TableCell>{r.auto ? 'Automático' : 'Manual'}</TableCell>}
            <TableCell align="right">
              <Button size="small" variant={r.pending ? 'contained' : 'outlined'} color="inherit" onClick={() => openReview(r.client.id, r.pending)}>{r.pending ? 'Revisar' : 'Ver'}</Button>
            </TableCell>
          </TableRow>
        ))}
      />

      <Box sx={{ mt: 3 }}>
        <DataTable
          paginate
          rowsPerPage={10}
          minWidth={860}
          title="Historial de avisos"
          subheader="Uno por medición"
          emptyText="Aún no hay avisos"
          headCells={[
            { id: 'client', label: 'Cliente' },
            { id: 'measurement', label: 'Medición' },
            { id: 'notice', label: 'Aviso' },
            { id: 'status', label: 'Estado' },
            { id: 'actions' },
          ]}
          rows={noticesFor(state, food).map((n) => (
            <TableRow hover key={n.id}>
              <TableCell sx={{ typography: 'subtitle2' }}>{state.clients.find((c) => c.id === n.clientId)?.name}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{fDate(n.date)}</TableCell>
              <TableCell>
                {n.title}
                <Box sx={{ mt: 0.5, typography: 'caption', color: 'text.secondary' }}>{n.text}</Box>
              </TableCell>
              <TableCell><NoticeStatus notice={n} /></TableCell>
              <TableCell align="right">
                <Button size="small" variant="outlined" color="inherit" onClick={() => openNotice(n)}>Ver</Button>
              </TableCell>
            </TableRow>
          ))}
        />
      </Box>
    </Page>
  );
}
