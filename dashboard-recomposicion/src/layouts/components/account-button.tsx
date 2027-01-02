import { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { ROLES } from 'src/lib/roles';

import { Iconify } from 'src/components/iconify';
import { CustomPopover } from 'src/components/custom-popover';

import { signOut, useSession } from 'src/auth/session';

const BrandDialog = dynamic(() => import('src/sections/print/brand-dialog').then((m) => m.BrandDialog));

/** AccountPopover de Minimals */
export function AccountButton() {
  const menu = usePopover();
  const { user } = useSession();
  const [branding, setBranding] = useState(false);
  if (!user?.role) return null;
  return (
    <>
      <IconButton aria-label="Tu cuenta" onClick={menu.onOpen} sx={{ p: 0.5, ml: 0.5 }}>
        <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', color: 'primary.contrastText' }}>{user.name[0].toUpperCase()}</Avatar>
      </IconButton>
      <CustomPopover open={menu.open} anchorEl={menu.anchorEl} onClose={menu.onClose} slotProps={{ arrow: { offset: 20 } }}>
        <Box sx={{ p: 2, pb: 1.5 }}>
          <Typography variant="subtitle2">{user.name}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>{ROLES[user.role].label}</Typography>
        </Box>
        <Divider sx={{ borderStyle: 'dashed' }} />
        <MenuList>
          <MenuItem onClick={() => { menu.onClose(); setBranding(true); }}>
            <Iconify icon="solar:gallery-wide-bold" />
            Tu marca y logo
          </MenuItem>
          <MenuItem component={RouterLink} href={paths.welcome} onClick={menu.onClose}>
            <Iconify icon="solar:user-id-bold" />
            Cambiar perfil
          </MenuItem>
          <MenuItem onClick={signOut} sx={(theme) => theme.mixins.readableColor(theme, 'error')}>
            <Iconify icon="ic:round-power-settings-new" />
            Cerrar sesión
          </MenuItem>
        </MenuList>
      </CustomPopover>
      {branding && <BrandDialog title="Plan de tu cliente" onClose={() => setBranding(false)} />}
    </>
  );
}
