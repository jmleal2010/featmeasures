# FitMeasures

Panel para nutricionistas y preparadores: clientes, mediciones, planes, calendario y facturación.
Next.js 15, React 19, MUI 7 y Minimals 7.3.

## Arrancar

    npm install
    npm run dev      # http://localhost:8083

Al instalar se descargan las ilustraciones de los ejercicios (`scripts/exercises.mjs`). No van en Git porque su licencia no deja publicarlas en un repositorio: no las subas. Si fallan, `npm run exercises`.

Usa npm, no yarn. Cada PR pasa tipos, lint, tests y compilación en GitHub Actions.

Usuario local: `juan`, contraseña `juan`. Damián es un cliente de prueba con datos inventados. También puedes crear una cuenta desde el login.

## Dónde está cada cosa

- `src/store/coach-context.tsx`: todo el estado del profesional (`useCoach`).
- `src/store/progress-context.tsx`: estado del cliente abierto (`useProgress`).
- `src/store/repository.ts`: guardado, validación y conversión de versiones anteriores. Hoy usa `localStorage`.
- `src/store/photo-store.ts`: fotos de los clientes, en IndexedDB.
- `src/store/seed.ts`: datos iniciales. Los de la versión de un solo usuario pasan al cliente Juan.
- `src/lib/coach.ts`: planes contratados (al contratar se anota el primer cobro), controles, historial y citas.
- `src/lib/billing.ts`: cuentas del negocio y próximo cobro de los planes con recurrencia. Nunca se anota solo.
- `src/lib/today.ts`: «Para hoy», la franja del panel con a quién atender.
- `src/lib/backup-reminder.ts` y `src/store/use-backup.ts`: recordatorio de copia y espacio usado. La fecha va en `fitmeasures:backup:<usuario>`, fuera de los datos del panel.
- `src/sections/print`: el plan en PDF para el cliente. Lo genera el navegador al imprimir; nunca lleva notas privadas ni cobros. Sus textos y fechas, en `src/lib/print.ts`.
- `src/lib/habits.ts`: registro diario (pasos, agua, sueño, entreno, menú) y metas con su historial.
- `src/lib/badges.ts`: insignias y sus niveles. No se guardan: se calculan con las mediciones, las fotos y el registro diario.
- `src/lib/nutrition.ts`: calorías, grasa corporal, regla quincenal, mínimos de calorías (`MIN_DAILY_KCAL`) y simulación por fases. `decide` solo propone cambiar calorías si el cambio de peso se distingue de la variación normal del agua.
- `src/lib/plan.ts`: `createDiet` une el plan base con los cambios del cliente y adapta las cantidades. `dayMeals` da las comidas de un día: con `PlanDay.goal` (días sin tres comidas principales) cambia el día entero. `CustomDiet.cycle` es cuántas semanas tarda en repetirse.
- `src/lib/routine.ts`: plantillas de rutina (`CoachState.routines`) y rutinas de cada cliente (`AppState.routines`). Importar siempre copia, con ids nuevos. Las sesiones van en orden y se reparten en los días de entreno. `weekRoutine` aplica la semana del bloque (`Routine.weeks`) y es la que se enseña; `activeRoutine` es la de partida y la que se edita.
- `src/lib/food.ts`: nutrientes y alérgenos. Sin mirar la etiqueta, un alimento sale siempre «Sin comprobar». `conflictOf` lo compara con `Client.avoid`; nulo no significa seguro.
- `src/sections/diets` y `src/sections/menu-templates`: la dieta de todos los clientes en una lista, y las plantillas de menú.
- `src/lib/swap.ts`: alimentos equivalentes y cómo se vuelve a montar una comida editada.
- `src/lib/menus.ts`: plantillas de menú semanal (`CoachState.menus`). Son copias con sus comidas (`blocks`) y alimentos; cada día se lleva al objetivo del nuevo cliente con `fitMeals`, sin depender de las kcal de la plantilla. `goals` es su objetivo, opcional; `scaleMenu` crea la variante con otras kcal.
- `src/lib/test-alias.ts`: para probar módulos que importan con `src/`.
- `src/store/food-search.ts`: buscador de productos en Open Food Facts (licencia ODbL: hay que citarla). Solo se le envía el texto buscado.
- `src/lib/blocks.ts`: plantillas de comidas (`CoachState.blocks`). Aplicar una copia la comida y los alimentos que falten.
- `src/lib/measurements.ts`: qué arrastra corregir o borrar una medición (metas, fase, ajustes e historial). Las cantidades no cambian: avisa la revisión.
- `src/lib/review.ts`: revisión de cada medición. Las cantidades salen del peso aprobado (`AppState.menu`), no del último: una medición nueva solo genera un aviso y, en modo automático, una propuesta, que no baja del mínimo de calorías.
- `src/lib/notices.ts`: avisos guardados, uno por medición. Se actualizan con cada cambio en `CoachProvider`, y la campana y Avisos los muestran aunque ya estén revisados.
- `src/lib/client-sections.ts`: las cinco secciones de un cliente y sus pantallas. De aquí salen el menú lateral, las pestañas, la barra del móvil y el buscador.
- `src/lib/roles.ts`: perfiles (entrenador, nutricionista, ambos o cliente) y qué pantallas ve cada uno (`canSee`). Dentro de las pantallas comunes, `useAccess()` dice si lleva la comida (`food`) y el entrenamiento (`training`). Ocultar no borra nada. El espacio del cliente está pendiente de tener servidor.
- `src/auth/session.ts`: cuentas de este navegador, con el perfil que eligen en `/bienvenida`. Cada una guarda sus datos aparte (`repositoryOf`) y empieza con un cliente de ejemplo que se puede borrar (`createNew`).
- `src/lib/micros.ts`: micronutrientes del menú frente a los valores de la EFSA. Un dato que falta no es un cero: sin datos de casi todo el menú no se habla de carencia. Solo lo ve quien lleva la comida.
- `src/lib/exercises.ts`: ilustración de cada ejercicio (la elegida o la de su nombre) y superseries (ejercicios seguidos con el mismo `superset`). [Exercise data by RepDB (repdb.co)](https://repdb.co): la cita es obligatoria y sale también en la app y en el PDF.
- `src/lib/extra-measures.ts`: medidas opcionales de cada medición (`Measurement.extra`). Ningún cálculo ni aviso las usa.
- `src/lib/brand.ts`: límites del logo y color legible de la marca del profesional (`CoachState.brand`), que solo sale en el PDF.
- `src/lib/print.ts` y `src/sections/print/document.tsx`: el PDF del cliente. Una sola letra (Source Sans 3), medidas en puntos y el color de la marca; una semana del menú cabe en una página.
- `src/lib/ciqual.ts`: buscador de la tabla CIQUAL 2025 (Anses, CC BY 4.0). `scripts/ciqual.py` genera sus datos y las equivalencias del plan base.
- `src/lib/progression.ts`: próximo peso según el método (doble progresión, lineal, % del 1RM o RIR) y tipos de serie. No depende del panel, para que la app del cliente pueda usarlo. Se prueba con `npm test`.
- `src/lib/workouts.ts`: entrenos registrados (`AppState.workouts`) y pesos puestos a mano. El próximo peso no se guarda: se calcula con el último registro. Las semanas de descarga no cuentan.
- `src/data/plan.json`: menú y rutina base. Cada cliente guarda aparte solo lo que se le cambia (`state.diet`).
- `src/sections/clients/client-panel.tsx`: ventana lateral del cliente.
- `src/components/iconify/icon-sets.ts`: solo lleva los iconos que se usan. Si necesitas otro, añádelo ahí.
- `src/sections/*`: una carpeta por pantalla.

## Planes, suscripciones y fases

- Plan: pack que se vende (Basic, Pro, Elite…), con precio, duración y características.
- Suscripción: el plan que tiene un cliente, con las condiciones del día en que lo contrató. Solo se consulta.
- Estados de un cliente: pendiente (interesado, con su plan y su mes previsto; puede no tener medidas), activo y en pausa. Las cuentas suman todos los cobros, esté como esté el cliente (`accounts`); los próximos cobros salen solo de los activos y la previsión, de los pendientes.
- `src/store/file-store.ts`: archivos de cada cliente y su ficha, en IndexedDB. Para pasar a Google Drive se implementa `FileStorage` y se cambia `fileStore`.
- `src/lib/intake.ts`: preguntas del cuestionario inicial (formulario de Google) y a qué dato va cada una. `src/store/intake-reader.ts` lo lee de CSV, ZIP, Excel, Word, texto o PDF, sin salir del navegador.
- `src/store/backup.ts`: copia completa del panel y copia de un solo cliente.
- Fase (definición, mantenimiento, volumen): parte de la nutrición del cliente, no del plan.

## Pasar a fullstack

Crea otra implementación de `CoachRepository` que llame a tu API y sustituye la actual. Los esquemas
zod de ese archivo sirven también para validar en el servidor.

El acceso de `src/auth/session.ts` se comprueba en el navegador: no protege los datos. Hace falta
un inicio de sesión real antes de guardar datos de salud de otras personas.
