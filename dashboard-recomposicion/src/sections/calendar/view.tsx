'use client';

// CalendarView de Minimals: el color de cada cita es el de la suscripción del cliente.

import type { EventDropArg } from '@fullcalendar/core';
import type { EventResizeDoneArg } from '@fullcalendar/interaction';
import type { EventDraft } from './event-dialog';

import dayjs from 'dayjs';
import { useMemo } from 'react';
import Calendar from '@fullcalendar/react';
import listPlugin from '@fullcalendar/list';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import esLocale from '@fullcalendar/core/locales/es';
import interactionPlugin from '@fullcalendar/interaction';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';

import { useCoach } from 'src/store/coach-context';
import { NO_PLAN, planColor, eventWhen } from 'src/lib/coach';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { Page } from '../common/ui';
import { CalendarRoot } from './styles';
import { EventDialog } from './event-dialog';
import { useCalendar } from './use-calendar';
import { CalendarToolbar } from './calendar-toolbar';

// ----------------------------------------------------------------------

export function CalendarView() {
  const theme = useTheme();
  const { state, update } = useCoach();
  const { calendarRef, view, title, openForm, selectedRange, selectedEventId, ...calendar } = useCalendar();

  const events = useMemo(
    () =>
      state.events.map((event) => {
        const own = planColor(state, state.clients.find((c) => c.id === event.clientId));
        const color = own ? theme.palette[own].main : theme.palette.grey[600];
        return { id: event.id, title: event.title, start: event.start, end: event.end, allDay: event.allDay, color, textColor: color };
      }),
    [state, theme]
  );

  const handleMove = ({ event }: EventDropArg | EventResizeDoneArg) => {
    const format = event.allDay ? 'YYYY-MM-DD' : 'YYYY-MM-DDTHH:mm:ss';
    const change = {
      allDay: event.allDay,
      start: dayjs(event.start).format(format),
      end: event.end ? dayjs(event.end).format(format) : undefined,
    };
    update((prev) => ({ ...prev, events: prev.events.map((e) => (e.id === event.id ? { ...e, ...change } : e)) }));
    toast.success(`Cita movida al ${eventWhen(change)}`);
  };

  const rangeDraft = (): EventDraft | undefined => {
    if (!selectedRange) return undefined;
    const start = String(selectedRange.start);
    // Al pulsar un día en la vista de mes se propone una cita con hora
    const oneDay = selectedRange.allDay && dayjs(selectedRange.end).diff(start, 'day') === 1;
    return oneDay ? { start: `${start}T10:00:00` } : { start, end: String(selectedRange.end), allDay: selectedRange.allDay };
  };
  const current = selectedEventId ? state.events.find((e) => e.id === selectedEventId) : rangeDraft();
  const flex = { flex: '1 1 auto', display: 'flex', flexDirection: 'column' } as const;

  return (
    <Page
      title="Calendario"
      description="Arrastra una cita para cambiarla de día o de hora. Pulsa un hueco para crear una nueva."
      action={
        <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={calendar.onOpenForm}>Nueva cita</Button>
      }
    >
      <Box sx={{ gap: 1, mb: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        {state.plans.map((p) => <Label key={p.id} color={p.color}>{p.name}</Label>)}
        <Label>{NO_PLAN}</Label>
      </Box>

      <Card sx={{ ...flex, minHeight: '60vh' }}>
        <CalendarRoot sx={flex}>
          <CalendarToolbar
            view={view}
            title={title}
            onChangeView={calendar.onChangeView}
            onDateNavigation={calendar.onDateNavigation}
            viewOptions={[
              { value: 'dayGridMonth', label: 'Mes', icon: 'mingcute:calendar-month-line' },
              { value: 'timeGridWeek', label: 'Semana', icon: 'mingcute:calendar-week-line' },
              { value: 'timeGridDay', label: 'Día', icon: 'mingcute:calendar-day-line' },
              { value: 'listWeek', label: 'Agenda', icon: 'custom:calendar-agenda-outline' },
            ]}
          />
          <Calendar
            weekends
            editable
            selectable
            allDayMaintainDuration
            eventResizableFromStart
            locale={esLocale}
            firstDay={1}
            aspectRatio={3}
            dayMaxEvents={3}
            eventMaxStack={2}
            rerenderDelay={10}
            headerToolbar={false}
            eventDisplay="block"
            scrollTime="08:00:00"
            ref={calendarRef}
            initialView={view}
            events={events}
            select={calendar.onSelectRange}
            eventClick={calendar.onClickEvent}
            eventDrop={handleMove}
            eventResize={handleMove}
            businessHours={{ daysOfWeek: [1, 2, 3, 4, 5] }}
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          />
        </CalendarRoot>
      </Card>

      <EventDialog open={openForm} event={current} onClose={calendar.onCloseForm} />
    </Page>
  );
}
