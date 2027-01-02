'use client';

import type { Theme } from '@mui/material/styles';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import Card, { cardClasses } from '@mui/material/Card';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { num, fDate } from 'src/lib/format';
import { restLabel } from 'src/lib/routine';
import { nextWeight } from 'src/lib/workouts';
import { PHASE_NAMES } from 'src/lib/projection';
import { workingSets } from 'src/lib/progression';
import { DashboardContent } from 'src/layouts/dashboard';
import { useProgress } from 'src/store/progress-context';
import { NO_PLAN, checkStatus, planProgress } from 'src/lib/coach';
import { SeoIllustration, BookingIllustration, MotivationIllustration } from 'src/assets/illustrations';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAccess } from 'src/auth/session';

import { Fold } from './fold';
import { PhotosCard } from '../history/photos';
import { BodyKpis } from '../progress/body-kpis';
import { HabitsCard } from '../habits/habits-card';
import { BadgesCard } from '../badges/badges-card';
import { useToday, TodayMealsCard } from './today';
import { nextLabel } from '../routine/next-weight';
import { ClientTimeline } from '../history/timeline';
import { WeightChart } from '../progress/weight-chart';
import { DecisionCard } from '../common/decision-card';
import { GoalRadial, MacroDonut } from '../common/widgets';
import { MeasurementDialog } from '../common/measurement-dialog';
import { AppointmentsCard } from '../dashboard/appointments-card';
import { RadialsWidget, SummaryWidget } from '../dashboard/widgets';

// ----------------------------------------------------------------------

/** En móvil, las tarjetas de arriba van sin dibujo para que quepan dos por fila */
const COMPACT = (theme: Theme) => ({
  [theme.breakpoints.down('md')]: {
    [`& .${cardClasses.root}`]: { p: 2 },
    [`& .${cardClasses.root} > :last-child`]: { display: 'none' },
    [`& .${cardClasses.root} > :first-of-type > :nth-of-type(2)`]: { my: 0.5, typography: 'h5' },
  },
});

