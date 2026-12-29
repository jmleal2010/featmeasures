'use client';

// JwtSignUpView de Minimals, con las cuentas de este navegador.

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

import { signUp, useSession } from 'src/auth/session';

import { PasswordField } from './password-field';

// ----------------------------------------------------------------------

const schema = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre').max(80, 'Es demasiado largo'),
  email: z.string().trim().pipe(z.email('Escribe un correo válido')),
  password: z.string().min(8, 'Usa al menos 8 caracteres'),
});

export function SignUpView() {
  const router = useRouter();
  const { user } = useSession();
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) router.replace(user.role ? paths.dashboard.root : paths.welcome);
  }, [user, router]);

  const methods = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', password: '' } });
  const onSubmit = methods.handleSubmit(async ({ name, email, password }) => {
    try {
      setError((await signUp(name, email, password)) ? '' : 'Ya hay una cuenta con ese correo.');
    } catch {
      setError('No he podido guardar la cuenta en este navegador.');
    }
  });

  return (
    <AuthSplitLayout>
      <Box sx={{ mb: 5, textAlign: { xs: 'center', md: 'left' } }}>
        <Typography variant="h5" component="h1">Crea tu cuenta</Typography>
        <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
          ¿Ya tienes una? <Link component={RouterLink} href={paths.login} variant="subtitle2">Entra</Link>
        </Typography>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      <Form methods={methods} onSubmit={onSubmit}>
        <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.Text name="name" label="Nombre" slotProps={{ inputLabel: { shrink: true }, htmlInput: { autoComplete: 'name' } }} />
          <Field.Text name="email" label="Correo" slotProps={{ inputLabel: { shrink: true }, htmlInput: { inputMode: 'email', autoComplete: 'username', autoCapitalize: 'none' } }} />
          <PasswordField autoComplete="new-password" helperText="Al menos 8 caracteres" />
          <Button fullWidth color="inherit" size="large" type="submit" variant="contained" loading={methods.formState.isSubmitting}>Crear cuenta</Button>
        </Box>
      </Form>
      <Typography variant="caption" component="p" sx={{ mt: 3, textAlign: 'center', color: 'text.secondary' }}>
        De momento la cuenta y sus datos se guardan solo en este navegador.
      </Typography>
    </AuthSplitLayout>
  );
}
