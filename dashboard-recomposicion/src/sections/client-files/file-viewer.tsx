'use client';

import type { ClientFile } from 'src/types/coach';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { loadFile, saveBlob, fileType } from 'src/store/file-store';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

const MISSING = 'Ese archivo no está en este navegador. Recupéralo desde una copia o vuelve a subirlo.';

export const downloadFile = (file: ClientFile) =>
  loadFile(file).then((content) => saveBlob(file.name, content)).catch(() => toast.error(MISSING));

/** Enseña un PDF o una imagen sin salir del panel */
export function FileViewer({ file, onClose }: { file: ClientFile | null; onClose: () => void }) {
  return (
    <Dialog open={!!file} onClose={onClose} fullWidth maxWidth="md">
      {file && <ViewerContent key={file.id} file={file} onClose={onClose} />}
    </Dialog>
  );
}

function ViewerContent({ file, onClose }: { file: ClientFile; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let created = '';
    loadFile(file)
      .then((content) => {
        if (!active) return;
        created = URL.createObjectURL(content);
        setUrl(created);
      })
      .catch(() => {
        if (!active) return;
        toast.error(MISSING);
        onClose();
      });
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
    // Solo al cambiar de archivo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id]);

  return (
    <>
      <DialogTitle noWrap>{file.name}</DialogTitle>
      <DialogContent sx={{ height: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {!url && <CircularProgress />}
        {url && (fileType(file.name) === 'application/pdf'
          ? <Box component="iframe" src={url} title={file.name} sx={{ width: 1, height: 1, border: 0, borderRadius: 1 }} />
          : <Box component="img" src={url} alt={file.name} sx={{ maxWidth: 1, maxHeight: 1, borderRadius: 1, objectFit: 'contain' }} />)}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cerrar</Button>
        <Button variant="contained" startIcon={<Iconify icon="solar:download-bold" />} onClick={() => downloadFile(file)}>Descargar</Button>
      </DialogActions>
    </>
  );
}
