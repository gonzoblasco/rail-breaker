# HANDOFF · Rail Breaker: Zone Rush

Última actualización: 17/12/2026, 00:22 (Argentina)

Una sola fuente de verdad para las dos conversaciones del proyecto: la sesión de Claude Code "Convoy Breaker Sonic Edition" (ejecuta el código) y la conversación de La Fábrica en claude.ai (decide y envía los prompts). Quien arranca una sesión lee este archivo primero. La historia completa vive en CHANGELOG.md y no se lee entera.

## Estado actual

- Proyecto personal de Gonzalo, no es una entrega de Revelo. Vite 8.4.1 + TypeScript 7.0.2; la simulación está separada en `src/sim` (pura, corre en Node); git solo local.
- `main` = tag `step1-after-rng` (bbd4b7f) más commits solo de documentación (HANDOFF y CHANGELOG); `src/` es idéntico al del tag. Las ramas `spike-three` (14a), `spike-shadows` (14b) y `diag-intro` (14c, solo diagnóstico, tags `diag-intro-before`/`diag-intro-after`) son experimentos medidos que no se integraron.
- Turno 14c (diagnóstico del paneo de la intro, informe en `docs/INTRO_PAN_DIAG.md` de la rama `diag-intro`): causa probada = la cámara se ancla sobre la polilínea del nivel y toma la normal de la tangente del segmento; al cruzar los vértices s=68, 72 y 76 (giros de ~6,5 a 7°) el ojo salta ~2,2 a 2,5 unidades en un solo frame (127 veces la mediana), más cuatro saltos menores. Predicción y medición coinciden (error < 0,03). El tren NO entra con un salto (1,5 px = la mediana). Arreglo propuesto, sin implementar: suavizar la tangente de la cámara, 1 archivo, unas 4 a 8 líneas (estimación). Recomendación de la sesión: GO a un arreglo chico en un turno aparte; decide Gonzalo. Todo `self_reported` hasta reproducirlo.
- Turno 13 cerrado: tres generadores aleatorios independientes (`rand`, `fxRand`, `audioRand`). Línea base de bots: Z2 40/40, Z4 40/40, Z5 33/40, Z6 23/40; el competente con un error gana todo.
- Turno 14a: three.js NO-GO por ahora (1,5 a 1,75 veces el costo por frame, build de 75,6 KB a 605,5 KB, pierde contornos y bandas). Turno 14b: sombras planas NO-GO como opción por defecto (costo 1,01 a 1,04 veces, pero ganancia visual mínima con esta luz).
- Turno 15 (rama `theme-base`, tags `theme-base-before`/`theme-base-after`, **NO integrada en main: espera el OK de Gonzalo**), paso 1 de 5 del trabajo de estilos visuales: todo color, fuente y radio del render y la UI vive en `src/theme/theme.ts` (`TH`, `themes` con solo `original`, `setTheme(id)` usado solo por tests, claves reservadas para los 3 estilos futuros sin implementar). Original idéntico a main: 35/35 frames a 1366x768 y 33 idénticos + 2 dentro de tolerancia a 800x450 (igual que el ruido main vs main), bots idénticos, flow 17/17, `src/sim` sin diff. Censo: render 105→1 (falso positivo documentado), ui 2→0, scenes 18→0, CSS 117→0. Lo que NO se mueve: paletas de zona y colores del obstáculo S (viven en `src/sim`, se leen por `TH.zone(Z)`), constantes del shader, geometría. Sin asignaciones nuevas por frame (se quitaron 2). Informe: `docs/THEME_BASE.md`. La apariencia final la juzga Gonzalo. `self_reported`.
- Ramas hoy: `main` (juego base + HANDOFF/CHANGELOG), `theme-base` (turno 15), `fix-intro-pan` (14d/14e, estacionada hasta que Gonzalo juzgue la intro), `diag-intro` (14c), `spike-shadows` y `spike-three` (NO-GO). Gonzalo creía que todo vivía junto en `main`: todo está en el mismo repo pero en ramas; falta que elija cuáles integrar.
- Capacidad: la sesión del juego avisa que está cerca del límite semanal; se restablece el lunes 14/12 a las 3:00. Hasta entonces no se envía nada a esa sesión.
- QA de entrega en modo barato (09/12): lógica y determinismo con confianza alta (autoinformada por la sesión), visual media, sensación de juego y audio sin probar. No está listo para entrega.

