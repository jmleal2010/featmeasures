export const num = (value: number, decimals = 0) =>
  value.toLocaleString('es-ES', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: 'always' as unknown as boolean,
  });

export const signed = (value: number, decimals = 1) => {
  const rounded = Number(value.toFixed(decimals));
  return `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${num(Math.abs(rounded), decimals)}`;
};

export const toISO = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const parseISO = (iso: string) => new Date(`${iso}T12:00:00`);

export const addDays = (iso: string, days: number) => {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISO(date);
};

export const daysBetween = (from: string, to: string) =>
  Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86400000);

export const fDate = (iso: string) =>
  parseISO(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

export const fMonth = (iso: string) =>
  parseISO(iso).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

export const nextMonday = (iso: string) => addDays(iso, ((8 - parseISO(iso).getDay()) % 7) || 7);
