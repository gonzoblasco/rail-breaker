# HANDOFF · Rail Breaker: Zone Rush

Última actualización: 22/12/2026 (turno 18b, Argentina)

Una sola fuente de verdad para las dos conversaciones del proyecto: la sesión de Claude Code "Convoy Breaker" (ejecuta el código) y la conversación de La Fábrica en claude.ai (decide y envía los prompts). Quien arranca una sesión lee este archivo primero. La historia completa vive en CHANGELOG.md y no se lee entera.

## Estado actual

- Proyecto personal de Gonzalo, no es una entrega de Revelo. Vite 8.4.1 + TypeScript 7.0.2; la simulación está separada en `src/sim` (pura, corre en Node); git solo local.
- `main` = tag `step1-after-rng` (bbd4b7f) más el tema (turno 15, `src/theme/`, Original idéntico) y documentación; `src/sim` es idéntico al del tag. Las ramas `spike-three` (14a), `spike-shadows` (14b) y `diag-intro` (14c, solo diagnóstico, tags `diag-intro-before`/`diag-intro-after`) son experimentos medidos que no se integraron.
- Turno 14c (diagnóstico del paneo de la intro, informe en `docs/INTRO_PAN_DIAG.md` de la rama `diag-intro`): causa probada = la cámara se ancla sobre la polilínea del nivel y toma la normal de la tangente del segmento; al cruzar los vértices s=68, 72 y 76 (giros de ~6,5 a 7°) el ojo salta ~2,2 a 2,5 unidades en un solo frame (127 veces la mediana), más cuatro saltos menores. Predicción y medición coinciden (error < 0,03). El tren NO entra con un salto (1,5 px = la mediana). Arreglo propuesto, sin implementar: suavizar la tangente de la cámara, 1 archivo, unas 4 a 8 líneas (estimación). Recomendación de la sesión: GO a un arreglo chico en un turno aparte; decide Gonzalo. Todo `self_reported` hasta reproducirlo.
- Turno 13 cerrado: tres generadores aleatorios independientes (`rand`, `fxRand`, `audioRand`). Línea base de bots: Z2 40/40, Z4 40/40, Z5 33/40, Z6 23/40; el competente con un error gana todo.
- Turno 14a: three.js NO-GO por ahora (1,5 a 1,75 veces el costo por frame, build de 75,6 KB a 605,5 KB, pierde contornos y bandas). Turno 14b: sombras planas NO-GO como opción por defecto (costo 1,01 a 1,04 veces, pero ganancia visual mínima con esta luz).
- Turno 15 (**integrado en `main` el 17/12/2026 con el OK de Gonzalo**; rama `theme-base`, tags `theme-base-before`/`theme-base-after`), paso 1 de 5 del trabajo de estilos visuales: todo color, fuente y radio del render y la UI vive en `src/theme/theme.ts` (`TH`, `themes` con solo `original`, `setTheme(id)` usado solo por tests, claves reservadas para los 3 estilos futuros sin implementar). Original idéntico a main: 35/35 frames a 1366x768 y 33 idénticos + 2 dentro de tolerancia a 800x450 (igual que el ruido main vs main), bots idénticos, flow 17/17, `src/sim` sin diff. Censo: render 105→1 (falso positivo documentado), ui 2→0, scenes 18→0, CSS 117→0. Lo que NO se mueve: paletas de zona y colores del obstáculo S (viven en `src/sim`, se leen por `TH.zone(Z)`), constantes del shader, geometría. Sin asignaciones nuevas por frame (se quitaron 2). Informe: `docs/THEME_BASE.md`. La apariencia final la juzga Gonzalo. `self_reported`.
- Turno 17 (rama `theme-selector`, tags `theme-selector-before`/`-after`, **NO integrada en main: espera el OK de Gonzalo**), paso 2 de 5 de los estilos visuales: en Settings hay un desplegable "Visual style" generado del registro `themes` (hoy solo Original) y un interruptor "Reduce speed effects" (apaga las líneas de velocidad y, a futuro, destellos/brillos/sacudidas). Elegir aplica al instante con `setTheme(id)`. Se guardan en `localStorage` bajo una sola clave (`railbreaker.prefs.v1`, `src/theme/prefs.ts`), con try/catch en cada acceso y caída a Original ante valores rotos; el interruptor arranca según `prefers-reduced-motion` si no hay nada guardado. `?style=<id>` solo existe en builds de test. Además: `setTheme()` del cielo de zona pasó a `setZoneSky`, y `build:single` ya no vacía `dist-single/` (escribe `rail-breaker-<tag>.html` y rechaza pisar un archivo distinto salvo `--force`). Evidencia en `evidence/turn17/`. Para los pasos 3 a 5 basta agregar temas al registro.
- Turno 18a/18b (22/12/2026): `main` sincronizada con GitHub (commit `111be3e`, trae el PR #2 del selector, Pages y licencia; tags locales `sync-before`/`sync-after`). Desde ahora se trabaja directo en `main`, con tags `<turno>-before`/`<turno>-after`. `npm run test:gates` (alias `test:gates13`) es el único runner oficial (`tests/run-gates13.mjs`): escribe en `.gates/turn13/` (sin ensuciar `evidence/`), compara los bots contra `evidence/turn13/bots_new_node.json` y dio **24/27** el 22/12; los 3 rojos (A4 y los dos D de contact sheets) comparaban la intro contra el original congelado, anterior al arreglo de cámara. Los 3 frames no-intro que parecían sumarse en D a 800x450 (`z1_pause` 20 px, `z1_convoy_near` 2 px, `win_clear` 2 px) siempre estuvieron dentro de la tolerancia de 36 px (el gate no cuenta cualquier diferencia como falla; mi nota anterior estaba mal) y aparecen también original-contra-original en `evidence/turn12/pixel_oldnew_report.txt`. Turno 18c (23/12/2026): decisión de Gonzalo "intro aprobada": los 15 frames `intro_*` se comparan contra `reference/rail-breaker.intro-merged.html` (build del tag `intro-merged` = `d1903b7`, ver `reference/SOURCE.md`) con los mismos parámetros de URL que el build bajo prueba; los otros 20 siguen contra el original congelado; la barra no cambió. Resultado 23/12: A4 35/35 idénticos, D 800x450 y 1366x768 pasan (intro 15/15, resto 20/20); control negativo (intro contra el original congelado) falla en 15/15 frames de intro en A4 y en D 800x450. Corrida: 24 del 22/12 + 3 de hoy (+2 controles nuevos), no una corrida fresca de 27/27. El runner del turno 12 quedó en `tools/legacy/run-gates-turn12.mjs` (`npm run test:gates-legacy12`), histórico y esperado en rojo.
- Turno 18 (23/12/2026): estilo "Paper diorama" (`paper`) seleccionable en Settings; Original sigue por defecto. `test:gates` 29/29. **Pendiente de Gonzalo:** en `paper` fallan textos de HUD/menú (teclas, botón enfocado, botones rojos; 39 de 273 bajo 4,5:1) y `obsPalette()` oscurece todos los obstáculos L/R. Detalle en `evidence/turn18/RESULTS.md`. Sin push.
- Ramas hoy: `main` = juego base + tema (`theme-base`) + diagnóstico (`diag-intro`) + arreglo de la intro (`fix-intro-pan`, turno 16, tag `intro-merged`; tag de vuelta atrás `pre-intro-merge`); `theme-selector` (turno 17) espera el OK de Gonzalo; `spike-shadows` y `spike-three` (NO-GO) quedan solo como ramas.
- Turnos 14d y 14e (rama `fix-intro-pan`, tags `fix-intro-pan-before`/`-after` y `fix-intro-pan-2-before`/`-after`, **integrada en main en el turno 16 con el OK de Gonzalo**): arreglo de 1 línea en `scenes.ts`: la normal de la cámara sale de la cuerda `pathAt(sc-2)`→`pathAt(sc+2)` y se funde a la tangente original del segmento con smoothstep en los últimos 2 s. Salto máximo del ojo por frame 2,45 → 0,042 u; 0 pasos sobre 2x la mediana en 16:9 y cuadrado; pose final igual a la original (ojo 0,0002 u, mirada 0,0000 u). Bots idénticos, flow 17/17, `src/sim` sin diff, 0 frames no-intro fuera del criterio de píxeles. La barra de 1,0 u del 14d se retiró (era imposible). Costo: sin corridas de tiempo (sin draw calls nuevas). Informe y baseline nuevo: `docs/INTRO_BASELINE_14D.md` (sección 14e). La suavidad real la juzga Gonzalo en su navegador. `self_reported`.
- Capacidad: la sesión del juego avisa que está cerca del límite semanal; se restablece el lunes 14/12 a las 3:00. Hasta entonces no se envía nada a esa sesión.
- QA de entrega en modo barato (09/12): lógica y determinismo con confianza alta (autoinformada por la sesión), visual media, sensación de juego y audio sin probar. No está listo para entrega.

## Pendientes abiertos

1. **Paneo de la intro**: diagnosticado (14c) y arreglado en la rama `fix-intro-pan` (14d y 14e), sin integrar. Pendiente: que Gonzalo mire la intro en su navegador y diga si se integra a `main`; y si la sacudida por golpes (intencional) se deja como está. Para verla en su navegador hace falta el archivo único de la rama (`npm run build:single`), que la sesión puede construir y entregar si Gonzalo lo autoriza.
2. **Gonzalo juega 10 minutos de punta a punta con audio** y anota fricciones. Es lo único que nadie más puede hacer y no gasta cuota.
3. **Prueba de oído del audio** (Gonzalo). Sin ella la mezcla no se puede declarar aprobada.
4. **Resumen de intentos de las zonas 4 a 6** con partidas humanas (Gonzalo).
5. **Parámetros de URL de test** `?seed`, `?pin`, `?legacy=1` dentro del build del juego: decidir si se quedan o se sacan.
6. **Hash de reconstrucción limpia** del build de un archivo (`dist-single/rail-breaker-<tag>.html`): no hay uno registrado.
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
| 22/12/2026 | Turnos 18a y 18b: `main` sincronizada con GitHub (`111be3e`); `test:gates` pasa a ser el runner del turno 13. |
| 18/12/2026 | Turno 17 ejecutado en la rama `theme-selector` (no integrada). |
| 17/12/2026 | Turno 16: `fix-intro-pan` integrada en `main` (tag `intro-merged`), build único `dist-single/rail-breaker-main.html`. |
| 17/12/2026 | Turno 15 ejecutado en la rama `theme-base` (no integrada). |
| 14/12/2026 | Turno 14e ejecutado en la rama `fix-intro-pan` (no integrada). |
| 14/12/2026 | Turno 14d ejecutado en la rama `fix-intro-pan` (no integrada). |
| 14/12/2026 | Turno 14c ejecutado (diagnóstico de la intro) y commit de HANDOFF/CHANGELOG en `main`. |
| 09/12/2026 | Se leyó el cierre de los turnos 14a y 14b (ambos NO-GO), se hizo un QA de entrega en modo barato y se definió un único HANDOFF dentro del repo. |
