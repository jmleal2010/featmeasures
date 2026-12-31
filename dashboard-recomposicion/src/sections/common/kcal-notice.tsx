'use client';

import type { targets } from 'src/lib/nutrition';
import type { Profile } from 'src/types/progress';

import { useState } from 'react';

import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import AlertTitle from '@mui/material/AlertTitle';
import FormControlLabel from '@mui/material/FormControlLabel';

import { kcalWarning } from 'src/lib/review';
import { kcalCheck } from 'src/lib/nutrition';

type Options = {
  /** Cómo empieza la frase: «Quedaría en», «Come»… */
  verb?: string;
  /** Sin nada que guardar solo se avisa, sin pedir que lo confirme */
  ask?: boolean;
};

/** Aviso de calorías bajas. Mientras `ok` sea falso no se puede guardar: falta que lo confirme. */
export function useKcalNotice(profile: Profile, target: ReturnType<typeof targets> | null, { verb, ask = true }: Options = {}) {
  // Se confirma una cifra concreta: si cambia, hay que volver a confirmarla
  const [accepted, setAccepted] = useState<number | null>(null);
  const check = target && kcalCheck(profile, target);
  const warning = check && kcalWarning(check, profile.sex, verb);
  if (!warning) return { ok: true, notice: null, severity: null };

  const confirm = ask && warning.confirm;
  const checked = accepted === check!.average;
  return {
    ok: !confirm || checked,
    severity: warning.severity,
    notice: (
      <Alert severity={warning.severity}>
        <AlertTitle>{warning.title}</AlertTitle>
        {warning.text}
        {confirm && (
          <FormControlLabel
            label="Lo he valorado y quiero seguir"
            slotProps={{ typography: { variant: 'subtitle2' } }}
            control={<Checkbox color="error" checked={checked} onChange={(e) => setAccepted(e.target.checked ? check!.average : null)} />}
            sx={{ ml: 0, mt: 1, display: 'flex' }}
          />
        )}
      </Alert>
    ),
  };
}
