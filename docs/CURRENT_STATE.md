# Stand 0.3.1
Alle zehn vorhandenen Testfälle am 21.12.2026 lokal mit Node.js erfolgreich ausgeführt (aus GitHub abgerufener und lokal rekonstruierter Code). Keine 3D-Engine, keine Veröffentlichung, keine iPhone-Tests. Budget 0 EUR. Nächster Schritt: kostenlose Engine und Lizenz prüfen, Version fixieren, Arena erstellen.

## 0.4
Grafikvorbereitung ergänzt. Drei neue Tests noch nicht ausgeführt. Insgesamt 13 Testfälle. Engine und echte iPhone-Prüfung offen.

## 0.5
Browser-Einstieg, Touchbuttons und Eingabebindung erstellt. Noch keine 3D-Darstellung, keine Veröffentlichung oder Browserprüfung. 13 Testfälle vorhanden. Nächster Schritt: Engine und Arena integrieren.

## 0.6 – Duell mit Stichwunden (Branch claude/duell-stichwunden)
Zwei Kämpfer (Ritter, Waffenknecht) im Burghof. Stich mit Zielwahl, Hieb, Block, Ausweichen. Bewegungen werden berechnet (Zwei-Knochen-IK, Federn, Schrittplanung), Sturz als Ragdoll. Stichwunden je Körperstelle mit Blutverlust und Folgen (Hinken, Einhändigkeit, Atemnot, Knien, Zusammenbruch). Platte lässt Stiche abgleiten, wenn keine Lücke offen ist. Tests mit Node.js ausgeführt; im Browser (Chrome, Software-Grafik) in Quer- und Hochformat angesehen. Echte iPhone-Prüfung und Bildrate offen.

## 0.7 – Bunter Dorfplatz (Branch claude/duell-stichwunden)
Neuer farbiger Stil, 3D-Dorfplatz statt Foto-Hintergrund, Einhandschwerter, Umhänge aus Stoffsimulation. Steuerkreuz, Schlag und Block nach Vorbild Fighting Underground: Schlagfolgen, Richtungsschläge, Sprung per Doppeltipp, perfekte Abwehr. 14 Trefferzonen mit Stich, Schnitt und Prellung; jede Stelle hat eigene Folgen (Hinken, Atemnot, Gurgeln, schwacher Arm, Schwert verlieren, Taumeln) und sichtbare Wunde. 140 neue geschichtete Töne. Alle 47 Tests bestanden; Quer- und Hochformat in Chrome mit Software-Grafik angesehen. Nicht geprüft: echtes iPhone, Bildrate, Töne nach Gehör.

## 0.8 – Menü, Modi und eigener Charakter (Branch claude/duell-stichwunden)
Hauptmenü, Einstellungen, VS-Karte und Editor im Stil von Fighting Underground (dort nur gelesen, nichts geändert). Modi: Liga (8 Gegner, zwei Gewinnrunden, danach stärker von vorn), Training (Gegner steht, blockt oder kämpft, kein Blutverlust), Massaker (Wellen von links und rechts, Ziel wechselt mit dem Steuerkreuz). Drei Charakterplätze mit Art, Farben je Rüstungsteil, Körperbau, Helmen, Helmzier, Schultern, Kragen, Umhang mit Muster und Wappen, sechs Schwertformen. Schwertformen sind nur Aussehen. Speichern im Browser des Geräts (localStorage, Schlüssel mu-*). Nicht übernommen: Story, Turnier, Geld/Upgrades, Englisch. 53 Tests bestanden; quer und hoch in Chrome mit Software-Grafik durchgespielt. Offen: echtes iPhone, Bildrate im Massaker, Klang nach Gehör.

## 0.8.1
Fehler behoben: Beim Start eines Kampfes stürzte die Bildschleife ab (Anzeige rechnete mit zwei Kämpfern, bevor sie da waren). Hände neu: Faust um den Griff, lockere linke Hand (handBauen in zubehoer.mjs), Hände des Modells eingezogen. Oberfläche für flache Bilder angepasst. Prüfung ab jetzt immer auch mit laufender Bildschleife.

## 0.9 – Flüssig, klar, Wunden im Mittelpunkt
Rangfolge des Besitzers: flüssig, clean wie eine Serie, realistische Wunden, packende Kämpfe. Kein Schmuck (Hörner, Umhang, Wappen usw. entfernt). Genau ein eigener Kämpfer (localStorage mu-held): Rüstung, Helm (jeder auf jede Rüstung), Farben, Körper, Schwert. Liga und Massaker mit zufälligen, stimmig gekleideten Gruppen (GRUPPEN in helden.mjs).
Technik: Farben der Figuren werden im Shader aus der Ruhelage berechnet (kein Farbbild, keine Nähte), Dorf/Bäume/Gras unbeleuchtet mit fest eingerechnetem Licht (backen in stage.mjs), Bild in voller Auflösung (senkt nur, wenn es messbar hilft), Zeitschritte ohne Rest (createTakt), Tempo 1,28 mit Einstellung, Zeitlupe nur beim letzten Treffer und perfekter Abwehr. Zeichenaufwand in Software-Grafik 2539 -> 889 ms, Rechnen 2,6 -> 0,3 ms je Bild.

