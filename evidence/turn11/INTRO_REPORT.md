# Turno 11 — Intro: antes / después

Solo se tocó la escena de intro (y el atajo de teclado para saltarla). Velocidades, puntaje, hitboxes, controles y simulación: sin cambios.

## 1. Capturas de la intro actual (cada 0,5 s) y problemas
Hojas: `intro_before_contact.png` (800×450) y `intro_before_contact_1366.png`; cuadros sueltos en `before/` y `before_1366/`.

| # | Problema observado (con evidencia) | Causa en el código |
|---|---|---|
| 1 | El tren ya está completo en pantalla en el cuadro 0,0 s, a velocidad constante. No hay entrada ni aceleración. | `introS=10+t*7`: posición lineal desde t=0 |
| 2 | Los "obstáculos" aparecen de golpe a los 3,5 s y quedan siempre a 30/46/62 unidades por delante del tren, así que el tren nunca llega a ellos: se ve rodando "con calma" cerca de obstáculos que no se tocan. | `fake()` dibuja en `introS+30/46/62`: se mueven con el tren |
| 3 | El héroe aparece de golpe a los 9,0 s (frame 9,5 s: primer plano enorme) y el golpe de martillo es solo un estallido: el obstáculo no se rompe ni deja escombros y sigue en pantalla hasta el final (cuadros 10–14,5 s). | golpe falso: `burst()` sin tocar el obstáculo |
| 4 | Dos cortes de cámara bruscos (4,5 s y 9,0→9,5 s) sin continuidad espacial. | 3 bloques de cámara separados |
| 5 | Árboles y pilares tapan al tren y al obstáculo (cuadros 2,0 / 2,5 / 4,0 s). | cámara lateral a 10 u de la ruta |
| 6 | Destello rojo periódico (~1,4 Hz) entre 6 y 9 s: problema de fotosensibilidad. | `doFlash('#ff3b30',.15)` con `sin(t*9)>.9` |
| 7 | Enter para saltar llevaba a "Select zone" en vez de al menú (error previo, confirmado en el archivo anterior). | el navegador "hace clic" en el botón Start que `toMenu()` acaba de enfocar |
| 8 | La marca amarilla del tutorial aparecía en las tomas de la intro. | `W.marker` de la zona 1 |

## 2. Qué se hizo
- **Guion determinista**: todo (tren, héroe, cámara, subtítulos) es función de `sceneT`; el mismo resultado a cualquier fps.
- **Tren**: nace a 34 u de la ruta (cola sobre rieles) (fuera de cuadro en todo aspect-ratio probado), arranca desde reposo con aceleración suave (curva S, aceleración máx. 2,4 u/s²), entra por el borde izquierdo a los ~3,8 s y atraviesa la escena.
- **Obstáculos reales de la intro**: Roadblock (L), Steel Barrier (R) y Stacked Blockade (S, 3 capas), fijos en la ruta (posiciones 68/78/88). Aparecen desde el primer cuadro (sin "pop").
- **Héroe**: entra desde el borde inferior izquierdo con boost, embiste el Roadblock (BOOST BREAK), martillea la Steel Barrier y rompe el Stacked en 3 golpes (LAYER 1/3, 2/3), con las mismas reacciones visuales y de audio que el juego (partículas, escombros, sacudida, destello blanco, sonidos `ram`/`hit`/`swing`). Luego se aparta de la vía y celebra.
- **Garantía**: el tren nunca pasa de (obstáculo − radio − 0,5 − 3,9 − 0,4) mientras haya un obstáculo en pie. En la práctica el margen mínimo medido es 5,7 u y el freno de seguridad nunca actuó.
- **Cámara**: un único movimiento continuo, sin cortes, con el borde izquierdo fijo según el aspect-ratio.
- **Saltar (Skip)**: `toMenu()` llama a `introEnd()`, que borra partículas, carteles, sacudida, destello, sonido de boost y el estado de la intro. Enter ahora usa `preventDefault()`.
- **Efectos reducidos**: el juego no tiene todavía una opción propia de "reducir efectos" (se verificó que no existe). Mientras tanto la intro respeta la preferencia del sistema `prefers-reduced-motion: reduce`: sin sacudida y sin destellos. Se eliminó el destello rojo periódico. En modo normal solo hay 3 destellos blancos (al romper cada obstáculo), separados ≥1 s.

