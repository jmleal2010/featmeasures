'use client';

// JwtSignInView de Minimals, con el usuario local.

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useBoolean } from 'minimal-shared/hooks';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { paths } from 'src/routes/paths';

import { AuthSplitLayout } from 'src/layouts/auth-split';

import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';

import { useSession } from 'src/auth/session';

// ----------------------------------------------------------------------

const schema = z.object({
  user: z.string().min(1, 'Escribe tu usuario'),
  password: z.string().min(1, 'Escribe tu contraseña'),
});

export function LoginView() {
  const router = useRouter();
  const { user, signIn } = useSession();
  const showPassword = useBoolean();
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) router.replace(paths.dashboard.root);
  }, [user, router]);

  const methods = useForm({ resolver: zodResolver(schema), defaultValues: { user: '', password: '' } });
  const onSubmit = methods.handleSubmit((data) => {
    setError(signIn(data.user, data.password) ? '' : 'El usuario o la contraseña no son correctos.');
  });

  return (
    <AuthSplitLayout>
      <Typography variant="h5" component="h1" sx={{ mb: 5, textAlign: { xs: 'center', md: 'left' } }}>
        Entra en FitMeasures
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      <Form methods={methods} onSubmit={onSubmit}>
        <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.Text name="user" label="Usuario" slotProps={{ inputLabel: { shrink: true }, htmlInput: { autoComplete: 'username', autoCapitalize: 'none' } }} />
          <Field.Text
            name="password"
            label="Contraseña"
            type={showPassword.value ? 'text' : 'password'}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { autoComplete: 'current-password' },
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={showPassword.onToggle} edge="end" aria-label={showPassword.value ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                      <Iconify icon={showPassword.value ? 'solar:eye-bold' : 'solar:eye-closed-bold'} />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          <Button fullWidth color="inherit" size="large" type="submit" variant="contained">Entrar</Button>
        </Box>
      </Form>
    </AuthSplitLayout>
  );
}
