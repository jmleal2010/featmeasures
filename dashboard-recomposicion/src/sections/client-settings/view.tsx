'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';

import { useCoach } from 'src/store/coach-context';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { useAccess } from 'src/auth/session';

import { Page } from '../common/ui';
import { AvatarCard } from './avatar-card';
import { MenuModeCard } from './menu-mode-card';
import { personal, PersonalFields } from '../clients/client-form';

// ----------------------------------------------------------------------

const schema = z.object(personal);

/** Configuración de un usuario: su foto y sus datos personales */
export function ClientSettingsView() {
  const { client } = useProgress();
  const { updateClient } = useCoach();
  const { food } = useAccess();
  const { name, email, phone, goal, notes } = client;
  // Con `values`, lo que se cambie desde la ficha rápida también llega aquí
  const methods = useForm({ resolver: zodResolver(schema), values: { name, email, phone, goal, notes } });

  const onSubmit = methods.handleSubmit((data) => {
    updateClient(client.id, (c) => ({ ...c, ...data }));
    toast.success('Datos guardados');
  });

  return (
    <Page title="Datos personales" description={`La foto de perfil y los datos personales de ${name}.`}>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={3}>
            <AvatarCard client={client} />
            {food && <MenuModeCard />}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Form methods={methods} onSubmit={onSubmit}>
            <Card sx={{ p: 3 }}>
              <Stack spacing={3}>
                <PersonalFields />
                <Field.Text name="goal" label="Objetivo" multiline minRows={2} />
                <Field.Text name="notes" label="Notas privadas" multiline minRows={3} />
                <Button type="submit" variant="contained" disabled={!methods.formState.isDirty} sx={{ alignSelf: 'flex-end' }}>Guardar cambios</Button>
              </Stack>
            </Card>
          </Form>
        </Grid>
      </Grid>
    </Page>
  );
}
