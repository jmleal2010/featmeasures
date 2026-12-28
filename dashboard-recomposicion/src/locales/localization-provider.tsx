'use client';

import 'dayjs/locale/es';

import dayjs from 'dayjs';

import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider as Provider } from '@mui/x-date-pickers/LocalizationProvider';

dayjs.locale('es');

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider dateAdapter={AdapterDayjs} adapterLocale="es">
      {children}
    </Provider>
  );
}