## Pendientes abiertos

1. **Paneo de la intro no fluido**: diagnosticado en el 14c (ver Estado actual). Falta decidir si se arregla (turno 14d, 1 archivo de render, la intro cambia a propósito y hay que rebasar su línea base de píxeles) y si la sacudida por golpes (intencional, aleatoria por frame) se deja como está.
2. **Gonzalo juega 10 minutos de punta a punta con audio** y anota fricciones. Es lo único que nadie más puede hacer y no gasta cuota.
3. **Prueba de oído del audio** (Gonzalo). Sin ella la mezcla no se puede declarar aprobada.
4. **Resumen de intentos de las zonas 4 a 6** con partidas humanas (Gonzalo).
5. **Parámetros de URL de test** `?seed`, `?pin`, `?legacy=1` dentro del build del juego: decidir si se quedan o se sacan.
6. **Hash de reconstrucción limpia** del build de un archivo (`dist-single/rail-breaker.html`): no hay uno registrado.
7. **Prioridad entre proyectos:** decidir si Rail Breaker sigue o pasa a segundo plano frente a Rescue Express (repo aparte). Cambia cuánta cuota se gasta aquí.
8. **Propuesto, sin decidir:** arreglar la legibilidad del héroe y del aro, y seguir la hoja de ruta visual en pasos chicos en Medio (mundo y objetos, héroe y tren, sensación de velocidad con reducción de efectos, audio y menú).

## Por confirmar

- Las razones de contraste del 14a y 14b no usaron exactamente el método original (el 14a midió píxeles iluminados; el 14b midió contra el color de la sombra). Las recomendaciones NO-GO se leyeron del informe de la sesión; las hojas de contacto y los archivos de evidencia no se abrieron.
- Siete frames del turno 13 se revisaron solo a ojo (chispas sueltas que el test automático no atribuyó).
- Navegador y Node difieren 1 ulp en `Math.atan2`: la reproducibilidad vale dentro de cada motor.
- La dependencia `lightningcss` (MPL-2.0, solo desarrollo) se aceptó en su momento; confirmar si se mantiene.

## Resueltos

| Fecha | Qué se resolvió |
|---|---|
| (vacío) | Primer HANDOFF de este proyecto; lo resuelto antes vive en CHANGELOG.md. |

## Reglas

1. Esfuerzo Medio por defecto; Alto solo como excepción justificada. Partir los turnos en pasos chicos con compuertas.
2. Un objetivo comprobable por turno, con compuertas definidas antes de medir; si algo baja el mínimo se informa, no se ajusta para aprobar.
3. Los prompts a la sesión del juego van en inglés y piden respuesta breve en español con el porqué. No se comparte ni se sube nada.
4. Una sola revisión programada por turno; si la sesión llegó al límite de uso, no se reprograma.
5. Lo que informa la sesión es `self_reported` hasta que se reproduce.

## Historial de sesiones

| Fecha | Sesión |
|---|---|
| 17/12/2026 | Turno 15 ejecutado en la rama `theme-base` (no integrada). |
| 14/12/2026 | Turno 14c ejecutado (diagnóstico de la intro) y commit de HANDOFF/CHANGELOG en `main`. |
| 09/12/2026 | Se leyó el cierre de los turnos 14a y 14b (ambos NO-GO), se hizo un QA de entrega en modo barato y se definió un único HANDOFF dentro del repo. |
