import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import { CustomPopover } from 'src/components/custom-popover';

import { useSession } from 'src/auth/session';

/** AccountPopover de Minimals */
export function AccountButton() {
  const menu = usePopover();
  const { user, signOut } = useSession();
  if (!user) return null;
  return (
    <>
      <IconButton aria-label="Tu cuenta" onClick={menu.onOpen} sx={{ p: 0.5, ml: 0.5 }}>
        <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', color: 'primary.contrastText' }}>{user.name[0]}</Avatar>
      </IconButton>
      <CustomPopover open={menu.open} anchorEl={menu.anchorEl} onClose={menu.onClose} slotProps={{ arrow: { offset: 20 } }}>
        <Box sx={{ p: 2, pb: 1.5 }}>
          <Typography variant="subtitle2">{user.name}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>{user.role}</Typography>
        </Box>
        <Divider sx={{ borderStyle: 'dashed' }} />
        <MenuList>
          <MenuItem onClick={signOut} sx={{ color: 'error.main' }}>
            <Iconify icon="ic:round-power-settings-new" />
            Cerrar sesión
          </MenuItem>
        </MenuList>
      </CustomPopover>
    </>
  );
}
