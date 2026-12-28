'use client';

import type { Client, ClientStatus } from 'src/types/coach';

import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import ButtonBase from '@mui/material/ButtonBase';

import { STATUS } from 'src/lib/coach';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { CustomPopover } from 'src/components/custom-popover';

import { useChangeStatus } from './status-context';

/** Estado del cliente. Al pulsarlo se puede cambiar. */
export function StatusMenu({ client }: { client: Client }) {
  const menu = usePopover();
  const changeStatus = useChangeStatus();
  const { label, color } = STATUS[client.status];
  return (
    // Dentro de una fila que se abre al pulsarla, el menú no debe abrirla
    <Box component="span" onClick={(event) => event.stopPropagation()}>
      <ButtonBase onClick={menu.onOpen} aria-haspopup="menu" aria-label={`Cambiar estado de ${client.name}: ${label}`} sx={{ borderRadius: 0.75 }}>
        <Label color={color} endIcon={<Iconify icon="eva:arrow-ios-downward-fill" />} sx={{ cursor: 'pointer' }}>{label}</Label>
      </ButtonBase>
      <CustomPopover open={menu.open} anchorEl={menu.anchorEl} onClose={menu.onClose} slotProps={{ arrow: { placement: 'top-left' } }}>
        <MenuList>
          {(Object.keys(STATUS) as ClientStatus[]).map((status) => (
            <MenuItem
              key={status}
              selected={status === client.status}
              onClick={() => {
                menu.onClose();
                changeStatus(client, status);
              }}
            >
              <Label color={STATUS[status].color}>{STATUS[status].label}</Label>
            </MenuItem>
          ))}
        </MenuList>
      </CustomPopover>
    </Box>
  );
}
