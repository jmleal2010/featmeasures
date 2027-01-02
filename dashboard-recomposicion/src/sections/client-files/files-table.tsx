'use client';

import type { Client, ClientFile } from 'src/types/coach';

import { useState } from 'react';
import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import ListItemText from '@mui/material/ListItemText';

import { fData } from 'src/utils/format-number';

import { fDate } from 'src/lib/format';
import { useCoach } from 'src/store/coach-context';
import { canView, fichaOf, fileStore } from 'src/store/file-store';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { FileThumbnail } from 'src/components/file-thumbnail';
import { CustomPopover } from 'src/components/custom-popover';

import { UploadDialog } from './upload-dialog';
import { DataTable } from '../common/data-table';
import { FileViewer, downloadFile } from './file-viewer';

/** Ficha y demás archivos de un cliente */
export function ClientFilesTable({ client }: { client: Client }) {
  const { updateClient } = useCoach();
  const [uploading, setUploading] = useState<ClientFile['kind'] | null>(null);
  const [viewing, setViewing] = useState<ClientFile | null>(null);
  const [deleting, setDeleting] = useState<ClientFile | null>(null);

  const markAsFicha = (id: string) =>
    updateClient(client.id, (c) => ({ ...c, files: c.files.map((f) => ({ ...f, kind: f.id === id ? 'ficha' : 'other' })) }));

  const handleDelete = () => {
    if (!deleting) return;
    updateClient(client.id, (c) => ({ ...c, files: c.files.filter((f) => f.id !== deleting.id) }));
    fileStore.remove(deleting.id).catch(() => {});
    toast.success('Archivo borrado');
    setDeleting(null);
  };

  // La ficha, siempre la primera
  const files = [...client.files].sort((a, b) => Number(b.kind === 'ficha') - Number(a.kind === 'ficha'));

  return (
    <>
      <DataTable
        paginate={files.length > 5}
        title="Archivos del cliente"
        subheader="Su ficha, analíticas, informes o lo que te envíe"
        emptyText="Todavía no hay archivos"
        action={
          <Box sx={{ gap: 1, display: 'flex', flexDirection: { xs: 'column', sm: 'row' } }}>
            <Button size="small" variant="soft" color="primary" onClick={() => setUploading('ficha')}>{fichaOf(files) ? 'Cambiar ficha' : 'Subir ficha'}</Button>
            <Button size="small" variant="soft" color="inherit" onClick={() => setUploading('other')}>Subir archivos</Button>
          </Box>
        }
        headCells={[{ id: 'name', label: 'Archivo' }, { id: 'date', label: 'Subido' }, { id: 'actions', label: '', align: 'right' }]}
        rows={files.map((file) => (
          <FileRow key={file.id} file={file} onView={() => setViewing(file)} onFicha={() => markAsFicha(file.id)} onDelete={() => setDeleting(file)} />
        ))}
      />
      {uploading && <UploadDialog open client={client} kind={uploading} onClose={() => setUploading(null)} />}
      <FileViewer file={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Borrar archivo"
        content={`Se borrará ${deleting?.name ?? ''}. No se puede deshacer.`}
        action={<Button variant="contained" color="error" onClick={handleDelete}>Borrar</Button>}
      />
    </>
  );
}

type RowProps = { file: ClientFile; onView: () => void; onFicha: () => void; onDelete: () => void };

function FileRow({ file, onView, onFicha, onDelete }: RowProps) {
  const menu = usePopover();
  const pick = (action: () => void) => () => {
    menu.onClose();
    action();
  };
  return (
    <TableRow hover>
      <TableCell>
        <Box sx={{ gap: 1.5, display: 'flex', alignItems: 'center' }}>
          <FileThumbnail file={file.name} />
          <ListItemText
            primary={file.name}
            secondary={fData(file.size)}
            slotProps={{ primary: { noWrap: true, title: file.name, sx: { maxWidth: 220, typography: 'subtitle2' } }, secondary: { sx: { typography: 'caption' } } }}
          />
          {file.kind === 'ficha' && <Label color="primary">Ficha</Label>}
        </Box>
      </TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap' }}>{fDate(file.date)}</TableCell>
      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
        <IconButton aria-label={`Acciones de ${file.name}`} color={menu.open ? 'inherit' : 'default'} onClick={menu.onOpen}><Iconify icon="eva:more-vertical-fill" /></IconButton>
        <CustomPopover open={menu.open} anchorEl={menu.anchorEl} onClose={menu.onClose} slotProps={{ arrow: { placement: 'right-top' } }}>
          <MenuList>
            {canView(file.name) && <MenuItem onClick={pick(onView)}><Iconify icon="solar:eye-bold" />Ver</MenuItem>}
            <MenuItem onClick={pick(() => downloadFile(file))}><Iconify icon="solar:download-bold" />Descargar</MenuItem>
            {file.kind !== 'ficha' && <MenuItem onClick={pick(onFicha)}><Iconify icon="solar:file-text-bold" />Usar como ficha</MenuItem>}
            <MenuItem onClick={pick(onDelete)} sx={(theme) => theme.mixins.readableColor(theme, 'error')}><Iconify icon="solar:trash-bin-trash-bold" />Borrar</MenuItem>
          </MenuList>
        </CustomPopover>
      </TableCell>
    </TableRow>
  );
}
