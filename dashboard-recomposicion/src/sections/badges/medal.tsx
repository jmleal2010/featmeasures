'use client';

import type { Theme, SxProps } from '@mui/material/styles';
import type { Level } from 'src/lib/badges';
import type { IconifyName } from 'src/components/iconify';

import Box from '@mui/material/Box';

import { Iconify } from 'src/components/iconify';

// Los tonos de una medalla no son colores del tema: no cambian con él
const METAL: Record<Level, [light: string, main: string, dark: string]> = {
  bronze: ['#F3C6A0', '#C27B48', '#7A4522'],
  silver: ['#F1F5F9', '#A3B1C2', '#566476'],
  gold: ['#FFE9A8', '#F2B01E', '#9A6200'],
};

type Props = { icon: IconifyName; level: Level | null; size?: number; sx?: SxProps<Theme> };

/** Medalla con el metal del nivel. Sin nivel, apagada. */
export function Medal({ icon, level, size = 72, sx }: Props) {
  const metal = level && METAL[level];
  return (
    <Box
      aria-hidden
      sx={[
        (theme) => ({
          width: size,
          height: size,
          flexShrink: 0,
          display: 'flex',
          borderRadius: '50%',
          alignItems: 'center',
          justifyContent: 'center',
          ...(metal
            ? {
                color: metal[2],
                background: `linear-gradient(135deg, ${metal[0]}, ${metal[1]})`,
                border: `${Math.max(2, Math.round(size / 18))}px solid ${metal[1]}`,
                boxShadow: `inset 0 0 0 ${Math.max(1, Math.round(size / 24))}px ${metal[0]}, ${theme.vars.customShadows.z8}`,
              }
            : { color: 'text.disabled', bgcolor: 'background.neutral', border: `2px dashed ${theme.vars.palette.divider}` }),
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Iconify icon={icon} width={size * 0.48} />
    </Box>
  );
}
