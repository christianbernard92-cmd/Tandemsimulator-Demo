# Tandem

Ein webbasiertes 16-bit-2.5D-Spiel im alten **Wasserturm**. Erstelle deinen Charakter und erlebe eine Nacht im **Tandem**: **21:00 → 03:00 Uhr**. Triff die Leute, erfülle ihre Quests, zock, trink, sammle XP, Münzen, Erfolge & Rekorde – und jage den höchsten Nacht-Score.

## Starten

Einfach `index.html` im Browser öffnen – kein Build, kein Server nötig.
Alternativ mit lokalem Server (empfohlen fürs Handy im gleichen WLAN):

```
npx http-server -p 8123 .
```

## Spielprinzip

- **Charakter-Editor**: Frisur (inkl. Irokese), Haut-/Haar-/Shirt-/Hosenfarbe, Name – oder 🎲 für Zufall.
- Jede Aktion kostet **Zeit** und bringt **XP** in ihrer Kategorie. Erfüllte **Quests** lassen die Zeit springen.
- Jeder Levelaufstieg gibt **1€-Münzen**. Münzen gibst du am **L-Sofa** für **Skills** und im **Style-Shop** für **Hüte** aus.
- Um **03:00** endet die Nacht mit einem **Nacht-Score & Rang** (Bronze → LEGENDÄR). Danach: **nächste Nacht** mit neuen Quests & Events – Charakter & Fortschritt bleiben.

### Suchtfaktor-Features

- **12 NPCs** mit Charakter, **Freundschafts-Herzen** (❤️ wächst über Nächte) und **rotierenden Quests** (jede Nacht andere Aufgaben).
- **18 Erfolge** mit Münz-Belohnung + **persistente Rekorde** (Tetris, Darts, Kicker, Nacht-Score).
- **Zufalls-Events** pro Nacht: Happy Hour 🍻, Pizza 🍕, DJ-Set 🎶, Kicker-Turnier 🏆, Stromausfall ⚡ und „Mango ist los!" 🐶 (Maditas Hund einfangen).
- **Risiko**: zu viel Schwips → **Filmriss** 🥴 (du wachst auf der Toilette auf).
- Prozedurale **Chiptune-Musik** (🎵 an/aus), Konfetti, XP-Floats, herumlaufende NPCs mit Emotes.

### Orte & Aktivitäten

| Ort | Aktion | Kategorie |
|---|---|---|
| Bar | Bier, Kurzer, Cocktail, Wasser (Vorsicht: Schwips!) | Trinken |
| Sofa-Ecke | Konversation | Quatschen |
| Tischtennisplatte | Pong gegen KI (bis 5) | Tischtennis |
| Kicker | Timing-Spiel (Perfekt-Zone = Bonus 🪙) | Kicker |
| Arcade-Automat | Tetris (mit Hold-Funktion) | Tetris |
| Dartscheibe | Darts (3 Würfe, Bullseye = 50) | Darts |
| L-Sofa | Skills & Style-Shop | – |
| Treppe → draußen | Rauchen vor dem Turm-Eingang | – |
| Toilette | Schwips abbauen | – |

Außerdem: ein **geheimer Raum** … wer das Bücherregal findet, wird belohnt. 🤫

## Steuerung

- **PC**: Pfeiltasten/WASD laufen, `E`/Leertaste/Enter interagieren, Maus: Klick zum Laufen / auf Objekte & Leute klicken. Tetris: `C` = Hold.
- **Smartphone**: Tippen zum Laufen, auf Objekte/NPCs tippen, ★-Button für Interaktion. Minigames haben Touch-Steuerung.

Der Spielstand wird automatisch im Browser gespeichert (localStorage). Alte Spielstände werden automatisch übernommen.

## Technik

Vanilla JS + Canvas, keine Abhängigkeiten. Pixel-Art & Musik werden komplett prozedural erzeugt (keine Asset-Dateien).
