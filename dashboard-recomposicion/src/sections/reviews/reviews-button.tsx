'use client';

import { useState } from 'react';
import { m } from 'framer-motion';

import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { noticesFor } from 'src/lib/notices';
import { useCoach } from 'src/store/coach-context';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { varTap, varHover, transitionTap } from 'src/components/animate';

import { useAccess } from 'src/auth/session';

import { NoticeItem, useOpenNotice, usePendingNotices } from './review-item';

/** Campana de la cabecera, con el panel de avisos de Minimals */
export function ReviewsButton() {
  const { state } = useCoach();
  const notices = noticesFor(state, useAccess().food);
  const openNotice = useOpenNotice();
  const [open, setOpen] = useState(false);
  const waiting = usePendingNotices().size;
  const onClose = () => setOpen(false);

  return (
    <>
      <IconButton
        component={m.button}
        whileTap={varTap(0.96)}
        whileHover={varHover(1.04)}
        transition={transitionTap()}
        aria-label={waiting ? `Avisos: ${waiting} por revisar` : 'Avisos'}
        onClick={() => {
          toast.dismiss(); // taparían el panel
          setOpen(true);
        }}
        sx={{ p: 0, width: 40, height: 40 }}
      >
        <Badge badgeContent={waiting} color="error"><Iconify width={24} icon="solar:bell-bing-bold-duotone" /></Badge>
      </IconButton>
      <Drawer
        open={open}
        onClose={onClose}
        anchor="right"
        slotProps={{ backdrop: { invisible: true }, paper: { sx: { width: 1, maxWidth: 420 } } }}
      >
        <Box sx={{ py: 2, pr: 1, pl: 2.5, gap: 1, minHeight: 68, display: 'flex', alignItems: 'center' }}>
          <Typography variant="h6">Avisos</Typography>
          {!!waiting && <Label color="error">{waiting} por revisar</Label>}
          <Box sx={{ flexGrow: 1 }} />
          <IconButton aria-label="Cerrar" onClick={onClose}><Iconify icon="mingcute:close-line" /></IconButton>
        </Box>
        <Scrollbar>
          {notices.length ? (
            notices.map((n) => <NoticeItem key={n.id} notice={n} onOpen={() => { onClose(); openNotice(n); }} />)
          ) : (
            <EmptyContent title="Aún no hay avisos" description="Te avisaré cuando una medición se aleje de lo previsto." sx={{ py: 10 }} />
          )}
        </Scrollbar>
        <Box sx={{ p: 1 }}>
          <Button fullWidth size="large" component={RouterLink} href={paths.dashboard.reviews} onClick={onClose}>Ver todos</Button>
        </Box>
      </Drawer>
    </>
  );
}
