'use client';

// AnalyticsOrderTimeline de Minimals, con el recorrido del cliente. Los cobros no salen aquí.

import type { ClientPhoto } from 'src/types/coach';
import type { Measurement } from 'src/types/progress';

import { useMemo } from 'react';

import Box from '@mui/material/Box';
import Timeline from '@mui/lab/Timeline';
import TimelineDot from '@mui/lab/TimelineDot';
import Typography from '@mui/material/Typography';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import TimelineConnector from '@mui/lab/TimelineConnector';
import TimelineItem, { timelineItemClasses } from '@mui/lab/TimelineItem';

import { todayISO } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { extraText } from 'src/lib/extra-measures';
import { num, fDate, signed } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';
import { awardTitle, clientAwards } from 'src/lib/badges';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAccess } from 'src/auth/session';

import { PhotoThumb } from './photos';
import { MeasurementActions } from '../common/measurement-actions';

// ----------------------------------------------------------------------

// El orden es también el de los sucesos de un mismo día
const KINDS = {
  start: { icon: 'solar:flag-bold', color: 'success' },
  log: { icon: 'solar:pen-bold', color: 'grey' },
  measurement: { icon: 'solar:user-id-bold', color: 'primary' },
  photo: { icon: 'solar:gallery-wide-bold', color: 'secondary' },
  event: { icon: 'solar:calendar-date-bold', color: 'info' },
  badge: { icon: 'solar:medal-ribbon-star-bold', color: 'warning' },
} as const;
const ORDER = Object.keys(KINDS);

type Item = { day: string; time: string; kind: keyof typeof KINDS; title: string; detail?: string; change?: string; photos?: ClientPhoto[]; measurement?: Measurement };

/** Línea de tiempo desde el primer día. `limit` deja solo lo último. */
export function ClientTimeline({ limit }: { limit?: number }) {
  const { state } = useCoach();
  const { client, history } = useProgress();
  const { food } = useAccess();

  const items = useMemo(() => {
    const today = todayISO();
    const list: Item[] = client.log.map((l) => ({
      day: l.date.slice(0, 10),
      time: l.date,
      kind: l.text === 'Alta como cliente' ? 'start' : 'log',
      title: l.text === 'Alta como cliente' ? 'Empieza como cliente' : l.text,
    }));
    history.forEach(({ fat, lean, ...m }, i) =>
      list.push({
        day: m.date,
        time: '',
        kind: 'measurement',
        title: `${i ? 'Medición' : 'Primera medición'}: ${num(m.weight, 1)} kg`,
        detail: [`${num(m.waist, 1)} cm de cintura`, fat !== null && `${num(fat, 1)} % de grasa`, i > 0 && m.notes].filter(Boolean).join(' · '),
        change: i ? `${signed(m.weight - history[i - 1].weight)} kg` : undefined,
        measurement: m,
      })
    );
    [...new Set(client.photos.map((p) => p.date))].forEach((day) => {
      const photos = client.photos.filter((p) => p.date === day);
      list.push({ day, time: '', kind: 'photo', title: photos.length === 1 ? 'Foto de progreso' : `${photos.length} fotos de progreso`, photos });
    });
    state.events
      .filter((e) => e.clientId === client.id && e.start.slice(0, 10) < today)
      .forEach((e) => list.push({ day: e.start.slice(0, 10), time: e.start, kind: 'event', title: e.title, detail: e.notes || undefined }));
    clientAwards(client, food).forEach(({ badge, level, date }) =>
      list.push({ day: date, time: '', kind: 'badge', title: `Insignia: ${awardTitle({ badge, level })}` })
    );
    return list.sort((a, b) => a.day.localeCompare(b.day) || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.time.localeCompare(b.time));
  }, [client, history, state.events, food]);

  const visible = limit ? items.slice(-limit) : items;

  return (
    <Timeline sx={{ m: 0, p: 0, [`& .${timelineItemClasses.root}:before`]: { flex: 0, padding: 0 } }}>
      {visible.map((item, i) => (
        <TimelineItem key={i}>
          <TimelineSeparator>
            <TimelineDot color={KINDS[item.kind].color} sx={{ p: 0.75 }}><Iconify icon={KINDS[item.kind].icon} width={16} /></TimelineDot>
            {i < visible.length - 1 && <TimelineConnector />}
          </TimelineSeparator>
          <TimelineContent sx={{ pb: 3, gap: 1, minWidth: 0, display: 'flex', alignItems: 'flex-start' }}>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>{fDate(item.day)}</Typography>
            <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
              <Typography variant="subtitle2">{item.title}</Typography>
              {item.change && <Label color="info">{item.change}</Label>}
            </Box>
            {item.detail && <Typography variant="body2" sx={{ color: 'text.secondary' }}>{item.detail}</Typography>}
            {!limit && item.measurement?.extra && <Typography variant="body2" sx={{ color: 'text.secondary' }}>{extraText(item.measurement.extra)}</Typography>}
            {item.photos && (
              <Box sx={{ mt: 1, gap: 1, display: 'flex', flexWrap: 'wrap' }}>
                {item.photos.map((p) => <PhotoThumb key={p.id} photo={p} size="72px" />)}
              </Box>
            )}
            </Box>
            {!limit && item.measurement && <MeasurementActions measurement={item.measurement} />}
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
