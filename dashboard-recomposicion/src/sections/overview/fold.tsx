'use client';

import Accordion from '@mui/material/Accordion';
import { useTheme } from '@mui/material/styles';
import { cardClasses } from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { cardHeaderClasses } from '@mui/material/CardHeader';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';

type Props = { title: string; detail?: string; /** También en escritorio: lo que se consulta de vez en cuando */ always?: boolean; children: React.ReactNode };

/** En móvil deja la tarjeta plegada, con lo esencial a la vista. En escritorio sale tal cual, salvo con `always`. */
export function Fold({ title, detail, always, children }: Props) {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
  if (!mobile && !always) return children;
  return (
    <Accordion
      disableGutters
      slotProps={{ transition: { unmountOnExit: true } }}
      sx={{ borderRadius: 2, overflow: 'hidden', boxShadow: theme.vars.customShadows.card, bgcolor: 'background.paper', '&::before': { display: 'none' } }}
    >
      <AccordionSummary sx={{ '&&&': { pl: 3, pr: 2 } }}>
        <Typography component="span" variant="subtitle1" sx={{ flexGrow: 1 }}>{title}</Typography>
        {detail && <Typography component="span" variant="body2" sx={{ mr: 1, color: 'text.secondary' }}>{detail}</Typography>}
      </AccordionSummary>
      {/* El título ya está en la cabecera: la tarjeta no lo repite */}
      <AccordionDetails sx={{ p: 0, [`& .${cardClasses.root}`]: { boxShadow: 'none' }, [`& .${cardHeaderClasses.title}`]: { display: 'none' } }}>
        {children}
      </AccordionDetails>
    </Accordion>
  );
}
