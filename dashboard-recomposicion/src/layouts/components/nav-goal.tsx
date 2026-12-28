import { m } from 'framer-motion';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { num } from 'src/lib/format';
import { CONFIG } from 'src/global-config';
import { useProgress } from 'src/store/progress-context';

// ----------------------------------------------------------------------

/** Tarjeta de la barra lateral de Minimals (UpgradeBlock) con el objetivo. */
export function NavGoal() {
  const { state, latest } = useProgress();
  const missing = latest.lean === null ? null : Math.max(0, state.profile.goalLeanMin - latest.lean);

  return (
    <Box sx={{ px: 2, py: 5 }}>
      <Box
        sx={(theme) => ({
          ...theme.mixins.bgGradient({
            images: [
              `linear-gradient(135deg, ${varAlpha(theme.vars.palette.error.lightChannel, 0.92)}, ${varAlpha(theme.vars.palette.secondary.darkChannel, 0.92)})`,
              `url(${CONFIG.assetsDir}/assets/background/background-7.webp)`,
            ],
          }),
          px: 3,
          py: 4,
          borderRadius: 2,
          position: 'relative',
        })}
      >
        <Box
          sx={(theme) => ({
            inset: 0,
            borderRadius: 2,
            position: 'absolute',
            border: `solid 3px ${varAlpha(theme.vars.palette.common.whiteChannel, 0.16)}`,
          })}
        />
        <Box
          component={m.img}
          animate={{ y: [12, -12, 12] }}
          transition={{ duration: 8, ease: 'linear', repeat: Infinity }}
          alt=""
          src={`${CONFIG.assetsDir}/assets/illustrations/illustration-rocket-small.webp`}
          sx={{ right: 0, width: 112, height: 112, position: 'absolute' }}
        />
        <Box sx={{ display: 'flex', color: 'common.white', position: 'relative', flexDirection: 'column', alignItems: 'flex-start' }}>
          <Box component="span" sx={{ typography: 'h5' }}>
            {missing === null ? `${num(state.profile.goalLeanMin)} kg` : `Faltan ${num(missing, 1)} kg`}
          </Box>
          <Box component="span" sx={{ mb: 2, mt: 0.5, typography: 'subtitle2' }}>
            para {num(state.profile.goalLeanMin)} kg de magra
          </Box>
          <Button component={RouterLink} href={paths.dashboard.goal} variant="contained" size="small" color="warning">
            Ver fases
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
