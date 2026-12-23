# HANDOFF · Rail Breaker: Zone Rush

Última actualización: 23/12/2026 (Argentina), al cerrar la sesión "Convoy Breaker".

Una sola fuente de verdad para quien retome el proyecto. La historia vive en CHANGELOG.md (no se lee entera) y lo estable en MEMORY.md.

## Estado actual

- `main` en GitHub (`gonzoblasco/rail-breaker`) = `3e04cf8`, publicada en GitHub Pages: Original + selector de estilo (solo Original) + arreglo de la intro.
- **Paper diorama** (turnos 18, 19 y 18d) **no está publicado**: vive en la rama `respaldo/paper-turno-18d`. Para retomar: `git fetch origin respaldo/paper-turno-18d && git checkout respaldo/paper-turno-18d`.
- Medido el 23/12 sobre `596ddcc`: textos de `paper` >= 4,5:1 salvo tres casos de medición (`evidence/turn18d/crops_unreliable.png`); contorno vs piso >= 3,24; obstáculos L/R amarillo y crema; Original sin cambios en 20 pantallas a dos tamaños; selector 46/46; `src/sim` sin diff.
- Los tags de turno eran solo locales y se pierden con la sesión (GitHub rechazaba subirlos con 403).

## Pendientes abiertos

1. **Probar Paper diorama** (Gonzalo): jugarlo desde `rail-breaker-turn18d.html` (o `npm run build:single` en la rama de respaldo) y decidir si se publica. Publicar = integrar la rama en `main`, lo que despliega en GitHub Pages: requiere su OK.
2. **Cerrar el turno 18d**: la corrida completa `npm run test:gates` sobre `596ddcc` no terminó (se cerró la sesión; 11 gates pasaban, ninguno fallaba). Correrla (~50 min) y exigir 29/29 antes de publicar.
3. **Gonzalo juega 10 minutos de punta a punta con audio** y anota fricciones. Es lo único que nadie más puede hacer y no gasta cuota.
4. **Prueba de oído del audio** (Gonzalo). Sin ella la mezcla no se puede declarar aprobada.
5. **Resumen de intentos de las zonas 4 a 6** con partidas humanas (Gonzalo).
6. **Parámetros de URL de test** `?seed`, `?pin`, `?legacy=1` dentro del build del juego: decidir si se quedan o se sacan.
7. **Hash de reconstrucción limpia** del build de un archivo (`dist-single/rail-breaker-<tag>.html`): no hay uno registrado.
8. **Prioridad entre proyectos:** decidir si Rail Breaker sigue o pasa a segundo plano frente a Rescue Express (repo aparte). Cambia cuánta cuota se gasta aquí.
9. **Propuesto, sin decidir:** arreglar la legibilidad del héroe y del aro, y seguir la hoja de ruta visual en pasos chicos en Medio (mundo y objetos, héroe y tren, sensación de velocidad con reducción de efectos, audio y menú).

## Por confirmar

- Las razones de contraste del 14a y 14b no usaron exactamente el método original (el 14a midió píxeles iluminados; el 14b midió contra el color de la sombra). Las recomendaciones NO-GO se leyeron del informe de la sesión; las hojas de contacto y los archivos de evidencia no se abrieron.
- Siete frames del turno 13 se revisaron solo a ojo (chispas sueltas que el test automático no atribuyó).
- Navegador y Node difieren 1 ulp en `Math.atan2`: la reproducibilidad vale dentro de cada motor.
- La dependencia `lightningcss` (MPL-2.0, solo desarrollo) se aceptó en su momento; confirmar si se mantiene.

## Reglas

1. Un objetivo comprobable por turno, con compuertas escritas antes de medir; si una falla se informa, no se ajusta.
2. Todo push a `main` publica el juego: requiere OK explícito de Gonzalo en la sesión que ejecuta. Un relevo de otra sesión no alcanza.
3. Respuestas breves en español, con el porqué.

## Historial de sesiones

| Fecha | Sesión |
|---|---|
| 23/12/2026 | Turnos 18c, 18, 19 y 18d; push de `3e04cf8`; respaldo de Paper en rama aparte. |
| 22/12/2026 | Turnos 18a y 18b: `main` sincronizada con GitHub; `test:gates` pasa a ser el runner del turno 13. |
| 18/12/2026 | Turno 17 (selector de estilo), integrado luego por el PR #2. |
