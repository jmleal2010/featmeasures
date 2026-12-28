export type ICalendarDate = string | number;

export type ICalendarRange = {
  start: ICalendarDate;
  end: ICalendarDate;
  allDay: boolean;
} | null;

export type ListView = 'list' | 'listDay' | 'listWeek' | 'listMonth' | 'listYear';
export type DayGridView = 'dayGrid' | 'dayGridDay' | 'dayGridWeek' | 'dayGridMonth' | 'dayGridYear';
export type TimeGridView = 'timeGrid' | 'timeGridDay' | 'timeGridWeek';
export type ICalendarView = ListView | DayGridView | TimeGridView;
