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

## Duell (ab 0.6, das läuft im Spiel)
src/main.mjs: Ablauf, Kamera, Zeitlupe, Ereignisse.
src/duel/fighter.mjs: Zustand und Ganzkörper-Animation eines Kämpfers. src/duel/ragdoll.mjs: Sturz. src/duel/duel.mjs: Treffer, Parade, Rüstung, Sieg. src/duel/math.mjs: Rechenhelfer.
src/injuries/stab-wounds.mjs: Regeln der Stichwunden (reine Logik).
src/ai/fencer.mjs: Gegner mit drei Stufen.
src/graphics/stage.mjs: Burghof, Licht, Schatten. figure.mjs: Modell, Schwert, Wundstellen. blood.mjs: Blut am Körper, Tropfen, Flecken.
src/audio/sound.mjs: Töne. src/mobile/duel-controls.mjs: Touch und Tastatur.
tests/stab-wounds.test.mjs, tests/duel-simulation.test.mjs: Regeln und 30 simulierte Kämpfe.
