'use client';

// JwtSignInView de Minimals, con las cuentas de este navegador.

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { AuthSplitLayout } from 'src/layouts/auth-split';

import { Form, Field } from 'src/components/hook-form';

import { signIn, useSession } from 'src/auth/session';

import { PasswordField } from './password-field';

// ----------------------------------------------------------------------

const schema = z.object({
  user: z.string().min(1, 'Escribe tu correo o tu usuario'),
  password: z.string().min(1, 'Escribe tu contraseña'),
});

export function LoginView() {
  const router = useRouter();
  const { user } = useSession();
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) router.replace(paths.dashboard.root);
  }, [user, router]);

  const methods = useForm({ resolver: zodResolver(schema), defaultValues: { user: '', password: '' } });
  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      setError((await signIn(data.user, data.password)) ? '' : 'El usuario o la contraseña no son correctos.');
    } catch {
      setError('No he podido comprobar la contraseña en este navegador.');
    }
  });

  return (
    <AuthSplitLayout>
      <Box sx={{ mb: 5, textAlign: { xs: 'center', md: 'left' } }}>
        <Typography variant="h5" component="h1">Entra en FitMeasures</Typography>
        <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
          ¿Aún no tienes cuenta? <Link component={RouterLink} href={paths.signUp} variant="subtitle2">Créala</Link>
        </Typography>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      <Form methods={methods} onSubmit={onSubmit}>
        <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.Text name="user" label="Correo o usuario" slotProps={{ inputLabel: { shrink: true }, htmlInput: { autoComplete: 'username', autoCapitalize: 'none' } }} />
          <PasswordField autoComplete="current-password" />
          <Button fullWidth color="inherit" size="large" type="submit" variant="contained" loading={methods.formState.isSubmitting}>Entrar</Button>
        </Box>
      </Form>
    </AuthSplitLayout>
  );
}
