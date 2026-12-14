# CHANGELOG · Rail Breaker: Zone Rush

Solo se agrega; lo más nuevo arriba. Formato: fecha · tipo · entrada con su porqué.

| Fecha | Tipo | Entrada |
|---|---|---|
| 14/12/2026 | Decisión | Turno 14e: la integración sigue a la espera del OK de Gonzalo; la barra de 1,0 u del 14d se retira por imposible (el salto original era de 2,4 u). |
| 14/12/2026 | Hecho | Turno 14e en rama `fix-intro-pan`: el suavizado se funde a la tangente original en los últimos 2 s; pose final idéntica a la original (0,0002 u), salto máximo 0,042 u, 0 frames no-intro fuera del criterio, bots idénticos, flow 17/17, `src/sim` sin cambios. |
| 14/12/2026 | Decisión | Turno 14d: la integración del arreglo de la intro a `main` queda a la espera del OK de Gonzalo; la sesión recomienda integrar solo después de que él mire la intro en su navegador real. |
| 14/12/2026 | Hecho | Turno 14d en rama `fix-intro-pan`: 1 línea en `scenes.ts`; salto máximo del ojo 2,45 → 0,042 u; bots idénticos, flow 17/17, `src/sim` sin cambios; desviación máxima 1,21 u y pose final 0,78 u superan las barras declaradas (el piso matemático del primer caso es ~1,2 u); 2 frames de menú fuera del criterio de píxeles; costo sin diferencia medible dentro del ruido del método. |
| 14/12/2026 | Decisión | Turno 14c cerrado como diagnóstico, con recomendación GO a un arreglo chico en turno aparte (la decisión es de Gonzalo): causa probada en la ruta de la cámara, no en el tiempo ni en el easing. |
| 14/12/2026 | Hecho | Turno 14c en rama `diag-intro` (tags `diag-intro-before` y `diag-intro-after`): el ojo de la cámara salta ~2,2 a 2,5 unidades en un frame (127 veces la mediana) al cruzar los vértices s=68, 72 y 76 de la polilínea; predicción y medición coinciden; el tren no entra con salto; `src/` sin cambios. |
| 14/12/2026 | Hecho | `main` recibió un commit solo de documentación (HANDOFF.md y CHANGELOG.md, b991442); ahora es el tag `step1-after-rng` más docs, `src/` idéntico. |
| 09/12/2026 | Decisión | Un solo HANDOFF.md y un CHANGELOG.md en el repo para las dos conversaciones, porque es un mismo proyecto y así hay una sola fuente de verdad. |
| 09/12/2026 | Hecho | QA de entrega en modo barato con el checklist de juegos: lógica y determinismo sólidos (autoinformados), sensación de juego y audio sin probar; no está listo para entrega. |
| 07/12/2026 | Decisión | Turno 14b cerrado con NO-GO como opción por defecto para las sombras planas: costo bajo (1,01 a 1,04 veces) pero ganancia visual mínima y contraste bajo 3:1 medido contra el color de la sombra en 3 de 6 zonas. |
| 07/12/2026 | Hecho | Turno 14b en rama `spike-shadows`: con la bandera apagada no cambia nada (bots idénticos, 34 de 35 frames idénticos); +2.064 B en el build de un archivo; unas 50 a 60 líneas estimadas en `render/`. |
| 07/12/2026 | Decisión | Turno 14a cerrado con NO-GO para migrar a three.js: cuesta 1,5 a 1,75 veces por frame, el build crece de 75,6 KB a 605,5 KB y recuperar los contornos y las bandas implicaría reescribir el renderer actual. |
| 07/12/2026 | Hecho | Turno 14a en rama `spike-three`: three y @types/three 0.187.0 (MIT); estimación de 5 a 6 archivos y 300 a 350 líneas para una migración completa. |
| 07/12/2026 | Hecho | Turno 13 aprobado con desviaciones declaradas: tres generadores aleatorios independientes, determinismo verificado en 6 de 6 corridas con control negativo, nueva línea base de bots dentro de bandas; tags `step1-before-rng` (0121e42) y `step1-after-rng` (bbd4b7f). |
| 07/12/2026 | Decisión | Esfuerzo Medio por defecto y Alto solo como excepción, porque la cuota no alcanza para gastar de más; partir los turnos en pasos chicos. |
| 06/12/2026 | Hecho | Turno 12 aprobado: migración a Vite + TypeScript con 13 compuertas de 13; el original no se reproduce píxel a píxel contra sí mismo por transiciones CSS con reloj real, por eso el criterio de píxeles es idéntico o a lo sumo 36 px con delta 32. |
