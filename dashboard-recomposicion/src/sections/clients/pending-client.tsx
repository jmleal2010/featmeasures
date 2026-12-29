'use client';

import type { Client } from 'src/types/coach';

import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';

import { fCurrency } from 'src/utils/format-number';

import { fDate } from 'src/lib/format';
import { missingData } from 'src/lib/intake';
import { useCoach } from 'src/store/coach-context';
import { fullMonth, interestPlan } from 'src/lib/coach';

import { Fact } from './parts';
import { useChangeStatus } from './status-context';
import { DeleteClientButton } from './delete-client';
import { IntakeCard } from '../client-files/intake-card';
import { AvatarCard } from '../client-settings/avatar-card';
import { ClientFilesTable } from '../client-files/files-table';
import { AppointmentsCard } from '../dashboard/appointments-card';

/** Ficha de quien todavía no tiene medidas: contacto, qué le interesa y cuándo empezaría */
export function PendingClient({ client, onDeleted }: { client: Client; onDeleted?: () => void }) {
  const { state } = useCoach();
  const changeStatus = useChangeStatus();
  const plan = interestPlan(state, client);
  const missing = client.intake ? missingData(client.intake) : [];
  return (
    <Stack spacing={3}>
      <Alert severity="info" action={<Button color="inherit" size="small" onClick={() => changeStatus(client, 'active')}>Activar</Button>}>
        {client.intake
          ? `Al activarlo, sus datos saldrán rellenos con el cuestionario.${missing.length ? ` Falta: ${missing.join(', ')}.` : ''}`
          : 'Al activarlo te pediré sus medidas para preparar su comida, su rutina y su progreso.'}{' '}
        Hasta entonces no cuenta en tus cuentas.
      </Alert>
      <Card>
        <CardHeader title="Ficha" />
        <Stack spacing={1.5} sx={{ p: 3 }}>
          <Fact label="Plan que le interesa">{plan ? `${plan.name} · ${fCurrency(plan.price)}` : 'Sin decidir'}</Fact>
          <Fact label="Empezaría en">{client.interest ? fullMonth(client.interest.month) : 'Sin mes'}</Fact>
          <Fact label="Apuntado el">{fDate(client.createdAt)}</Fact>
          <Fact label="Correo">{client.email || '—'}</Fact>
          <Fact label="Teléfono">{client.phone || '—'}</Fact>
          <Fact label="Objetivo">{client.goal || '—'}</Fact>
          <Fact label="Notas">{client.notes || '—'}</Fact>
        </Stack>
      </Card>
      <AvatarCard client={client} />
      <IntakeCard client={client} />
      <ClientFilesTable client={client} />
      <AppointmentsCard clientId={client.id} />
      <DeleteClientButton client={client} onDeleted={onDeleted} />
    </Stack>
  );
}
