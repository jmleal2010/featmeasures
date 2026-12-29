import type { Intake } from 'src/types/coach';

import { parseCsv, readText, readTable, intakeCsv } from 'src/lib/intake';

// Lee el cuestionario de un archivo, sin salir del navegador.

/** Más que esto no es un cuestionario */
const MAX_UNZIPPED = 30 * 1024 * 1024;
const MAX_PAGES = 60;

type Entry = { name: string; read: () => Promise<string> };

const decode = (bytes: Uint8Array | ArrayBuffer) => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
};

/** Un .xlsx y un .docx también son ZIP */
function unzip(buffer: ArrayBuffer): Entry[] {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('No es un ZIP');
  const entries: Entry[] = [];
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i -= 1) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const unzipped = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = decode(new Uint8Array(buffer, at + 46, nameLength));
    entries.push({
      name,
      read: async () => {
        if (unzipped > MAX_UNZIPPED) throw new Error('Demasiado grande');
        const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        const data = new Uint8Array(buffer, start, size);
        if (method === 0) return decode(data);
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return decode(await new Response(stream).arrayBuffer());
      },
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return entries;
}

const xml = (text: string) => new DOMParser().parseFromString(text, 'application/xml');
const all = (node: Document | Element, tag: string) => Array.from(node.getElementsByTagNameNS('*', tag));
const textOf = (node: Element) => all(node, 't').filter((t) => t.parentElement?.localName !== 'rPh').map((t) => t.textContent ?? '').join('');

async function sheetRows(entries: Entry[]): Promise<string[][]> {
  const find = (name: string) => entries.find((e) => e.name === name);
  const sheet = find('xl/worksheets/sheet1.xml') ?? entries.find((e) => /^xl\/worksheets\/[^/]+\.xml$/.test(e.name));
  if (!sheet) return [];
  const sharedXml = await find('xl/sharedStrings.xml')?.read();
  const shared = sharedXml ? all(xml(sharedXml), 'si').map(textOf) : [];
  return all(xml(await sheet.read()), 'row').map((row) => {
    const cells: string[] = [];
    all(row, 'c').forEach((cell, i) => {
      const letters = /^[A-Z]+/.exec(cell.getAttribute('r') ?? '')?.[0];
      const column = letters ? Array.from(letters).reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1 : i;
      const value = all(cell, 'v')[0]?.textContent ?? '';
      const type = cell.getAttribute('t');
      cells[column] = type === 's' ? (shared[Number(value)] ?? '') : type === 'inlineStr' ? textOf(cell) : value;
    });
    return Array.from(cells, (c) => c ?? '');
  });
}

async function docText(entries: Entry[]) {
  const doc = entries.find((e) => e.name === 'word/document.xml');
  return doc ? all(xml(await doc.read()), 'p').map(textOf).join('\n') : '';
}

async function pdfText(buffer: ArrayBuffer) {
  // Pesa bastante: solo se carga al leer un PDF
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
  const task = pdfjs.getDocument({ data: buffer });
  try {
    const pdf = await task.promise;
    let text = '';
    for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n += 1) {
      const { items } = await (await pdf.getPage(n)).getTextContent();
      let line: number | null = null;
      items.forEach((item) => {
        if (!('str' in item) || !item.str) return;
        const y = item.transform[5];
        if (line !== null && Math.abs(y - line) > 3) text += '\n';
        text += item.str;
        line = y;
      });
      text += '\n';
    }
    return text;
  } finally {
    task.destroy();
  }
}

/** Una entrada por persona. Vacío si no es el cuestionario o no se puede leer. */
export async function readIntake(file: File): Promise<Intake[]> {
  const fromText = (text: string) => [readText(text, file.name)].filter((i) => i !== null);
  try {
    const buffer = await file.arrayBuffer();
    switch (file.name.split('.').pop()!.toLowerCase()) {
      case 'csv':
        return readTable(parseCsv(decode(buffer)), file.name);
      case 'txt':
        return fromText(decode(buffer));
      case 'xlsx':
        return readTable(await sheetRows(unzip(buffer)), file.name);
      case 'docx':
        return fromText(await docText(unzip(buffer)));
      case 'pdf':
        return fromText(await pdfText(buffer));
      case 'zip': {
        // Google descarga las respuestas como un CSV dentro de un ZIP
        const csv = unzip(buffer).find((e) => /\.csv$/i.test(e.name) && !e.name.startsWith('__MACOSX'));
        return csv ? readTable(parseCsv(await csv.read()), file.name) : [];
      }
      default:
        return [];
    }
  } catch (error) {
    console.warn('No se pudo leer el cuestionario', error);
    return [];
  }
}

/** El archivo que se guarda como ficha: si traía a varias personas, solo lo de esta */
export function fichaFile(file: File, people: Intake[], person: Intake | null): File {
  if (!person || (people.length === 1 && !/\.zip$/i.test(file.name))) return file;
  const name = (person.answers.name ?? 'cliente').replace(/[\\/:*?"<>|\n]+/g, ' ').slice(0, 60).trim();
  return new File([intakeCsv(person)], `Cuestionario de ${name}.csv`, { type: 'text/csv' });
}
