# CHANGELOG · Rail Breaker: Zone Rush

Solo se agrega; lo más nuevo arriba. Formato: fecha · tipo · entrada con su porqué.

| Fecha | Tipo | Entrada |
|---|---|---|
| 09/12/2026 | Decisión | Un solo HANDOFF.md y un CHANGELOG.md en el repo para las dos conversaciones, porque es un mismo proyecto y así hay una sola fuente de verdad. |
| 09/12/2026 | Hecho | QA de entrega en modo barato con el checklist de juegos: lógica y determinismo sólidos (autoinformados), sensación de juego y audio sin probar; no está listo para entrega. |
| 07/12/2026 | Decisión | Turno 14b cerrado con NO-GO como opción por defecto para las sombras planas: costo bajo (1,01 a 1,04 veces) pero ganancia visual mínima y contraste bajo 3:1 medido contra el color de la sombra en 3 de 6 zonas. |
| 07/12/2026 | Hecho | Turno 14b en rama `spike-shadows`: con la bandera apagada no cambia nada (bots idénticos, 34 de 35 frames idénticos); +2.064 B en el build de un archivo; unas 50 a 60 líneas estimadas en `render/`. |
| 07/12/2026 | Decisión | Turno 14a cerrado con NO-GO para migrar a three.js: cuesta 1,5 a 1,75 veces por frame, el build crece de 75,6 KB a 605,5 KB y recuperar los contornos y las bandas implicaría reescribir el renderer actual. |
| 07/12/2026 | Hecho | Turno 14a en rama `spike-three`: three y @types/three 0.187.0 (MIT); estimación de 5 a 6 archivos y 300 a 350 líneas para una migración completa. |
| 07/12/2026 | Hecho | Turno 13 aprobado con desviaciones declaradas: tres generadores aleatorios independientes, determinismo verificado en 6 de 6 corridas con control negativo, nueva línea base de bots dentro de bandas; tags `step1-before-rng` (0121e42) y `step1-after-rng` (bbd4b7f). |
| 07/12/2026 | Decisión | Esfuerzo Medio por defecto y Alto solo como excepción, porque la cuota no alcanza para gastar de más; partir los turnos en pasos chicos. |
| 06/12/2026 | Hecho | Turno 12 aprobado: migración a Vite + TypeScript con 13 compuertas de 13; el original no se reproduce píxel a píxel contra sí mismo por transiciones CSS con reloj real, por eso el criterio de píxeles es idéntico o a lo sumo 36 px con delta 32. |
