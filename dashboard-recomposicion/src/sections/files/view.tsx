'use client';

import type { FullBackup, ClientBackup } from 'src/store/backup';

import { useState } from 'react';

import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';

import { useBackup } from 'src/store/use-backup';
import { useCoach } from 'src/store/coach-context';
import { readBackup, cleanMedia, applyClient, restoreMedia } from 'src/store/backup';

import { toast } from 'src/components/snackbar';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page } from '../common/ui';
import { BackupCard, BackupStatus } from './parts';

/** Archivos y copia de todo el panel */
export function FilesView() {
  const { state, restore } = useCoach();
  const { last, download } = useBackup();
  const [incoming, setIncoming] = useState<{ full: FullBackup } | { single: ClientBackup } | null>(null);

  const handleFile = async (file: File) => {
    const backup = await readBackup(file);
    if (backup) setIncoming(backup);
    else toast.error('Ese archivo no es una copia válida del panel');
  };

  const handleRestore = async () => {
    if (!incoming) return;
    const next = 'full' in incoming ? incoming.full.state : applyClient(state, incoming.single);
    const restored = 'full' in incoming ? next.clients : [incoming.single.client];
    try {
      await restoreMedia(restored, 'full' in incoming ? incoming.full : incoming.single);
      await restore(() => next);
    } catch {
      toast.error('La copia no cabe en este navegador. No he cambiado nada.');
      return;
    }
    cleanMedia(state.clients, next.clients);
    setIncoming(null);
    toast.success('Copia restaurada');
  };

  const content = () => {
    if (!incoming) return '';
    if ('full' in incoming) return `Clientes en la copia: ${incoming.full.state.clients.map((c) => c.name).join(', ') || 'ninguno'}. Sustituirá todo lo que hay ahora en el panel, archivos incluidos.`;
    const { client } = incoming.single;
    return state.clients.some((c) => c.id === client.id)
      ? `Es la copia de ${client.name}. Sustituirá todos sus datos, archivos, cobros y citas. Los demás clientes no cambian.`
      : `Es la copia de ${client.name}, que ahora no está en el panel. Se añadirá con sus cobros y sus citas.`;
  };

  return (
    <Page title="Archivos y copia" description="Copia de seguridad de todo el panel: clientes con sus fotos y archivos, planes, citas y cobros. Cada cliente tiene además la suya en su ficha.">
      <Stack spacing={3}>
        <BackupCard subheader="De momento los datos viven solo en este navegador. Descarga una copia a menudo." onDownload={download} onFile={handleFile}>
          <BackupStatus last={last} />
        </BackupCard>
      </Stack>
      <ConfirmDialog open={!!incoming} onClose={() => setIncoming(null)} title="Restaurar copia" content={content()} action={<Button variant="contained" onClick={handleRestore}>Restaurar</Button>} />
    </Page>
  );
}
