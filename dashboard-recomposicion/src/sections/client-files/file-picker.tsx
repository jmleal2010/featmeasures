'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { fileProblem, MAX_FILE_MB } from 'src/store/file-store';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { UploadBox, MultiFilePreview } from 'src/components/upload';

type Props = { files: File[]; onChange: (files: File[]) => void; multiple?: boolean; title: string };

/** Zona para soltar o elegir archivos, con la lista de los elegidos */
export function FilePicker({ files, onChange, multiple = false, title }: Props) {
  const handleDrop = (dropped: File[]) => {
    const problems = dropped.map(fileProblem);
    problems.forEach((problem) => problem && toast.error(problem));
    const valid = dropped.filter((_, i) => !problems[i]);
    if (!valid.length) return;
    onChange(multiple ? [...files.filter((f) => !valid.some((v) => v.name === f.name)), ...valid] : valid.slice(0, 1));
  };

  return (
    <Box sx={{ gap: 1.5, display: 'flex', flexDirection: 'column' }}>
      <UploadBox
        multiple={multiple}
        onDrop={handleDrop}
        sx={{ m: 0, p: 2.5, width: 1, height: 'auto' }}
        placeholder={
          <Box sx={{ gap: 0.5, display: 'flex', textAlign: 'center', alignItems: 'center', flexDirection: 'column' }}>
            <Iconify icon="eva:cloud-upload-fill" width={32} />
            <Typography variant="subtitle2" sx={{ color: 'text.primary' }}>{title}</Typography>
            <Typography variant="caption">Suéltalo aquí o pulsa para elegirlo. PDF, imagen, Word, Excel, texto o ZIP, hasta {MAX_FILE_MB} MB.</Typography>
          </Box>
        }
      />
      {!!files.length && <MultiFilePreview files={files} thumbnail={false} onRemove={(file) => onChange(files.filter((f) => f !== file))} />}
    </Box>
  );
}
