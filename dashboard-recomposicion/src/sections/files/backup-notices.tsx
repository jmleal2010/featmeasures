'use client';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';

import { useBackup } from 'src/store/use-backup';
import { useCoach } from 'src/store/coach-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

export const BACKUP_ERROR = 'No he podido crear la copia. Si hay muchos archivos, prueba con la de cada cliente.';

/** Arriba de todas las pantallas: el error al guardar o, si no lo hay, el recordatorio de la copia */
export function BackupNotices() {
  const { problem } = useCoach();
  const { due, last, snooze, download } = useBackup();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Pide al navegador que no borre los datos por su cuenta. Si no sabe o no quiere, todo sigue igual.
    navigator.storage?.persisted?.().then((done) => done || navigator.storage.persist()).catch(() => {});
  }, []);

  const handleDownload = async () => {
    setBusy(true);
    try {
      await download();
      toast.success('Copia descargada. Guárdala fuera de este navegador.');
    } catch {
      toast.error(BACKUP_ERROR);
    }
    setBusy(false);
  };

  if (!problem && !due) return null;

  const button = (
    <Button size="small" color="inherit" variant="outlined" disabled={busy} startIcon={<Iconify icon="solar:download-bold" />} onClick={handleDownload}>
      Descargar copia
    </Button>
  );
  const wrap = { flexWrap: { xs: 'wrap', md: 'nowrap' }, '& .MuiAlert-message': { flex: 1 }, '& .MuiAlert-action': { pt: 0, pl: { xs: 4.5, md: 2 }, mr: 0, gap: 1, alignItems: 'center', width: { xs: 1, md: 'auto' } } };

  return (
    <Box
      sx={{
        pb: 2,
        px: { xs: 2, sm: 3, lg: 5 },
        displayPrint: 'none',
        // Pegado bajo la cabecera, y por debajo de los diálogos
        ...(problem && { position: 'sticky', zIndex: 'appBar', top: { xs: 'var(--layout-header-mobile-height)', md: 'var(--layout-header-desktop-height)' } }),
      }}
    >
      {problem === 'load' && <Alert severity="error" variant="filled">No he podido leer los datos guardados. Los cambios de esta sesión no se guardarán.</Alert>}
      {problem === 'save' && (
        <Alert severity="error" variant="filled" action={button} sx={wrap}>
          Los últimos cambios no se han guardado: seguramente no queda espacio en este navegador. Descarga una copia antes de cerrar la pestaña. Para hacer sitio, borra clientes que ya no lleves (descarga antes la copia de cada uno).
        </Alert>
      )}
      {!problem && (
        <Alert severity="info" sx={wrap} action={<>{button}<Button size="small" color="inherit" onClick={snooze}>Ahora no</Button></>}>
          Tus datos están solo en este navegador y {last ? 'hace más de una semana que no descargas una copia' : 'todavía no has descargado ninguna copia'}.
        </Alert>
      )}
    </Box>
  );
}
