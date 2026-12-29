'use client';

import type { ClientBackup } from 'src/store/backup';

import { useState } from 'react';

import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';

import { fDate } from 'src/lib/format';
import { useCoach } from 'src/store/coach-context';
import { useProgress } from 'src/store/progress-context';
import { readBackup, cleanMedia, applyClient, restoreMedia, clientFromFull, downloadClient } from 'src/store/backup';

import { toast } from 'src/components/snackbar';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { useAccess } from 'src/auth/session';

import { Page } from '../common/ui';
import { BackupCard, BaseDocuments } from './parts';
import { IntakeCard } from '../client-files/intake-card';
import { ClientFilesTable } from '../client-files/files-table';

/** Archivos y copia de un solo cliente */
export function ClientFilesView() {
  const { food } = useAccess();
  const { state, update } = useCoach();
  const { client } = useProgress();
  const [incoming, setIncoming] = useState<ClientBackup | null>(null);

  const handleFile = async (file: File) => {
    const backup = await readBackup(file);
    if (!backup) {
      toast.error('Ese archivo no es una copia válida');
      return;
    }
    const own = 'full' in backup ? clientFromFull(backup.full, client.id) : backup.single;
    if (own?.client.id === client.id) setIncoming(own);
    else toast.error(own ? `Esa copia es de ${own.client.name}, no de ${client.name}` : `${client.name} no está en esa copia`);
  };

  const handleRestore = async () => {
    if (!incoming) return;
    try {
      await restoreMedia([incoming.client], incoming);
    } catch {
      toast.error('No caben las fotos o los archivos en este navegador. No he cambiado nada.');
      return;
    }
    cleanMedia([client], [incoming.client]);
    update((prev) => applyClient(prev, incoming));
    setIncoming(null);
    toast.success(`Copia de ${incoming.client.name} restaurada`);
  };

  const last = incoming?.client.state?.measurements.at(-1);

  return (
    <Page title="Archivos y copia" description={`Su ficha y sus archivos, los documentos del plan base y la copia de seguridad solo de ${client.name}.${food ? ' Sus cantidades exactas están en su menú semanal.' : ''}`}>
      <Stack spacing={3}>
        <ClientFilesTable client={client} />
        <IntakeCard client={client} />
        <BaseDocuments />
        <BackupCard
          subheader="Su ficha y su cuestionario, mediciones, hábitos, comidas, rutinas, fotos, archivos, citas y cobros. Lleva también tus notas privadas: tenlo en cuenta si la compartes."
          onDownload={() => downloadClient(state, client)}
          onFile={handleFile}
        />
      </Stack>
      <ConfirmDialog
        open={!!incoming}
        onClose={() => setIncoming(null)}
        title={`Restaurar a ${client.name}`}
        content={`${last ? `Su última medición en la copia es del ${fDate(last.date)}.` : 'En la copia todavía no tenía mediciones.'} Sustituirá todos sus datos, archivos, cobros y citas de ahora. Los demás clientes no cambian.`}
        action={<Button variant="contained" onClick={handleRestore}>Restaurar</Button>}
      />
    </Page>
  );
}