## 0.9.1
Duelle schwerer: Gegner erkennen wiederholte Angriffe, brechen aus Trefferserien aus und kontern (lernt in fencer.mjs). Wer ohne Ausdauer schlägt, ist langsamer und schwächer (beide Seiten). Gemessen: reines Draufhauen auf Normal Gegner 5: 25 %, ab Gegner 6 fast 0 %.
Idee des Besitzers: Kampf gegen viele als Standard. Erst im Massaker ausprobieren (Abtrennen siehe 0.10).

## 0.10 – Abtrennen im Massaker
Nur Gegner im Massaker können Arme und Beine verlieren (Regel `trennt` in wounds.mjs; Platte braucht mehrere schwere Treffer). Bein ab: er stürzt, kriecht weg, verblutet. Schwertarm ab: Schwert fällt, er kniet und verblutet. Linker Arm ab: kämpft geschwächt weiter und verblutet. Darstellung in src/graphics/abtrennen.mjs (Schnittebene im Shader, Schnittfläche, fallendes Teil, beim Laden vorberechnet, etwa 3–5 ms je Schnitt am Testrechner). Schalter „Abtrennen“ in den Einstellungen; bei Blut „Aus“ immer abgeschaltet. 54 Tests bestanden, alle Modi in Chrome mit Software-Grafik durchgespielt. Offen: echtes iPhone, Klang nach Gehör.

## 0.10.1 – Figuren repariert
Ritter neu aufgebaut (tools/figuren/heilen.py): geschlossene, glatte Oberfläche, volle Oberschenkel, Knie, zwei Hüftplatten und Rock neu geformt; vorher fehlten die Innenseiten der Beine. Bei beiden Figuren hing der Brustkorb teilweise am Arm und verzog sich – Gewichte neu berechnet. Ausgangsmodelle stehen in der Git-Historie (6de5779). Geprüft in Chrome mit Software-Grafik: Angriffe von drei Seiten, dünner/dicker Körper, Abtrennen, alle Modi.

## 0.11 – Neue Schwertbewegungen, einfacher Editor
Acht neue Bewegungen aus freien CC0-Paketen (tools/bewegungen): weiter Rundhieb, Hieb von unten, tiefer Drehschlag, Sprung-Wuchtschlag, Überkopfhieb, Rückhand, Wirbel, Tritt. Jeder Befehl hat mehrere Schlagarten (ARTEN in fighter.mjs), nie zweimal dieselbe hintereinander; Gegner nutzen sie auch. Block + Schlag = Tritt, bricht die Deckung.
Auf Wunsch des Besitzers: gleicher Körperbau und gleiche Größe für alle, nur echte Farben (STAHL, ZIER, STOFF, LEDER in helden.mjs; `stimmig` erzwingt das, auch für alte Speicherstände), Schwerter ohne Farbwahl (src/graphics/schwerter.mjs, fünf fertige Entwürfe, je drei Netze). Schwierigkeit neu abgestimmt (Normal, ordentlicher Spieler: 83 % bei Gegner 1 bis 38 % bei Gegner 8). 56 Tests bestanden, alle Modi in Chrome mit Software-Grafik durchgespielt. Offen: echtes iPhone, Klang nach Gehör.

## 0.11.1
Massaker: nach jeder geschafften Welle volles Leben, volle Ausdauer, alle Wunden und Folgen weg (`heilen` in fighter.mjs). Große Ansage überdeckt die kleine Meldung nicht mehr. 57 Tests bestanden.

## Web-App über GitHub Pages
Manifest, App-Symbol, Vollbild ohne Ränder (src/app/web-app.css) und automatische Updates (sw.js, src/app/web-app.mjs). GitHub Pages soll den Branch claude/duell-stichwunden ausliefern: Jeder Push dorthin ist danach live. Die App erkennt neue Stände an `last-modified` und lädt nur im Hauptmenü neu, nie im Kampf oder Editor. Keine Versionsnummern nötig. Außerhalb von github.io (z. B. Claude-Vorschau) ist das Ganze inaktiv. In Chrome geprüft: Start, Update mit geändertem Code, kein Neuladen im Kampf, Start ohne Netz. Offen: echtes iPhone. Pages braucht bei kostenlosem GitHub ein öffentliches Repository; das stellt nur der Besitzer selbst um.

