# Recomposición

Panel personal de comidas, entrenamiento y mediciones quincenales. Next.js 15, React 19, MUI 7 y Minimals 7.3.

## Arrancar

    npm install
    npm run dev      # http://localhost:8083

## Dónde está cada cosa

- `src/data/plan.json`: alimentos, bloques, platos, menús de 5 semanas y rutina.
- `src/lib/nutrition.ts`: calorías, grasa corporal, regla quincenal y simulación por fases.
- `src/sections/calculator`: calorías y macros, gasto real y comparación de fórmulas con sus estudios.
- `src/lib/plan.ts`: macros de las comidas, adaptación de bloques y menú al peso y la fase, y lista de la compra.
- `src/store/repository.ts`: guardado. Hoy usa `localStorage`.
- `src/sections/*`: una carpeta por pantalla.

## Pasar a fullstack

Las pantallas solo conocen `useProgress()`. Para añadir servidor, crea otra implementación de
`ProgressRepository` (`load` y `save`) que llame a tu API y sustituye `repository`. El esquema zod
de ese archivo sirve también para validar en el servidor. El inicio de sesión de la plantilla se ha
quitado: hará falta antes de publicar el panel, porque guarda datos de salud.
