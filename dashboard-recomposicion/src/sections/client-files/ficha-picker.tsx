'use client';

import type { Intake } from 'src/types/coach';

import { useRef, useState } from 'react';

import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

import { fDate } from 'src/lib/format';
import { sameName } from 'src/lib/intake';
import { fichaFile, readIntake } from 'src/store/intake-reader';

import { FilePicker } from './file-picker';

/**
 * La ficha que se sube y, si es el cuestionario inicial, sus respuestas.
 * `onPerson` avisa cuando se sabe de quién son, o cuando se quita el archivo.
 */
export function useFicha({ clientName, onPerson }: { clientName?: string; onPerson?: (person: Intake | null) => void } = {}) {
  const [files, setFiles] = useState<File[]>([]);
  const [people, setPeople] = useState<Intake[]>([]);
  const [index, setIndex] = useState(-1);
  const [reading, setReading] = useState(false);
  const last = useRef(0);

  const choose = (list: Intake[], i: number) => {
    setIndex(i);
    onPerson?.(list[i] ?? null);
  };

  const pick = async (next: File[]) => {
    last.current += 1;
    const turn = last.current;
    setFiles(next);
    setPeople([]);
    choose([], -1);
    setReading(!!next.length);
    if (!next.length) return;
    const found = await readIntake(next[0]);
    // Mientras se leía se eligió otro archivo
    if (turn !== last.current) return;
    setReading(false);
    setPeople(found);
    const matches = found.flatMap((p, i) => (clientName && p.answers.name && sameName(p.answers.name, clientName) ? [i] : []));
    choose(found, found.length === 1 ? 0 : matches.length === 1 ? matches[0] : -1);
  };

  const person = people[index] ?? null;
  return {
    files,
    people,
    index,
    person,
    reading,
    pick,
    choose: (i: number) => choose(people, i),
    /** Falta saber de cuál de las personas del archivo es */
    undecided: people.length > 1 && !person,
    toStore: () => files.map((f) => fichaFile(f, people, person)),
  };
}

type Props = { ficha: ReturnType<typeof useFicha>; clientName?: string; title: string };

export function FichaPicker({ ficha, clientName, title }: Props) {
  const { files, people, person, index, reading } = ficha;
  const other = person?.answers.name && clientName && !sameName(person.answers.name, clientName) ? person.answers.name : null;
  return (
    <Stack spacing={2}>
      <FilePicker files={files} onChange={ficha.pick} title={title} />
      {people.length > 1 && (
        <TextField
          select
          fullWidth
          label="¿De quién es la ficha?"
          value={index < 0 ? '' : String(index)}
          onChange={(event) => ficha.choose(Number(event.target.value))}
          helperText={`El archivo trae ${people.length} cuestionarios. Solo se guarda el que elijas.`}
        >
          {people.map((p, i) => <MenuItem key={i} value={String(i)}>{[p.answers.name ?? `Respuesta ${i + 1}`, p.date && fDate(p.date)].filter(Boolean).join(' · ')}</MenuItem>)}
        </TextField>
      )}
      {other && <Alert severity="warning">Este cuestionario es de {other}, no de {clientName}. Comprueba que es el archivo correcto.</Alert>}
      {!!files.length && !reading && !people.length && (
        <Alert severity="info">No he reconocido el cuestionario en este archivo. Se guardará como ficha, sin rellenar datos.</Alert>
      )}
    </Stack>
  );
}
