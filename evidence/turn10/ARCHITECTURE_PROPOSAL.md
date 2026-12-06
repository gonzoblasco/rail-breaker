# Rail Breaker — Turno 10: auditoría, factibilidad y arquitectura (el juego NO se modificó)

md5 de index.html antes y después: `edf31a14db19067a2c1b10a88ede1e1e` (84 720 bytes, última edición turno 9). flow.js: 17/17 PASS.

## 1. Cómo está organizado hoy
| Capa | Hoy |
|---|---|
| Archivo | 1 solo `index.html` (868 líneas): helpers(98) WebGL(107) audio(198) niveles(263) estado(325) partículas/fx(340) gameplay(349) render(512) intro+final(739) UI(790) |
| Render | WebGL1 propio, sin librería de terceros. 1 programa de shader, luz cel de 3 bandas, contorno por casco invertido (#0b1e5b, 0.12), piso a cuadros en el fragment shader, niebla, canvas con alpha premultiplicado sobre cielo CSS. Canvas 2D `#fx` para popups. HUD en HTML/CSS |
| Costo de escena | ~816 draws y ~86 k triángulos por frame en zona 4 (sin instancing) |
| Lógica | `simStep(dt)` determinista + `updateView()`; hook `window.__dbg.step(dt)` y `__seed(n)` |
| Bots | `tests/bot.js` (`runBot(level,opts,seed)`): casual estricto (reacción .40–.55, sin boost/gema/desvío, 40 semillas) y competente (reacción .22, boost, desvío, gema) |
| Tests | Playwright 1.63 + Chromium con SwiftShader; `flow.js` (17 checks), `bots8.js` (grilla zonas 2,4,5,6), `contact.js`, `palette.js` |
| Datos | tabla `LV` (segs, tipos, velocidad, gracia, medallas), `SAVE` en localStorage |

## 2. Proyecto modular propuesto (three.js + TypeScript + Vite)
```
rail-breaker/
  package.json, vite.config.ts, tsconfig.json
  src/
    sim/        # PURO, sin DOM ni GL: simStep, obstáculos, tren, puntaje, RNG con semilla
    data/       # levels.ts (LV), palettes.ts, balance.ts
    bots/       # bot.ts (casual/competente) — importa solo sim/
    render/     # scene.ts, materials/ (cel+outline), post/ (grade, bloom, speedlines), quality.ts
    audio/      # sintetizador actual, aislado
    ui/         # HUD, menús, pantallas (DOM/CSS)
    app/        # main.ts: bucle, estados, guardado, contador de fps
  tests/        # vitest (sim+bots, rápido, sin navegador) y e2e/ (flow.ts Playwright)
  assets/       # modelos (glTF), texturas, HDR, audio, con LICENSES.md por archivo
  tools/        # build del single-file opcional (vite-plugin-singlefile)
```
Por qué: separar `sim/` del render permite correr los bots en Node en milisegundos y garantiza que cambiar el aspecto nunca cambie la dificultad (lo que pasó en los turnos 8 y 9, ahora verificable de forma automática).
Versiones vistas en el registro (solo consulta, sin instalar): three 0.187.0, vite 8.4.1, typescript 7.0.2, vitest 5.1.2, postprocessing 6.39.6.

## 3. Plan de migración (cada paso con puerta de calidad)
Puerta de calidad en TODOS los pasos: resultados de bots idénticos a `bots8_before.json` (casual Z4 100 %, Z5 83 %, Z6 57 %; competente 100 %) y flow 17/17.
0. **No cambia nada visible.** Vite + TS configurados; el `<script>` actual se mueve tal cual a `src/legacy.js` y se importa. Build single-file. Comparar capturas píxel a píxel (misma semilla, `__dbg.step`) y resultados de bots → idénticos.
1. Extraer `sim/` + `data/` a TS puro (sin tocar render). Bots corren en vitest; deben dar la misma tabla, número a número.
2. Extraer audio y UI (sin cambio visible).
3. Reemplazar el render WebGL1 por three.js con materiales que reproducen el cel de 3 bandas + contorno. Imágenes comparadas con tolerancia; sim intacta, bots idénticos por construcción.
4. Efectos cinematográficos detrás de `quality.ts` (sección 5), uno por commit, cada uno medido con el contador de fps.
5. Assets externos (modelos, HDR) solo con licencia aceptable y registrados en `LICENSES.md`.

## 4. Costo relativo de efectos (solo en memoria)
Entorno: **sin GPU real** (SwiftShader, rasterizador por CPU limitado por relleno de píxeles). Sirven los ratios y el ranking, no los ms absolutos. Medición intercalada en una sola página (8 rondas × 4 frames, mediana), zona 4, escena actual = 100 %.

| Efecto | 800×450 ms | vs base | 1366×768 ms | vs base |
|---|---|---|---|---|
| Base | 16.5 | 100 % | 31.2 | 100 % |
| Copia a FBO (costo de cualquier post) | 14.9 | ~90 % | 28.7 | ~92 % |
| Tone mapping + color grading | 16.8 | +2 % sobre FBO: +13 % | 34.6 | +11 % |
| Cambio de FOV (50/57/70) | 16.2/16.5/17.3 | ≈ 0 | 31.3/30.9/32.1 | ≈ 0 |
| Speed lines | 17.2 | +4 % | 35.3 | +13 % |
| Bloom (bright + 3 niveles blur) | 20.8 | +26 % | 46.4 | +49 % |
| IBL (2 lecturas de textura/píxel) | 21.6 | +31 % | 46.4 | +49 % |
| Sombra falsa (blob, ya en el juego) | 0 extra | 0 | 0 | 0 |
| Sombra real: solo pasada de profundidad 1024² | 11.2 | +68 % | 11.2 | +36 % |
| Sombra real: pasada + muestreo PCF 4 taps | 36.7 | +122 % | 66.6 | +113 % |
| Desenfoque de movimiento (12 taps) | 28.7 | +74 % | 68.5 | +120 % |
| Oclusión ambiental (12 taps medio-res) | 27.6 | +67 % | 68.6 | +120 % |
| Stack cinematográfico (bloom+MB+lines+grade) | 43.4 | 2.6× | 111.2 | 3.6× |
| Idem + SSAO | 59.8 | 3.6× | 160.3 | 5.1× |

Lecturas: (a) FOV es gratis: ya lo usamos en boost. (b) Las líneas de velocidad y el grading son baratos; bloom es el efecto de "glow" más rentable. (c) Motion blur y SSAO cuestan lo mismo que renderizar la escena otra vez o más: por defecto apagados, o solo en nivel Alto. (d) La sombra real cuesta por los 671 draws que se re-dibujan: sombra falsa + AO horneado da el 80 % del look. (e) Con three.js y instancing/merge de geometría, los 816 draws pueden bajar mucho, lo que paga parte del presupuesto de efectos. (f) La varianza entre cargas de página fue alta en pruebas anteriores (16→32 ms); por eso esta corrida es intercalada, pero igual hay que confirmar en hardware real.

**Plan de contador de fps en pantalla**: tecla F3 (o `?fps`) muestra fps, ms de frame (media y p95 de 120 frames) y calidad actual; con `performance.now()` por frame, sin `getError` ni `readPixels`; en GPUs con `EXT_disjoint_timer_query` se agrega ms de GPU. Calidad automática: si p95 > 22 ms por 2 s baja un nivel; si < 12 ms por 10 s sube uno (con histéresis). El contador se registra junto al log de intentos para comparar equipos.

## 5. Fuentes de assets alcanzables (sin descargar ni instalar nada)
Sondeo HEAD / dist-tags desde este contenedor (entorno "Default": red limitada, gestores de paquetes permitidos, sin hosts extra):
| Fuente | Alcanzable | Nota |
|---|---|---|
| registry.npmjs.org | Sí | three, vite, typescript, vitest, postprocessing |
| PyPI (index), crates index | Sí | herramientas de conversión (p. ej. gltf) |
| raw.githubusercontent.com | Sí | solo archivos sueltos |
| github.com / codeload | No (400) | no se pueden bajar repos/zip |
| Poly Haven, ambientCG, Kenney, OpenGameArt, Freesound, Sketchfab, itch.io, jsDelivr, unpkg, Hugging Face | No (bloqueados) | habría que pedir agregar hosts o aportar los archivos |

Licencias aceptables: **CC0**, MIT, Apache-2.0, BSD, OFL (fuentes), CC-BY solo con atribución registrada en `LICENSES.md`. No aceptables: CC-BY-NC, CC-BY-ND, GPL en el bundle, "gratis para uso personal", cualquier asset sin licencia clara o con marcas de terceros. Regla propia: personajes, nombres y logos originales; los assets externos son solo materia prima (texturas, HDR, sonidos) y se registran con URL, autor, licencia y fecha. Para el estilo actual, lo más seguro sigue siendo generar la geometría y el audio por código.

## 6. Niveles de calidad y reducción de efectos (fotosensibilidad)
| Nivel | Contenido | Costo aprox. (ratio) |
|---|---|---|
| Bajo | Render actual, sin post, sombra falsa, DPR 1 | 1× |
| Medio | + tone mapping/grading, speed lines suaves, FOV boost | ~1.15× |
| Alto | + bloom, IBL barato, AO horneado | ~1.8× |
| Ultra | + motion blur por cámara, sombra real de una cascada | ~3×+ (solo si el fps medido lo permite) |
Auto = según el contador de fps (sección 4); el jugador puede fijarlo en Ajustes.

**Reducir efectos (fotosensibilidad)**, interruptor aparte en Ajustes y respetando `prefers-reduced-motion`:
- sin destellos ni flashes de pantalla; el flash de choque/boost se sustituye por un cambio de color suave;
- bloom limitado y sin parpadeo; speed lines y motion blur apagados; FOV fijo (sin zoom de boost);
- sin sacudida de cámara; nada que cambie de brillo más de 3 veces por segundo (criterio WCAG 2.3.1);
- se mantienen las señales de jugabilidad con formas y rayas (no solo color), así que la dificultad no cambia;
- el estado se guarda en `SAVE` y el aviso aparece en la pantalla inicial.

## 7. Paleta y contraste por zona (ratios de contraste; umbral de objetos 3:1)
| Zona | Cielo→horizonte | Piso a cuadros | Cuadros entre sí | Héroe/piso | Anillo/piso | Riel/piso | Obstáculos L / R / S vs piso |
|---|---|---|---|---|---|---|---|
| Z1 Sunny Meadow | 2.31 | #52d35a/#3fb84c | 1.32 | 1.03 | 1.35 | 1.55 | 3.13 / 3.20 / 3.09 |
| Z2 Coral Coast | 1.90 | #f7dc8f/#ebc872 | 1.20 | 1.55 | 1.07 | 2.47 | 3.30 / 3.27 / 3.10 |
| Z3 Neon Speedway | 4.46 | #2b2b66/#363680 | 1.22 | 4.23 | 7.31 | 2.64 | 4.45 / 3.53 / 3.27 |
| Z4 Crystal Caverns | 4.30 | #41627d/#4a7391 | 1.27 | 2.03 | 3.51 | 1.27 | 3.07 / 3.14 / 3.09 |
| Z5 Cloud Citadel | 2.08 | #f4f8ff/#d9e6ff | 1.18 | 1.98 | 1.15 | 3.17 | 3.14 / 3.16 / 3.08 |
| Z6 Scrap Foundry | 4.00 | #5c4b45/#4a3b36 | 1.29 | 3.31 | 5.73 | 2.07 | 3.49 / 3.16 / 3.23 |
Hallazgos para el nuevo arte: (1) Z1 héroe/piso 1.03, Z2 anillo/piso 1.07 y Z5 anillo/piso 1.15 son los puntos débiles (el color solo no alcanza; se resuelve con contorno/luz de borde en el nuevo render); (2) Z4 riel/piso 1.27 (el riel casi desaparece en la cueva); (3) los obstáculos están en 3.07–3.49 en todas las zonas, justo sobre el umbral: con grading más fuerte hay que re-medirlos antes de fijar el look. Datos en `palette.json`; UI en la sección `ui` del mismo archivo.
