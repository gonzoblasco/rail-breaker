# Turn 6 – Auditoría de presentación (5 ítems)

Estilo en una frase: juguete 3D low-poly con sombreado de 3 bandas y contornos oscuros, paleta caramelo saturada, UI azul marino con tipografía itálica inclinada y botones amarillos/rojos.

| Ítem | Antes | Evidencia | Después |
|---|---|---|---|
| Arte | PASS | 11 pantallas × 2 resoluciones (shots before_*/after_*): mismo contorno, paleta y UI en intro, menú, zonas, HUD, pausa, fallo, resultados | PASS |
| Animación | FAIL (fallo de golpe: sin reacción del héroe, sq=0, solo popup "MISS" + polvo) | anim_before.json / crop_before_miss.png | PASS: héroe se aplasta + 3 estrellas girando durante el bloqueo de 0.6 s (crop_after_miss.png) |
| Audio | FAIL (`duck` quedaba en true tras Reiniciar/Menú desde pausa → música al 30 % para siempre) | audio_before.json: restarted/toMenu/fail/retry/win duck=true | PASS: duck=false en todos (audio_after.json, audio_event_log.txt) |
| UI | FAIL (contraste botón rojo 2.5:1, "ZONE RUSH" 3.55:1, "NEW BEST!" 2.46:1; etiquetas 8–9 px en resultados y 11 px en HUD; "How to play" recortado a 800×450; aviso/objetivo se solapaban con popups) | ui_before.json, before_* | PASS (ui_after.json, after_*) |
| Onboarding | PASS | audit_onb.js: aviso de Roadblock t=0 s antes del 1.er ram (1.0 s); aviso de barrera t=2.3 s antes del 1.er golpe (3.8 s); aviso de gema en el mismo instante del pickup | PASS |

## Sonidos y estados de música (disparados en corrida real)
| Sonido | Evento | Visto en el log |
|---|---|---|
| ui / back | clic de botón / volver | sí |
| tick ×3, horn | cuenta atrás 3-2-1 y salida del convoy ("GO!") | sí |
| swing | clic izquierdo (balanceo) | sí |
| hit | golpe de martillo o capa de bloque apilado | sí |
| miss | golpe al aire | sí |
| ram | embestir Roadblock rápido | sí |
| thunk | embestir Roadblock lento ("TOO SLOW") | sí |
| clang | rebote en barrera reforzada | sí |
| ring (tono sube) | recoger anillo | sí |
| gem | recoger gema / marcador | sí |
| fix | recoger llave inglesa | sí |
| charge / fizzle | usar carga de poder con / sin objetivos | sí |
| pop | cadena ≥3 y fuegos artificiales | sí |
| stall | sobrecalentamiento | sí |
| warn | convoy a < 4.5 s del obstáculo | sí |
| win / fail | fin de nivel | sí |
| boost (bucle continuo) | mantener Espacio | sí (boostSnd true/false) |
| boom, go | NO se usan en ningún evento (código muerto) | no disparados |

Música: `menu` (intro y menú), `play` (nivel; +tensión cuando el convoy está a < 8 s), `win` (resultado y final), `off` (pantalla de fallo → silencio).
Sonido OFF: master gain = 0 y 0 nodos de SFX creados. Pausa: música continúa al 30 % (duck) y se restaura al reanudar. Reiniciar/Retry/Menú: música y duck correctos (arreglado).

## Pendiente para después
- Intro en silencio hasta el primer gesto del usuario (política de autoplay del navegador).
- Quitar `boom` y `go` (código muerto).
- Anillo: una sola partícula + popup "+10" (suficiente pero discreto).
- Sin aviso visible de ESC (pausa) dentro del HUD; solo está en "How to play".
- Héroe pequeño a 800×450: las poses del héroe se leen poco; los popups de texto llevan el peso.
- Victoria/derrota: reaccionan cámara, flash, texto y partículas, pero el héroe no cambia de pose.
