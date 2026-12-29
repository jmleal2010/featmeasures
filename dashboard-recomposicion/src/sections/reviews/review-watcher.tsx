'use client';

import type { Review } from 'src/lib/review';

import { useRef, useMemo, useEffect } from 'react';

import Button from '@mui/material/Button';

import { useCoach } from 'src/store/coach-context';
import { reviewText, reviewTitle, pendingReviews } from 'src/lib/review';

import { toast } from 'src/components/snackbar';

import { useOpenReview } from './review-dialog';

const idOf = (r: Review) => `${r.client.id}|${r.key}`;

/** Avisa al momento cuando una medición necesita revisión, la suba quien la suba. */
export function ReviewWatcher() {
  const { state } = useCoach();
  const openReview = useOpenReview();
  const pending = useMemo(() => pendingReviews(state), [state]);
  const seen = useRef(new Set(pending.map(idOf)));

  useEffect(() => {
    const fresh = pending.filter((r) => !seen.current.has(idOf(r)));
    seen.current = new Set(pending.map(idOf));
    // Si salen varios a la vez es que se ha recuperado una copia: ya están en la campana
    if (fresh.length !== 1) return;
    const [review] = fresh;
    const options = {
      description: `${reviewTitle(review)}. ${reviewText(review)}`,
      duration: 10000,
      action: <Button size="small" color="inherit" onClick={() => { toast.dismiss(); openReview(review.client.id); }}>Revisar</Button>,
    };
    const title = `Revisa los macros de ${review.client.name}`;
    if (review.findings.length) toast.warning(title, options);
    else toast.info(title, options);
  }, [pending, openReview]);

  return null;
}
