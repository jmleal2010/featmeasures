import { useBoolean } from 'minimal-shared/hooks';

import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { Field } from 'src/components/hook-form';
import { Iconify } from 'src/components/iconify';

type Props = { autoComplete: 'current-password' | 'new-password'; helperText?: string };

export function PasswordField({ autoComplete, helperText }: Props) {
  const showPassword = useBoolean();
  return (
    <Field.Text
      name="password"
      label="Contraseña"
      helperText={helperText}
      type={showPassword.value ? 'text' : 'password'}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: { autoComplete },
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
  );
}
