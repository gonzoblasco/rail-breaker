# MEMORY · Rail Breaker: Zone Rush

## Resumen
Juego 3D de despejar un convoy, inspirado en Sonic, proyecto personal de Gonzalo. Se publica en GitHub Pages desde `main`.

## Stack
Vite + TypeScript, renderer WebGL1 propio. `src/sim` es puro (corre en Node). Verificación con Playwright y SwiftShader (solo valen números relativos).

## Decisiones vigentes
- Todo color y fuente vive en `src/theme/theme.ts`; Original es el estilo por defecto y debe quedar idéntico, porque es la referencia de los gates.
- Referencia de píxeles: original congelado, salvo la intro, que se compara contra la intro aprobada (`reference/SOURCE.md`).
- Orden de estilos aprobado: C Paper diorama, B Speed prism, A Golden hour.
- En `paper`, los obstáculos L/R son amarillo y crema (`liftContrast: false`), por elección de Gonzalo: es una excepción a la regla 3:1 de relleno.
- Solo assets CC0/MIT/Apache-2.0/BSD/OFL.

## Convenciones
- Trabajo directo en `main`, tags `<turno>-before/-after`.
- `npm run test:gates` es el único runner oficial (29 gates, ~50 min).

## Trampas conocidas
- Un push a `main` despliega el sitio (`.github/workflows/pages.yml`).
- El grosor de contorno debe ser < .20: a .20 la base del borde queda a la altura exacta del piso y parpadea.
- SwiftShader no muestra bien ese parpadeo en movimiento: pedir un video de una máquina real y mirarlo cuadro por cuadro.
- La pantalla de Settings cambia unos píxeles en cada redibujo: comparar contra un control con la misma cantidad de renders.
- Los módulos `@ts-nocheck` ocultan nombres faltantes: correr `tools/check-names.mjs`.
