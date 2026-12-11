# Hamsterheim 4M3

Ein Browser-Lernspiel zur Hamsterhaltung. In Kapitel 1 wählst du einen Dsungarischen Zwerghamster, einen Roborowski-Zwerghamster oder einen Goldhamster. Andy, der KI-Hamster von 4M3, erklärt, wie du Grundfläche, Höhe, Belüftung und Einrichtung planst. Wähle die Gehegegröße, platziere Zubehör auf zwölf Feldern, sichere schwere Teile und verteile erst dann die Einstreu. Größere Teile brauchen mehrere Felder. Der Napf kann aufs Mehrkammernhaus. Der Plan scrollt mit, hat Zoom, Verschieben, drehbare 3D-Ansicht und vier Seitenansichten. Im virtuellen Laden legst du geeignete Produkte in den Warenkorb und bestellst sie ohne Geld oder Punkte. Erst dann gehören sie zum Vorrat. Der Bauplan ist erst nach der Gehegebestellung sichtbar; Einkaufsliste mit offenen und bestellten Artikeln. Der Sandbereich bleibt von tiefer Buddeleinstreu getrennt. Für Roborowskis summiert das Spiel die tatsächlich platzierten Sandflächen bis zum Spielrichtwert von 2.000 cm²; zwei Schalen sind einzeln bestell- und aufstellbar. Andy erklärt Größen, Aufstellung und Selbstbau, und ein Reset benötigt eine Bestätigung. Die Buddelbox, Korkhöhle, Keramik- und Schieferplatte sind optional. Erst mit bestandener Checkliste zieht der Hamster ein.

**Spielbare Beta:** <https://4m3projects.github.io/hamster-simulation/>. Einzelspieler, ohne Anmeldung und Spielserver. Die tägliche Pflege und Fütterung sind noch nicht Teil des Spiels. Das Spielmodell ist vereinfacht; die Werte sind großzügige Lernziele, keine Rechtsschwellen. Quellen und Abweichungen zwischen Pflegestellen stehen direkt im Spiel.

## Lokal laufen lassen

```sh
python3 -m http.server 8760
node --test tests/*.test.cjs
```

Danach `http://localhost:8760/` öffnen. Es gibt keinen HTML-Download. Der Spielstand ist an den Browser und die Adresse gebunden.

## Pflege und Veröffentlichung

Entwicklungsstand: `index.html`, `model.js`, `app.js` und `style.css`; Spiellogik und Darstellung sind getrennt. Hilfe und Vermittlungsquellen werden mit der Oberfläche gepflegt. Nach Tests und Pull Request nach `main` die Webdateien ins Verzeichnis `hamster-simulation/` der 4M3-Hauptseite übernehmen, Vorschau und Katalog verlinken, öffentliche Dateien prüfen.

Spielstände: gemeinsamer lokaler IndexedDB-Vertrag `4m3-game-saves`, Namespace `hamster-simulation/hamsterheim`, meist Eintrag `aktuelles-gehege`. Gespeichert sind nur Hamsterart, Ansicht, Maße, gewählte Ausstattung einschließlich Warenkorb, Vorrat, Stützen, Einstreu und Kapitel. Keine Identitätsdaten, keine Übertragung. Die zentrale Speicherverwaltung benötigt noch die Registrierung des Spieladapters; ein laufendes Gehege bleibt direkt im Spiel fortsetzbar. Keine fremden Spielstände werden verändert.

Andy-Bild: öffentlicher 4M3-Teambestand. Gehege und Ausstattung: im Spiel gezeichnete Vektoren. Andys Begrüßung und Einkaufswarnungen erscheinen als große Sprechblasen. Das Vorlesen ist freiwillig und nutzt, sofern vorhanden, eine lokale deutsche Browserstimme. Andys Begrüßung, Ladenhinweis, Einkaufswarnung und Sand-Erklärung verwenden passende Animationen aus der öffentlichen [Sticker4M3-Galerie](https://4m3projects.github.io/sticker4m3/). Pro Szene wird nur die sichtbare Pose geladen; keine Kopie im Spiel-Repo. Die Bewegung kann pausiert werden. Bei verringerter Bewegung oder wenn das Bild nicht lädt, bleibt Andy als ruhiges Porträt sichtbar. Kein Konto, keine Übermittlung des Spielstands.

## Nach dem Einzug

Das fertige Gehege bekommt eine eigene bildschirmfüllende Spielansicht. Die
Einrichtung bleibt so erhalten, wie sie geplant wurde. 2D zeigt die Draufsicht,
3D das Gehege aus verschiedenen Blickwinkeln. Der Hamster erkundet das Zuhause
selbständig und bleibt zwischendurch im Mehrkammernhaus außer Sicht.
„Haus beobachten“ folgt dieser Szene. Der Browser kann natives Vollbild
ablehnen; die große Spielansicht funktioniert auch dann. Der Spielstand bleibt
lokal. Fütterung und tägliche Pflege sind noch nicht Bestandteil der Beta.