## 0.12 – Story: Auftrag vom König
Neue Kachel „Story“ im Menü. Erste Szene (src/spiel/story.mjs, AUFTRAG): in der Spielgrafik gefilmt, der eigene Kämpfer trifft den König, Rückblick bei Nacht auf den Schwarzen Ritter, Schwur, Schlusskarte. Antippen = weiter, sonst läuft sie von selbst; „Überspringen“ oben rechts. Neue Szenen: Liste mit Kamera, Text und Haltungen anlegen, `createSzene` spielt sie ab; `f.szene` in fighter.mjs überschreibt die Kampfhaltung. Krone = Helmart `krone` (nicht im Editor wählbar). Keine Sprachausgabe, die Prinzessin ist noch nicht zu sehen. 59 Tests bestanden, quer und hoch in Chrome angesehen; echtes iPhone offen.
Plan des Besitzers: Ritter rettet die Prinzessin durch mehrere Welten mit eigenen Gegnern. Erst Welt 1 perfekt, dann die nächste.

## 0.13 – Größere Karte, kein Feststecken am Rand
Duell/Training ±12 m (vorher 5,4), Massaker Spieler ±10 (4,2), Gegner ±15,4 (`FELD` in duel.mjs). Dorf nach beiden Seiten verlängert: Endhäuser 11 m nach außen, je Seite eine Hauskopie im selben Netz (village() in stage.mjs), mehr Wiese, Bäume, Büsche.
Am Rand (`amRand`, f.rand): Stöße nach außen gehen an den Angreifer zurück, 1,5-fache Erholung, 2× vor = am Gegner vorbeischlüpfen (kostet keine Kraft, auch kurz nach einem Treffer, kurz unverwundbar). Gegner nutzen das auch; Hinweis im Kampf. Gemessen, Start am Rand mit wenig Kraft (KI gegen KI, 160 Kämpfe): vorher 20 befreit (im Schnitt nach 18,5 s), jetzt fast alle (nach rund 3 s).


## 0.14 – Testmodus „Von hinten“
Eigene Kachel, Modus `frei` (src/duel/frei.mjs): Kamera schräg über der Schulter, freie Bewegung auf dem Platz (PLATZ), Blick immer zum Gegner, Rennen ab 3,4 m Abstand, 2× tippen in eine Richtung = ausweichen, Schläge je Richtung in `readFrei`. Gegner umkreist (createKreiser) und weicht seitlich aus. Schalter in den gemeinsamen Modulen ist `f.frei`/`m.frei`; Liga, Training, Massaker und Story laufen unverändert. Zufälliger Gegner, zählt nicht für die Liga. 66 Tests bestanden, quer und hoch in Chrome mit nachgestellten Berührungen gespielt; echtes iPhone offen.
Entscheidung des Besitzers steht aus: Kamera von hinten für die Story (Welt 1) übernehmen oder Seitenansicht behalten.

## 0.15 – „Von hinten“ ausgebaut (weiter Testmodus)
Auf Wunsch des Besitzers nach eigenem Ermessen verbessert, bleibt vorerst Test. Neu, alles nur mit `f.frei`: Rennhaltung (f.rw), Knopf „Weg“ (zusätzlich zum Doppeltipp), Ausweichen 0,29 s unverwundbar, Gegner holt vor dem ersten Schlag sichtbar aus (f.droht in createKreiser) mit rotem Warnzeichen (#warn), wer zuschlägt dreht langsamer mit, Treffer von der Seite/hinten umgehen die Deckung und sitzen tiefer (flanke in duel.mjs, gilt für beide), Schlag aus dem Rennen = Sturmhieb, Kameraschwenk am Anfang und Kreisen am Ende, Serie mit immer stärkeren Gegnern (mu-frei). 69 Tests bestanden, quer und hoch in Chrome angesehen. Offen: echtes iPhone.

## 0.16 – Kinn, Schwerthaltung, ruhigere Grafik
Plattenkörper mit fremdem, offenem Kopf: statt des losen Halsrings ein Kinnreff aus Stahl am Kopf (figure.mjs), Bart und gezackter Haubenrand stehen nicht mehr über. Menü und Editor: Schwert senkrecht (createSchau); Kampfhaltung etwas gerader. Plattenrüstung mit geglätteten Normalen. Weniger Last: Hügel und Hände gröber, Blutstropfen nur wenn sie fliegen, Stufe „Hoch“ rendert mit höchstens 2,5facher statt 3facher Auflösung. Gemessen in Chrome mit Software-Grafik: Liga 604.000 → 495.000 Dreiecke je Bild. 69 Tests bestanden. Offen: echtes iPhone (Bildrate nicht gemessen).

## Ein Hauptbranch
Auf Wunsch des Besitzers liegt das Spiel jetzt auf `main`; das ist die Hauptversion. GitHub Pages liefert noch `claude/duell-stichwunden` aus. Bis der Besitzer Pages auf `main` umstellt, denselben Stand auf beide Branches laden; danach kann `claude/duell-stichwunden` weg. Das ersetzt den früheren Hinweis zum Pages-Branch.
