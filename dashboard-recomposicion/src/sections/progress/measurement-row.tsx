'use client';

import type { Measurement } from 'src/types/progress';

import { useBoolean, usePopover } from 'minimal-shared/hooks';

import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import MenuList from '@mui/material/MenuList';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import ListItemText from '@mui/material/ListItemText';

import { num, fDate } from 'src/lib/format';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { CustomPopover } from 'src/components/custom-popover';

// ----------------------------------------------------------------------

type Props = {
  row: Measurement;
  fat: number | null;
  lean: number | null;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

const show = (n: number | null | undefined, unit: string) => (n == null ? '—' : `${num(n, 1)} ${unit}`);

export function MeasurementRow({ row, fat, lean, canDelete, onEdit, onDelete }: Props) {
  const menu = usePopover();
  const confirm = useBoolean();
  const date = fDate(row.date);

  return (
    <TableRow hover sx={{ '& td': { whiteSpace: 'nowrap' } }}>
        <TableCell>
          <ListItemText
            primary={date}
            secondary={row.notes}
            slotProps={{
              primary: { sx: { typography: 'subtitle2' } },
              secondary: { noWrap: true, title: row.notes, sx: { maxWidth: 180, typography: 'caption' } },
            }}
          />
        </TableCell>
        <TableCell>{show(row.weight, 'kg')}</TableCell>
        <TableCell>{show(row.waist, 'cm')}</TableCell>
        <TableCell>{show(row.neck, 'cm')}</TableCell>
        <TableCell>{show(fat, '%')}</TableCell>
        <TableCell>{show(lean, 'kg')}</TableCell>
        <TableCell>
          <Label color={row.strength === 'same' ? 'success' : 'error'}>{row.strength === 'same' ? 'Igual o mejor' : 'Peor'}</Label>
        </TableCell>
        <TableCell>{[row.bench, row.squat, row.row].map((v) => (v == null ? '—' : num(v, v % 1 ? 1 : 0))).join(' / ')}</TableCell>
        <TableCell align="right">
          <Tooltip title="Editar" placement="top" arrow>
            <IconButton aria-label={`Editar medición del ${date}`} onClick={onEdit}><Iconify icon="solar:pen-bold" /></IconButton>
          </Tooltip>
          <IconButton aria-label={`Más acciones para el ${date}`} color={menu.open ? 'inherit' : 'default'} onClick={menu.onOpen}>
            <Iconify icon="eva:more-vertical-fill" />
          </IconButton>
          <CustomPopover open={menu.open} anchorEl={menu.anchorEl} onClose={menu.onClose} slotProps={{ arrow: { placement: 'right-top' } }}>
            <MenuList>
              <MenuItem onClick={() => { menu.onClose(); onEdit(); }}>
                <Iconify icon="solar:pen-bold" />
                Editar
              </MenuItem>
              <MenuItem disabled={!canDelete} onClick={() => { menu.onClose(); confirm.onTrue(); }} sx={{ color: 'error.main' }}>
                <Iconify icon="solar:trash-bin-trash-bold" />
                Borrar
              </MenuItem>
            </MenuList>
          </CustomPopover>
          <ConfirmDialog
            open={confirm.value}
            onClose={confirm.onFalse}
            title="Borrar medición"
            content={`Se borrará la medición del ${date}. No se puede deshacer.`}
            action={<Button variant="contained" color="error" onClick={() => { confirm.onFalse(); onDelete(); }}>Borrar</Button>}
          />
        </TableCell>
      </TableRow>
  );
}
