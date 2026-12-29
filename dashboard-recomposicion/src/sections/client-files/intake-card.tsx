'use client';

import type { Client } from 'src/types/coach';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Accordion from '@mui/material/Accordion';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';

import { fDate } from 'src/lib/format';
import { SECTIONS } from 'src/lib/intake';
import { useCoach } from 'src/store/coach-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

/** Lo que respondió en el cuestionario inicial. No sale nada si no lo hay. */
export function IntakeCard({ client }: { client: Client }) {
  const { updateClient } = useCoach();
  const [deleting, setDeleting] = useState(false);
  const { intake } = client;
  if (!intake) return null;

  const sections = SECTIONS.map((s) => ({ ...s, questions: s.questions.filter((q) => intake.answers[q.key]) })).filter((s) => s.questions.length);

  const handleDelete = () => {
    updateClient(client.id, ({ intake: _, ...rest }) => rest);
    setDeleting(false);
    toast.success('Respuestas borradas');
  };

  return (
    <Card>
      <CardHeader
        title="Cuestionario inicial"
        subheader={intake.date ? `Respondido el ${fDate(intake.date)}` : 'Lo que respondió antes de empezar'}
        action={
          <Tooltip title="Borrar respuestas">
            <IconButton aria-label="Borrar respuestas del cuestionario" onClick={() => setDeleting(true)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
          </Tooltip>
        }
        sx={{ mb: 1 }}
      />
      <Box sx={{ px: 3, pb: 1 }}>
      {sections.map((section) => (
        <Accordion key={section.title} disableGutters slotProps={{ transition: { unmountOnExit: true } }}>
          <AccordionSummary expandIcon={<Iconify icon="eva:arrow-ios-downward-fill" />}>
            <Typography variant="subtitle2">{section.title}</Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ pb: 3 }}>
            <Stack spacing={2}>
              {section.questions.map((q) => (
                <div key={q.key}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>{q.label}</Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{intake.answers[q.key]}</Typography>
                </div>
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      ))}
      </Box>
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title="Borrar respuestas"
        content={`Se borrarán las respuestas del cuestionario de ${client.name}. Sus datos, sus medidas y el archivo se quedan como están.`}
        action={<Button variant="contained" color="error" onClick={handleDelete}>Borrar</Button>}
      />
    </Card>
  );
}
