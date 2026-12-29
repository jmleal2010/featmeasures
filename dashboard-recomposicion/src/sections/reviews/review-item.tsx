'use client';

import type { Review } from 'src/lib/review';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';

import { fDate } from 'src/lib/format';
import { reviewText, reviewTitle } from 'src/lib/review';

import { Label } from 'src/components/label';

import { ClientAvatar } from '../clients/parts';
import { KIND_SEVERITY } from './review-dialog';

export function KindLabel({ review }: { review: Review }) {
  const [finding] = review.findings;
  if (!finding) return <Label color="info">Por aprobar</Label>;
  return <Label color={KIND_SEVERITY[finding.kind]}>{{ fix: 'Medición cambiada', away: 'Se desvía', over: 'Objetivo superado', goal: 'Objetivo cumplido' }[finding.kind]}</Label>;
}

/** Un aviso, como los del panel lateral de Minimals */
export function ReviewItem({ review, onOpen }: { review: Review; onOpen: () => void }) {
  return (
    <ButtonBase onClick={onOpen} sx={{ p: 2.5, gap: 2, width: 1, display: 'flex', textAlign: 'left', alignItems: 'flex-start', borderBottom: (theme) => `dashed 1px ${theme.vars.palette.divider}`, '&:hover': { bgcolor: 'action.hover' } }}>
      <ClientAvatar client={review.client} />
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography variant="subtitle2">{review.client.name}: {reviewTitle(review).charAt(0).toLowerCase() + reviewTitle(review).slice(1)}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, mb: 1, color: 'text.secondary' }}>{reviewText(review)}</Typography>
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
          <KindLabel review={review} />
          <Typography variant="caption" sx={{ color: 'text.disabled' }}>Medición del {fDate(review.measurement.date)}</Typography>
        </Box>
      </Box>
    </ButtonBase>
  );
}