/** Panel de un cliente: el mismo esquema que el panel general, con sus datos */
export function OverviewView() {
  const { client, state, latest, target } = useProgress();
  const { started, rest, meals, macros, done, trains, session } = useToday();
  const links = paths.client(client.id);
  const { food, training } = useAccess();
  const [open, setOpen] = useState(false);

  const check = checkStatus(client);
  const progress = planProgress(client);
  const { goalLeanMin, goalLeanMax } = state.profile;

  return (
    <DashboardContent maxWidth="xl">
      <Box sx={{ gap: 2, mb: { xs: 3, md: 5 }, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" component="h1">Resumen</Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            En {PHASE_NAMES[state.phase].toLowerCase()}{food && `, con ${num(target.average)} kcal de media`}. Hoy toca {training && session ? session.name : trains ? 'entrenar' : 'descanso'}.
          </Typography>
        </Box>
        {/* Lo que más se hace, sin buscarlo */}
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
          {food && <Button variant="outlined" color="inherit" component={RouterLink} href={links.plan} startIcon={<Iconify icon="solar:pen-bold" />}>Cambiar dieta</Button>}
          {training && <Button variant="outlined" color="inherit" component={RouterLink} href={links.routine} startIcon={<Iconify icon="solar:dumbbell-large-minimalistic-bold" />}>Ver rutina</Button>}
          <Button variant="outlined" color="inherit" component={RouterLink} href={food ? links.print : `${links.print}?rutina=1`} startIcon={<Iconify icon="solar:download-bold" />}>PDF</Button>
          <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setOpen(true)}>Nueva medición</Button>
        </Box>
      </Box>

      <Grid container spacing={{ xs: 2, md: 3 }}>
        <Grid size={{ xs: 6, md: 4 }} sx={COMPACT}>
          <SummaryWidget
            title="Plan contratado"
            value={client.plan?.name ?? NO_PLAN}
            detail={!client.plan || !progress ? 'Asígnale uno en Tarifas' : progress.finished ? `Terminó el ${fDate(progress.end)}` : `Semana ${progress.week} de ${client.plan.weeks}`}
            tone={progress?.finished ? 'warning' : undefined}
            icon={<BookingIllustration />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4 }} sx={COMPACT}>
          <SummaryWidget title="Próxima medición" value={fDate(check.date)} detail={check.label} tone={check.days < 0 ? 'error' : check.days <= 3 ? 'warning' : 'success'} icon={<SeoIllustration hideBackground sx={{ width: 120, height: 120 }} />} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }} sx={COMPACT}>
          <SummaryWidget
            {...(food
              ? { title: 'Comidas de hoy', value: started ? `${done.length} de ${meals.length}` : '—', detail: started ? `${num(macros.p)} g de proteína` : `Empieza el ${fDate(state.planStart)}` }
              : { title: 'Entreno de hoy', value: session?.name ?? (trains ? 'Sin sesión' : 'Descanso'), detail: session ? `${session.exercises.length} ejercicios` : 'Nada programado' })}
            icon={<MotivationIllustration hideBackground sx={{ width: 120, height: 120 }} />}
          />
        </Grid>

        <Grid size={12}><BodyKpis /></Grid>
        <Grid size={12}><DecisionCard /></Grid>

        <Grid size={{ xs: 12, md: 7, lg: 8 }}>
          <Stack spacing={{ xs: 2, md: 3 }}>
            <WeightChart />
            <Fold title="Avance de hoy y del plan">
            <RadialsWidget
              data={[
                ...(food ? [{ label: 'Comidas hechas hoy', value: started ? `${done.length} de ${meals.length}` : 'Sin empezar', percent: started ? (done.length / meals.length) * 100 : 0, color: 'primary' as const }] : []),
                { label: 'Plan completado', value: progress && client.plan ? `${progress.week} de ${client.plan.weeks} semanas` : NO_PLAN, percent: progress?.percent ?? 0, color: 'warning' },
              ]}
            />
            </Fold>
            {food && <Fold title={started ? 'Comidas de hoy' : `Primer día del menú: ${fDate(state.planStart)}`} detail={started ? `${done.length} de ${meals.length}` : undefined}><TodayMealsCard /></Fold>}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 5, lg: 4 }}>
          <Stack spacing={{ xs: 2, md: 3 }}>
            <Fold title="Objetivo de masa magra">
            <GoalRadial
              lean={latest.lean ?? 0}
              goals={[goalLeanMin, goalLeanMax]}
              action={<Button component={RouterLink} href={links.goal} size="small">Ver fases</Button>}
            />
            </Fold>
            <HabitsCard />
            <Fold title="Insignias"><BadgesCard /></Fold>
            <AppointmentsCard clientId={client.id} />
            {food && <Fold title="Macros del día"><MacroDonut title="Macros del día" subheader={rest ? 'Día de descanso' : 'Día de entrenamiento'} macros={macros} /></Fold>}
            {training && (
              <Fold title="Entrenamiento de hoy" detail={session ? undefined : trains ? 'Sin sesión' : 'Descanso'}>
              <Card>
                <CardHeader
                  title="Entrenamiento de hoy"
                  subheader={session ? session.name : trains ? 'Día de entreno' : 'Hoy descansa'}
                  action={<Button component={RouterLink} href={links.routine} size="small">Ver rutina</Button>}
                />
                <Stack component="ul" spacing={2} sx={{ p: 3, m: 0, listStyle: 'none' }}>
                  {session ? (
                    session.exercises.map((e) => (
                      <Box component="li" key={e.id} sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ width: 40, height: 40, flexShrink: 0, display: 'flex', borderRadius: 1.25, alignItems: 'center', color: 'primary.main', justifyContent: 'center', bgcolor: 'background.neutral' }}>
                          <Iconify icon="solar:dumbbell-large-minimalistic-bold" />
                        </Box>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="subtitle2">{e.name}</Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>{[e.muscle, e.rest !== undefined && `Descanso ${restLabel(e.rest)}`, nextLabel(nextWeight(state, e))].filter(Boolean).join(' · ')}</Typography>
                        </Box>
                        <Label color="info">{workingSets(e)} × {e.reps}</Label>
                      </Box>
                    ))
                  ) : (
                    <Typography component="li" variant="body2">{trains ? 'Su rutina no tiene sesión para hoy: tiene menos sesiones que días de entreno.' : 'Sin sesión programada para hoy.'}</Typography>
                  )}
                </Stack>
              </Card>
              </Fold>
            )}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Fold title="Historial">
          <Card>
            <CardHeader title="Historial" subheader="Lo último de su recorrido" action={<Button component={RouterLink} href={links.history} size="small">Ver todo</Button>} />
            <Box sx={{ p: 3 }}><ClientTimeline limit={6} /></Box>
          </Card>
          </Fold>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}><Fold title="Fotos de progreso"><PhotosCard limit={6} /></Fold></Grid>
      </Grid>
      <MeasurementDialog open={open} onClose={() => setOpen(false)} />
    </DashboardContent>
  );
}
