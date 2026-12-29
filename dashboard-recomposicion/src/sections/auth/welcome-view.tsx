'use client';

import type { Role } from 'src/lib/roles';
import type { User } from 'src/auth/session';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import Box from '@mui/material/Box';
import Radio from '@mui/material/Radio';
import Button from '@mui/material/Button';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/global-config';
import { ROLES, PRO_ROLES } from 'src/lib/roles';
import { AuthSplitLayout } from 'src/layouts/auth-split';
import { ComingSoonIllustration } from 'src/assets/illustrations';

import { SplashScreen } from 'src/components/loading-screen';

import { setRole, signOut, useSession } from 'src/auth/session';

// ----------------------------------------------------------------------

/** Primer paso tras crear la cuenta. También sirve para cambiar de perfil después. */
export function WelcomeView() {
  const router = useRouter();
  const { user } = useSession();
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    if (user === null) router.replace(paths.login);
  }, [user, router]);

  if (!user) return <SplashScreen />;
  return (
    <AuthSplitLayout>
      {user.role === 'client' && !changing ? (
        <ClientSoon name={user.name} onChange={() => setChanging(true)} />
      ) : (
        <RoleForm key={user.user} user={user} onSaved={(role) => (role === 'client' ? setChanging(false) : router.replace(paths.dashboard.root))} />
      )}
    </AuthSplitLayout>
  );
}

// ----------------------------------------------------------------------

function RoleForm({ user, onSaved }: { user: User; onSaved: (role: Role) => void }) {
  const router = useRouter();
  const [value, setValue] = useState<Role | null>(user.role);
  const isPro = !!user.role && PRO_ROLES.includes(user.role);
  // Quien ya lleva clientes no se cambia a cliente
  const options = isPro ? PRO_ROLES : (Object.keys(ROLES) as Role[]);

  return (
    <Box
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value) return;
        setRole(user.user, value);
        onSaved(value);
      }}
    >
      <Box sx={{ mb: 4, textAlign: { xs: 'center', md: 'left' } }}>
        <Typography id="role-title" variant="h5" component="h1">{isPro ? 'Cambia tu perfil' : `Hola, ${user.name}. ¿Cuál es tu perfil?`}</Typography>
        <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
          {isPro ? 'Lo que dejes de ver no se borra: vuelve si cambias otra vez.' : 'Así solo verás lo que vas a usar. Podrás cambiarlo cuando quieras.'}
        </Typography>
      </Box>

      <RadioGroup aria-labelledby="role-title" value={value ?? ''} onChange={(e) => setValue(e.target.value as Role)} sx={{ gap: 2 }}>
        {options.map((role) => {
          const { label, description, icon } = ROLES[role];
          return (
            <FormControlLabel
              key={role}
              value={role}
              labelPlacement="start"
              control={<Radio slotProps={{ input: { 'aria-label': label, 'aria-describedby': `role-${role}` } }} />}
              label={
                <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                  <Box component="img" alt="" src={`${CONFIG.assetsDir}/assets/icons/glass/${icon}.svg`} sx={{ width: 40, height: 40, flexShrink: 0 }} />
                  <div>
                    <Typography variant="subtitle2">{label}</Typography>
                    <Typography id={`role-${role}`} variant="body2" sx={{ mt: 0.25, color: 'text.secondary' }}>{description}</Typography>
                  </div>
                </Box>
              }
              slotProps={{ typography: { component: 'div', sx: { flexGrow: 1 } } }}
              sx={(theme) => ({
                m: 0,
                p: 2,
                pr: 1,
                borderRadius: 1.5,
                border: `solid 1px ${theme.vars.palette.divider}`,
                '&:hover': { bgcolor: 'action.hover' },
                ...(value === role && { borderColor: 'text.primary', bgcolor: 'action.selected' }),
              })}
            />
          );
        })}
      </RadioGroup>

      <Button fullWidth color="inherit" size="large" type="submit" variant="contained" disabled={!value} sx={{ mt: 4 }}>{isPro ? 'Guardar' : 'Continuar'}</Button>
      <Button fullWidth color="inherit" size="large" onClick={() => (isPro ? router.push(paths.dashboard.root) : signOut())} sx={{ mt: 1 }}>{isPro ? 'Cancelar' : 'Cerrar sesión'}</Button>
    </Box>
  );
}

/** Sin servidor, el cliente no puede recibir lo que le prepara su profesional desde otro equipo */
function ClientSoon({ name, onChange }: { name: string; onChange: () => void }) {
  return (
    <Box sx={{ textAlign: 'center' }}>
      <ComingSoonIllustration hideBackground sx={{ mb: 4, width: 240, mx: 'auto' }} />
      <Typography variant="h5" component="h1">{name}, tu espacio está en camino</Typography>
      <Typography variant="body2" sx={{ mt: 1.5, mb: 4, color: 'text.secondary' }}>
        Aquí verás el menú, la rutina y el progreso que te prepare tu profesional. Aún no está disponible.
      </Typography>
      <Button fullWidth color="inherit" size="large" variant="outlined" onClick={onChange}>Me he equivocado de perfil</Button>
      <Button fullWidth color="inherit" size="large" onClick={signOut} sx={{ mt: 1 }}>Cerrar sesión</Button>
    </Box>
  );
}
