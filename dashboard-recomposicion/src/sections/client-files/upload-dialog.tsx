'use client';

import type { Client, ClientFile } from 'src/types/coach';

import { useState } from 'react';

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { withLog } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { withFiles, storeFiles } from 'src/store/file-store';

import { toast } from 'src/components/snackbar';

import { FilePicker } from './file-picker';

export const STORAGE_ERROR = 'No he podido guardar el archivo en este navegador. Puede que falte espacio.';

type Props = { client: Client; kind: ClientFile['kind']; onClose: () => void };

/** Sube la ficha del cliente u otros archivos suyos */
export function UploadDialog({ open, ...props }: Props & { open: boolean }) {
  return (
    <Dialog open={open} onClose={props.onClose} fullWidth maxWidth="xs">
      {open && <UploadContent {...props} />}
    </Dialog>
  );
}

function UploadContent({ client, kind, onClose }: Props) {
  const { updateClient } = useCoach();
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const isFicha = kind === 'ficha';

  const handleSave = async () => {
    setSaving(true);
    try {
      const added = await storeFiles(files, kind);
      updateClient(client.id, (c) => {
        const next = { ...c, files: withFiles(c.files, added) };
        return isFicha ? withLog(next, 'Ficha subida') : next;
      });
      toast.success(isFicha ? `Ficha de ${client.name} guardada` : 'Archivos guardados');
      onClose();
    } catch {
      toast.error(STORAGE_ERROR);
      setSaving(false);
    }
  };

  return (
    <>
      <DialogTitle>{isFicha ? `Ficha de ${client.name}` : `Archivos de ${client.name}`}</DialogTitle>
      <DialogContent>
        <FilePicker files={files} onChange={setFiles} multiple={!isFicha} title={isFicha ? 'Elige su ficha' : 'Elige los archivos'} />
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!files.length} loading={saving} onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </>
  );
}
