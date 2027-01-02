import type { BoxProps } from '@mui/material/Box';
import type { InputBaseProps } from '@mui/material/InputBase';
import type { ButtonBaseProps } from '@mui/material/ButtonBase';
import type { FormHelperTextProps } from '@mui/material/FormHelperText';

import { useId, useState } from 'react';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';

import { Iconify } from '../iconify';
import {
  HelperText,
  CaptionText,
  CenteredInput,
  CounterButton,
  InputContainer,
  NumberInputRoot,
} from './styles';

// ----------------------------------------------------------------------

type NumberInputSlotProps = {
  wrapper?: BoxProps;
  input?: InputBaseProps;
  button?: ButtonBaseProps;
  inputWrapper?: React.ComponentProps<typeof InputContainer>;
  captionText?: React.ComponentProps<typeof CaptionText>;
  helperText?: FormHelperTextProps;
};

export type NumberInputProps = Omit<React.ComponentProps<typeof NumberInputRoot>, 'onChange'> & {
  min?: number;
  max?: number;
  step?: number;
  error?: boolean;
  disabled?: boolean;
  /** Etiqueta accesible del campo y de sus botones */
  label?: string;
  value?: number | null;
  /** Valor de referencia: se ve atenuado y es el punto de partida de los botones */
  reference?: number;
  helperText?: React.ReactNode;
  captionText?: React.ReactNode;
  slotProps?: NumberInputSlotProps;
  onChange?: (event: unknown, value: number | null) => void;
};

const toText = (value?: number | null) => (value == null ? '' : String(value).replace('.', ','));
const toNumber = (text: string) => {
  const parsed = Number(text.trim().replace(',', '.'));
  return text.trim() === '' || Number.isNaN(parsed) ? null : parsed;
};

/**
 * NumberInput de Minimals, ampliado con decimales (coma o punto), paso y campo vacío.
 * El valor se limita a min/max con los botones; al escribir lo valida el formulario.
 */
export function NumberInput({
  sx,
  label,
  error,
  value,
  onChange,
  disabled,
  slotProps,
  helperText,
  captionText,
  min = 0,
  max = 9999,
  step = 1,
  reference,
  ...other
}: NumberInputProps) {
  const uniqueId = useId();
  const [text, setText] = useState<string | null>(null); // texto mientras se escribe

  const current = value ?? null;
  const decimals = (String(step).split('.')[1] ?? '').length;

  const handleStep = (event: unknown, direction: 1 | -1) => {
    const next = Number(((current ?? reference ?? min) + (current === null && reference === undefined ? 0 : direction * step)).toFixed(decimals));
    setText(null);
    onChange?.(event, Math.min(Math.max(next, min), max));
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value.replace('−', '-');
    if (!(min < 0 ? /^-?\d*[.,]?\d*$/ : /^\d*[.,]?\d*$/).test(next)) return;
    setText(next);
    onChange?.(event, toNumber(next));
  };

  return (
    <Box {...slotProps?.wrapper}>
      <NumberInputRoot
        sx={[
          (theme) => ({
            '--border-color': varAlpha(theme.vars.palette.grey['500Channel'], 0.2),
            '--vertical-divider-color': varAlpha(theme.vars.palette.grey['500Channel'], 0.2),
            '--input-background':
              !disabled && error
                ? varAlpha(theme.vars.palette.error.mainChannel, 0.08)
                : varAlpha(theme.vars.palette.grey['500Channel'], 0.08),
          }),
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
        {...other}
      >
        <CounterButton
          aria-label={`Bajar ${label ?? ''}`}
          disabled={disabled || (current !== null && current <= min)}
          onClick={(event) => handleStep(event, -1)}
          {...slotProps?.button}
        >
          <Iconify width={16} icon="mingcute:minimize-line" />
        </CounterButton>

        <InputContainer {...slotProps?.inputWrapper} sx={{ flex: '1 1 auto' }}>
          <CenteredInput
            fullWidth
            name={uniqueId}
            disabled={disabled}
            placeholder={toText(reference)}
            value={text ?? toText(current)}
            onChange={handleChange}
            onBlur={() => setText(null)}
            // El teclado decimal del iPhone no trae el signo menos
            inputProps={{ inputMode: min < 0 ? 'text' : 'decimal', 'aria-label': label, 'aria-invalid': !!error }}
            {...slotProps?.input}
          />
          {captionText && <CaptionText sx={error ? { color: 'text.primary' } : undefined} {...slotProps?.captionText}>{captionText}</CaptionText>}
        </InputContainer>

        <CounterButton
          aria-label={`Subir ${label ?? ''}`}
          disabled={disabled || (current !== null && current >= max)}
          onClick={(event) => handleStep(event, 1)}
          {...slotProps?.button}
        >
          <Iconify width={16} icon="mingcute:add-line" />
        </CounterButton>
      </NumberInputRoot>

      {helperText && (
        <HelperText error={error} {...slotProps?.helperText}>
          {helperText}
        </HelperText>
      )}
    </Box>
  );
}