## 3. Verificación (`verify_intro.json` / `verify_intro_verdict.json`, script `intro_verify.js`)
Corrida cuadro a cuadro a 60 fps en 800×450, 1366×768, 1280×720, 1024×768, 2560×1080 y 390×844:
- tren completamente fuera de cuadro en t=0 y su primer píxel visible está en el borde izquierdo;
- v(0)=0, aceleración máxima 2,4 u/s² (suave);
- primer cuadro del héroe fuera de pantalla, entra por un borde;
- distancia mínima tren–obstáculo en pie: 5,7 u (umbral 1,0); freno de seguridad: 0 activaciones;
- 3 obstáculos rotos por el héroe a 5,30 / 6,53 / 8,98 s; la intro termina sola a 14,22 s;
- el héroe nunca se superpone con el tren;
- Skip en 20 momentos × 5 vías de entrada (clic, Esc, Espacio, Enter, `act`): menú, sin restos, y el juego arranca normal después;
- reducir movimiento: sacudida=0 y destello=0 durante toda la intro; modo normal: 3 destellos blancos, ≥1 s entre sí.
Resultado: ver `verify_final.log` (copiado abajo en el informe).

## 4. Sin cambios en el juego
- Bots (casual estricto 40 semillas + competente con un error, zonas 2, 4, 5, 6): JSON **idéntico byte a byte** antes y después (y también idéntico al de referencia del turno 8).
- flow.js: 17/17.
- Un solo HTML, sin URLs, sin red.

## 5. Tarea lateral (solo lectura): skills y subagentes para conseguir assets de juego
Revisado: lista de skills de la sesión, `~/.claude/skills` (incluida la carpeta sincronizada), `~/.claude/plugins/synced/*` (engineering, marketing, product-management, cowork-plugin-management), carpetas `agents/` (no existe ninguna en disco), catálogo de plugins (`SearchPlugins`) y `SearchSkills`.
- **Skills instaladas/habilitadas**: ninguna sirve para buscar o conseguir assets de juego. Las más cercanas son `frontend-design` (diseño de UI, no assets), `deep-research` (investigación web general), `la-fabrica` (equipo de roles), y `docs/docx/pdf/pptx/xlsx` (documentos). `SearchSkills` con "game assets, 3D models, sprites, textures, sound effects" devolvió 0 resultados.
- **Subagentes disponibles** (tipos del sistema): `claude` (generalista), `claude-code-guide` (preguntas sobre Claude Code/API), `Explore` (búsqueda de solo lectura en el código), `general-purpose`, `Plan` (diseño de planes), `statusline-setup`, `web-fetch` (leer páginas públicas). Ninguno está pensado para encontrar o conseguir assets de juego. No hay definiciones propias en `.claude/agents` ni en los plugins.
- **Catálogo de plugins (no instalados, `enabled:false`)** que sí tocan assets de juego, todos de terceros y **generan** (no "buscan") contenido mediante servicios remotos:
  - **SpriteCook** — genera sprites, kits de UI, texturas y animaciones cortas, con skills para tilesets y para Godot (comunidad).
  - **CellCog** — genera imágenes, música, modelos 3D, "game assets", etc. desde texto (comunidad).
  - **Meshy** — genera modelos 3D, texturas, rigging y animación con la API de Meshy (partner).
  - **SoundWeaver** — 52 efectos de sonido de interfaz ya renderizados en WAV para proyectos web (comunidad).
  - Creative Claw (anuncios/video) no aplica.
  Para nuestra política habría que revisar antes las licencias de lo generado (los términos de cada servicio) y que su host sea alcanzable; no se ejecutó ni se instaló nada.
