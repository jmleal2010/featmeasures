'use client';

import type { Client } from 'src/types/coach';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';

import { canView, fichaOf } from 'src/store/file-store';

import { Iconify } from 'src/components/iconify';

import { UploadDialog } from './upload-dialog';
import { FileViewer, downloadFile } from './file-viewer';

/** Ver y descargar la ficha desde el listado, o subirla si falta */
export function FichaActions({ client }: { client: Client }) {
  const [open, setOpen] = useState<'view' | 'upload' | null>(null);
  const ficha = fichaOf(client.files);
  const close = () => setOpen(null);
  return (
    // Dentro de una fila que se abre al pulsarla: ni los botones ni sus ventanas deben abrirla
    <Box component="span" onClick={(event) => event.stopPropagation()} sx={{ display: 'inline-flex' }}>
      {ficha ? (
        <>
          {canView(ficha.name) && (
            <Tooltip title={`Ver ${ficha.name}`} placement="top" arrow>
              <IconButton size="small" aria-label={`Ver ficha de ${client.name}`} onClick={() => setOpen('view')}><Iconify icon="solar:eye-bold" /></IconButton>
            </Tooltip>
          )}
          <Tooltip title={`Descargar ${ficha.name}`} placement="top" arrow>
            <IconButton size="small" aria-label={`Descargar ficha de ${client.name}`} onClick={() => downloadFile(ficha)}><Iconify icon="solar:download-bold" /></IconButton>
          </Tooltip>
        </>
      ) : (
        <Button size="small" variant="soft" color="inherit" aria-label={`Subir ficha de ${client.name}`} startIcon={<Iconify icon="eva:cloud-upload-fill" />} onClick={() => setOpen('upload')}>Subir</Button>
      )}
      <FileViewer file={open === 'view' && ficha ? ficha : null} onClose={close} />
      <UploadDialog open={open === 'upload'} client={client} kind="ficha" onClose={close} />
    </Box>
  );
}
