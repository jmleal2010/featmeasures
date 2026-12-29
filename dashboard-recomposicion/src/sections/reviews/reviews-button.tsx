'use client';

import { m } from 'framer-motion';
import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { pendingReviews } from 'src/lib/review';
import { useCoach } from 'src/store/coach-context';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { EmptyContent } from 'src/components/empty-content';
import { varTap, varHover, transitionTap } from 'src/components/animate';

import { ReviewItem } from './review-item';
import { useOpenReview } from './review-dialog';

/** Campana de la cabecera, con el panel de avisos de Minimals */
export function ReviewsButton() {
  const { state } = useCoach();
  const openReview = useOpenReview();
  const [open, setOpen] = useState(false);
  const pending = useMemo(() => pendingReviews(state), [state]);
  const onClose = () => setOpen(false);

  return (
    <>
      <IconButton
        component={m.button}
        whileTap={varTap(0.96)}
        whileHover={varHover(1.04)}
        transition={transitionTap()}
        aria-label={pending.length ? `Avisos: ${pending.length} por revisar` : 'Avisos'}
        onClick={() => {
          toast.dismiss(); // taparían el panel
          setOpen(true);
        }}
        sx={{ p: 0, width: 40, height: 40 }}
      >
        <Badge badgeContent={pending.length} color="error"><Iconify width={24} icon="solar:bell-bing-bold-duotone" /></Badge>
      </IconButton>
      <Drawer
        open={open}
        onClose={onClose}
        anchor="right"
        slotProps={{ backdrop: { invisible: true }, paper: { sx: { width: 1, maxWidth: 420 } } }}
      >
        <Box sx={{ py: 2, pr: 1, pl: 2.5, gap: 1, minHeight: 68, display: 'flex', alignItems: 'center' }}>
          <Typography variant="h6">Avisos</Typography>
          {!!pending.length && <Label color="error">{pending.length}</Label>}
          <Box sx={{ flexGrow: 1 }} />
          <IconButton aria-label="Cerrar" onClick={onClose}><Iconify icon="mingcute:close-line" /></IconButton>
        </Box>
        <Scrollbar>
          {pending.length ? (
            pending.map((r) => <ReviewItem key={r.client.id} review={r} onOpen={() => { onClose(); openReview(r.client.id); }} />)
          ) : (
            <EmptyContent title="Nada por revisar" description="Te avisaré cuando una medición se aleje de lo previsto." sx={{ py: 10 }} />
          )}
        </Scrollbar>
        <Box sx={{ p: 1 }}>
          <Button fullWidth size="large" component={RouterLink} href={paths.dashboard.reviews} onClick={onClose}>Ver todos</Button>
        </Box>
      </Drawer>
    </>
  );
}
