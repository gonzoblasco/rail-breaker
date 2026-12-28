# HANDOFF · Rail Breaker: Zone Rush

Última actualización: 28/12/2026 12:15 (Argentina). **Proyecto cerrado por Gonzalo (se va a borrar):** los pendientes quedan congelados, solo para retomarlo desde una copia.

Una sola fuente de verdad para quien retome el proyecto. La historia vive en CHANGELOG.md (no se lee entera) y lo estable en MEMORY.md.

## Estado actual

- `main` en GitHub (`gonzoblasco/rail-breaker`), publicada en GitHub Pages: Original (por defecto) + estilo **Paper diorama** elegible en Settings + arreglo de la intro + arreglo del parpadeo en la base de los objetos (contorno de `paper` en .16). Último `npm run test:gates`: 29/29 sobre `cba917c`. La rama `respaldo/paper-turno-18d` es anterior y puede borrarse cuando Gonzalo quiera.
- Medido el 23/12 sobre `596ddcc`: textos de `paper` >= 4,5:1 salvo tres casos de medición (`evidence/turn18d/crops_unreliable.png`); contorno vs piso >= 3,24; obstáculos L/R amarillo y crema; Original sin cambios en 20 pantallas a dos tamaños; selector 46/46; `src/sim` sin diff.
- Los tags de turno eran solo locales y se pierden con la sesión (GitHub rechazaba subirlos con 403).

## Pendientes abiertos

1. **Confirmar el parpadeo** (Gonzalo): recargar el juego publicado con Cmd+Shift+R, elegir Paper y mirar la base de los cilindros grises en la intro. Si sigue, mandar un video.
2. **Obstáculos en Paper** (Gonzalo): ver si el amarillo y el crema se distinguen en movimiento. Si no, ajustar el borde sin cambiar los colores.
3. **Estilo B, Speed prism:** siguiente en el orden aprobado (C hecho, B, A Golden hour). Empieza cuando Gonzalo lo pida; escribir las compuertas antes y listar todas las variables de color emparejadas.
4. **Gonzalo juega 10 minutos de punta a punta con audio** y anota fricciones. Es lo único que nadie más puede hacer y no gasta cuota.
5. **Prueba de oído del audio** (Gonzalo). Sin ella la mezcla no se puede declarar aprobada.
6. **Resumen de intentos de las zonas 4 a 6** con partidas humanas (Gonzalo).
7. **Parámetros de URL de test** `?seed`, `?pin`, `?legacy=1` dentro del build del juego: decidir si se quedan o se sacan.
8. **Hash de reconstrucción limpia** del build de un archivo (`dist-single/rail-breaker-<tag>.html`): no hay uno registrado.
9. **Prioridad entre proyectos:** decidir si Rail Breaker sigue o pasa a segundo plano frente a Rescue Express (repo aparte). Cambia cuánta cuota se gasta aquí.
10. **Propuesto, sin decidir:** arreglar la legibilidad del héroe y del aro, y seguir la hoja de ruta visual en pasos chicos en Medio (mundo y objetos, héroe y tren, sensación de velocidad con reducción de efectos, audio y menú).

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
| 28/12/2026 | Cierre del proyecto: guardado final y copia completa (ver `sesiones/2026-12-28-cierre.md`). |
| 23/12/2026 (noche) | Paper diorama publicado en `main`; parpadeo arreglado y publicado. |
| 23/12/2026 | Turnos 18c, 18, 19 y 18d; push de `3e04cf8`; respaldo de Paper en rama aparte. |
