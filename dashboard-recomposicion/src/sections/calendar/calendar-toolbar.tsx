import type { ICalendarView } from 'src/types/calendar';
import type { UseCalendarReturn } from './use-calendar';
import type { IconifyName } from 'src/components/iconify';

import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import MenuList from '@mui/material/MenuList';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { Iconify } from 'src/components/iconify';
import { CustomPopover } from 'src/components/custom-popover';

// ----------------------------------------------------------------------

type CalendarToolbarProps = Partial<UseCalendarReturn> & {
  viewOptions: {
    label: string;
    value: ICalendarView;
    icon: IconifyName;
  }[];
};

export function CalendarToolbar({
  view,
  title,
  viewOptions,
  onChangeView,
  onDateNavigation,
}: CalendarToolbarProps) {
  const mobileActions = usePopover();

  const selectedView = viewOptions.find((option) => option.value === view) ?? viewOptions[0];

  const renderDesktopMenuItems = () => (
    <ToggleButtonGroup
      exclusive
      size="small"
      aria-label="Vista del calendario"
      value={view}
      onChange={(
        event: React.MouseEvent<HTMLElement>,
        newAlignment: UseCalendarReturn['view'] | null
      ) => {
        if (newAlignment !== null) {
          onChangeView?.(newAlignment);
        }
      }}
      sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
    >
      {viewOptions.map((option) => (
        <Tooltip key={option.value} title={option.label}>
          <ToggleButton value={option.value} aria-label={`Vista ${option.label}`}>
            <Iconify icon={option.icon} />
          </ToggleButton>
        </Tooltip>
      ))}
    </ToggleButtonGroup>
  );

  const renderMobileMenuItems = () => (
    <>
      <Button
        size="small"
        color="inherit"
        onClick={mobileActions.onOpen}
        aria-label="Cambiar vista"
        sx={{ minWidth: 'auto', display: { sm: 'none' } }}
      >
        <Iconify icon={selectedView.icon} sx={{ mr: 0.5 }} />
        <Iconify icon="eva:arrow-ios-downward-fill" width={18} />
      </Button>

      <CustomPopover
        open={mobileActions.open}
        anchorEl={mobileActions.anchorEl}
        onClose={mobileActions.onClose}
        slotProps={{ arrow: { placement: 'top-left' } }}
      >
        <MenuList>
          {viewOptions.map((option) => (
            <MenuItem
              key={option.value}
              selected={option.value === view}
              onClick={() => {
                mobileActions.onClose();
                onChangeView?.(option.value);
              }}
            >
              <Iconify icon={option.icon} />
              {option.label}
            </MenuItem>
          ))}
        </MenuList>
      </CustomPopover>
    </>
  );

  const renderDateNavigation = () => (
    <Box
      sx={{
        gap: { sm: 1 },
        display: 'flex',
        flex: '1 1 auto',
        textAlign: 'center',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <IconButton aria-label="Anterior" onClick={() => onDateNavigation?.('prev')}>
        <Iconify icon="eva:arrow-ios-back-fill" />
      </IconButton>

      <Box sx={{ typography: { xs: 'subtitle2', sm: 'h6' }, '&::first-letter': { textTransform: 'uppercase' } }}>{title}</Box>

      <IconButton aria-label="Siguiente" onClick={() => onDateNavigation?.('next')}>
        <Iconify icon="eva:arrow-ios-forward-fill" />
      </IconButton>
    </Box>
  );

  const renderToday = () => (
    <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
      <Button
        size="small"
        color="error"
        variant="contained"
        onClick={() => onDateNavigation?.('today')}
      >
        Hoy
      </Button>

    </Box>
  );

  return (
    <Box
      sx={{ pr: 2, pl: 2.5, py: 2.5, display: 'flex', alignItems: 'center', position: 'relative' }}
    >
      {renderDesktopMenuItems()}
      {renderMobileMenuItems()}
      {renderDateNavigation()}
      {renderToday()}
    </Box>
  );
}
