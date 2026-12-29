'use client';

import type { Client, Intake, ClientFile } from 'src/types/coach';

import { useState } from 'react';

import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { withLog } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { applyIntake, missingData } from 'src/lib/intake';
import { withFiles, storeFiles } from 'src/store/file-store';

import { toast } from 'src/components/snackbar';

import { FilePicker } from './file-picker';
import { useFicha, FichaPicker } from './ficha-picker';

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

/** Qué va a pasar con las respuestas, antes de guardar */
function outcome(client: Client, person: Intake) {
  if (client.intake) return 'Ya tiene un cuestionario guardado: se añade el archivo, pero sus respuestas no cambian.';
  if (client.state) return 'Se guardan sus respuestas y se completa el contacto o el objetivo si estaban vacíos. Sus medidas y su plan no cambian.';
  const missing = missingData(person);
  return `Sus datos saldrán ya rellenos al activarlo.${missing.length ? ` Faltará: ${missing.join(', ')}.` : ''}`;
}

function UploadContent({ client, kind, onClose }: Props) {
  const { updateClient } = useCoach();
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const isFicha = kind === 'ficha';
  const ficha = useFicha({ clientName: client.name });
  const { person } = ficha;

  const handleSave = async () => {
    setSaving(true);
    try {
      const added = await storeFiles(isFicha ? ficha.toStore() : files, kind);
      updateClient(client.id, (c) => {
        const next = { ...c, files: withFiles(c.files, added) };
        if (!isFicha) return next;
        const logged = withLog(next, 'Ficha subida');
        return person ? applyIntake(logged, person) : logged;
      });
      if (!isFicha) toast.success('Archivos guardados');
      else if (!person) toast.success(`Ficha de ${client.name} guardada`);
      else if (client.intake) toast.info('Ficha guardada. Ya tenía respuestas del cuestionario y no las he cambiado.');
      else toast.success('Ficha guardada y cuestionario cargado');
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
        {isFicha ? (
          <Stack spacing={2}>
            <FichaPicker ficha={ficha} clientName={client.name} title="Elige su ficha o su cuestionario" />
            {person && <Alert severity="info">{outcome(client, person)}</Alert>}
          </Stack>
        ) : (
          <FilePicker files={files} onChange={setFiles} multiple title="Elige los archivos" />
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={isFicha ? !ficha.files.length || ficha.reading || ficha.undecided : !files.length} loading={saving} onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </>
  );
}
