'use client';

import type { Client } from 'src/types/coach';

import { useState } from 'react';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';

import { fCurrency } from 'src/utils/format-number';

import { sumPayments } from 'src/lib/coach';
import { fileStore } from 'src/store/file-store';
import { useCoach } from 'src/store/coach-context';
import { photoStore } from 'src/store/photo-store';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

export function DeleteClientButton({ client, onDeleted }: { client: Client; onDeleted?: () => void }) {
  const { state, update } = useCoach();
  const [open, setOpen] = useState(false);
  const payments = state.payments.filter((p) => p.clientId === client.id);
  const paid = sumPayments(payments.filter((p) => p.paidAt));
  const unpaid = sumPayments(payments) - paid;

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
        content={
          <>
            {payments.length > 0 && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                {paid > 0 ? `Desaparecerán de tus cuentas ${fCurrency(paid)} ya cobrados${unpaid > 0 ? ` y ${fCurrency(unpaid)} sin cobrar` : ''}.` : `Desaparecerán de tus cuentas ${fCurrency(unpaid)} sin cobrar.`} {client.status === 'paused' ? 'Si lo dejas en pausa, se conserva todo.' : 'Si solo deja de venir, ponlo en pausa: se conserva todo.'}
              </Alert>
            )}
            {client.state ? `Se borrarán ${client.name}, sus mediciones, sus comidas, sus fotos, sus archivos, sus cobros y sus citas. No se puede deshacer.${payments.length || client.status === 'paused' ? '' : ' Si solo deja de venir, ponlo en pausa.'}` : `Se borrarán ${client.name}, sus archivos${payments.length ? ', sus cobros' : ''} y sus citas. No se puede deshacer.`}
          </>
        }
        action={<Button variant="contained" color="error" onClick={handleDelete}>Borrar</Button>}
      />
    </>
  );
}
