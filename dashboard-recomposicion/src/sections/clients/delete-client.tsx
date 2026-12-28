'use client';

import type { Client } from 'src/types/coach';

import { useState } from 'react';

import Button from '@mui/material/Button';

import { fileStore } from 'src/store/file-store';
import { useCoach } from 'src/store/coach-context';
import { photoStore } from 'src/store/photo-store';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

export function DeleteClientButton({ client, onDeleted }: { client: Client; onDeleted?: () => void }) {
  const { update } = useCoach();
  const [open, setOpen] = useState(false);

  const handleDelete = () => {
    onDeleted?.();
    client.photos.forEach((p) => photoStore.remove(p.id).catch(() => {}));
    client.files.forEach((f) => fileStore.remove(f.id).catch(() => {}));
    update((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== client.id),
      payments: prev.payments.filter((p) => p.clientId !== client.id),
      events: prev.events.filter((e) => e.clientId !== client.id),
    }));
    toast.success(`${client.name} ya no está en tus clientes`);
  };

  return (
    <>
      <Button color="error" startIcon={<Iconify icon="solar:trash-bin-trash-bold" />} onClick={() => setOpen(true)} sx={{ alignSelf: 'flex-start' }}>Borrar cliente</Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Borrar cliente"
        content={client.state ? `Se borrarán ${client.name}, sus mediciones, sus comidas, sus fotos, sus archivos, sus cobros y sus citas. No se puede deshacer. Si solo deja de venir, ponlo en pausa.` : `Se borrarán ${client.name}, sus archivos y sus citas. No se puede deshacer.`}
        action={<Button variant="contained" color="error" onClick={handleDelete}>Borrar</Button>}
      />
    </>
  );
}
