// Descarga las ilustraciones y los textos de los ejercicios, de RepDB (repdb.co).
// Su licencia deja usarlos en la app citándolos, pero no publicarlos en un repositorio: por eso no van en Git
// y se bajan al instalar. Para actualizarlos, cambia VERSION por otro commit de RepDB/exercise-dataset.
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { rm, cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';

const VERSION = 'b4b592fcb22bd74cb78ec177bd6ba670049b7f36';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const images = join(root, 'public/exercises');
const data = join(root, 'src/data/exercises.json');
const stamp = join(images, '.version');

/** Con los nombres que ya usa el panel */
const MUSCLES = {
  gluteus_maximus: 'Glúteo', gluteus_medius: 'Glúteo', quadriceps: 'Cuádriceps', pectoralis_major: 'Pecho', latissimus_dorsi: 'Espalda',
  rhomboids: 'Espalda', trapezius: 'Trapecio', erector_spinae: 'Lumbar', quadratus_lumborum: 'Lumbar', anterior_deltoid: 'Hombro anterior',
  lateral_deltoid: 'Hombro lateral', posterior_deltoid: 'Hombro posterior', infraspinatus_teres_minor: 'Hombro posterior', rectus_abdominis: 'Abdomen',
  obliques: 'Abdomen', transverse_abdominis: 'Abdomen', hamstrings: 'Femoral', triceps_brachii: 'Tríceps', biceps_brachii: 'Bíceps', brachialis: 'Bíceps',
  hip_flexors: 'Flexor de cadera', gastrocnemius: 'Gemelo', soleus: 'Gemelo', adductors: 'Aductores', abductors: 'Abductores',
  forearm_flexors: 'Antebrazo', forearm_extensors: 'Antebrazo', brachioradialis: 'Antebrazo', tibialis_anterior: 'Tibial',
};

const read = (file) => readFile(file, 'utf8').catch(() => '');

if ((await read(stamp)) === VERSION && (await read(data))) process.exit(0);

console.log('Descargando las ilustraciones de los ejercicios…');
const folder = await mkdtemp(join(tmpdir(), 'ejercicios-'));
try {
  const response = await fetch(`https://codeload.github.com/RepDB/exercise-dataset/tar.gz/${VERSION}`, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`GitHub ha respondido ${response.status}`);
  await writeFile(join(folder, 'todo.tgz'), Buffer.from(await response.arrayBuffer()));
  await promisify(execFile)('tar', ['-xzf', 'todo.tgz', '--strip-components=1'], { cwd: folder });

  const { exercises } = JSON.parse(await readFile(join(folder, 'exercises.json'), 'utf8'));
  await rm(images, { recursive: true, force: true });
  await mkdir(images, { recursive: true });
  const list = [];
  for (const e of exercises) {
    if (!/^[a-z0-9-]+$/.test(e.id)) throw new Error(`Identificador no válido: ${e.id}`);
    const { start, peak, main } = e.images.flat;
    // Los de una sola postura repiten la imagen: así todos se pintan igual
    await cp(join(folder, start ?? main), join(images, `${e.id}-1.webp`));
    await cp(join(folder, peak ?? main), join(images, `${e.id}-2.webp`));
    list.push({ id: e.id, name: e.name_es, muscle: MUSCLES[e.primary_muscles?.[0]] ?? '', steps: e.instructions_es ?? [], tips: e.tips_es ?? [] });
  }
  list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  await writeFile(data, JSON.stringify(list));
  await writeFile(stamp, VERSION);
  console.log(`${list.length} ejercicios listos.`);
} catch (error) {
  console.error(`No se han podido descargar los ejercicios: ${error.message}. Comprueba la conexión y ejecuta «npm run exercises».`);
  process.exitCode = 1;
} finally {
  await rm(folder, { recursive: true, force: true });
}
