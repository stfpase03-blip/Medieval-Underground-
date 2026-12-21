# Projektkarte
src/core/state.mjs: Spielzustand und Trefferverarbeitung.
src/combat/hit.mjs: Trefferereignisse und Validierung.
src/injuries/effects.mjs: abstrakte Verletzungseffekte.
src/mobile/quality.mjs: Grafikprofile.
tests/core.test.mjs: drei deterministische Tests, npm test.
AGENTS.md: Arbeitsregeln und Kostensperre.
docs/CURRENT_STATE.md: Stand.
docs/NEXT_TASK.md: nächster Auftrag.
Rendering und Simulation bleiben getrennt.

src/core/clock.mjs: feste Simulationsschritte, begrenztes Nachholen, Reset.
src/mobile/input.mjs: unabhängige Eingaben mehrerer Finger.
tests/clock.test.mjs und tests/input.test.mjs: fünf zusätzliche Tests.

src/core/duel.mjs: unabhängiger Duellzustand, Treffer am Gegner, Sieger.
tests/duel.test.mjs: zwei Duelltests.

src/graphics/viewport.mjs: skalierte Renderauflösung.
src/graphics/capabilities.mjs: WebGL2-Erkennung; separaten Prüfcanvas verwenden.
tests/graphics.test.mjs: drei Grafiktests.

index.html: Browser-Einstieg.
src/main.mjs: Initialisierung und Grafikprüfung.
src/mobile/game.css: mobile Oberfläche.
src/mobile/bind-controls.mjs: Pointer-Events und Eingabereset.
