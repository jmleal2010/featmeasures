import dynamic from 'next/dynamic';

import Skeleton from '@mui/material/Skeleton';

import { RHFRating } from './rhf-rating';
import { RHFSlider } from './rhf-slider';
import { RHFTextField } from './rhf-text-field';
import { RHFRadioGroup } from './rhf-radio-group';
import { RHFNumberInput } from './rhf-number-input';
import { RHFAutocomplete } from './rhf-autocomplete';
import { RHFSwitch, RHFMultiSwitch } from './rhf-switch';
import { RHFSelect, RHFMultiSelect } from './rhf-select';
import { RHFCheckbox, RHFMultiCheckbox } from './rhf-checkbox';

// ----------------------------------------------------------------------

// Los selectores de fecha pesan mucho y solo salen en ventanas: se descargan al abrirlas
const loading = () => <Skeleton variant="rounded" height={56} />;
const RHFDatePicker = dynamic(() => import('./rhf-date-picker').then((m) => m.RHFDatePicker), { loading });
const RHFTimePicker = dynamic(() => import('./rhf-date-picker').then((m) => m.RHFTimePicker), { loading });
const RHFDateTimePicker = dynamic(() => import('./rhf-date-picker').then((m) => m.RHFDateTimePicker), { loading });

// ----------------------------------------------------------------------

export const Field = {
  Select: RHFSelect,
  Switch: RHFSwitch,
  Slider: RHFSlider,
  Rating: RHFRating,
  Text: RHFTextField,
  NumberInput: RHFNumberInput,
  Checkbox: RHFCheckbox,
  RadioGroup: RHFRadioGroup,
  MultiSelect: RHFMultiSelect,
  MultiSwitch: RHFMultiSwitch,
  Autocomplete: RHFAutocomplete,
  MultiCheckbox: RHFMultiCheckbox,
  // Pickers
  DatePicker: RHFDatePicker,
  TimePicker: RHFTimePicker,
  DateTimePicker: RHFDateTimePicker,
};
