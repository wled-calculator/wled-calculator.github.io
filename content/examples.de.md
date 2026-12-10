# Beispiele: Berechnungen Schritt für Schritt

Hier betrachten wir einige Beispiele, wie man die Stromversorgung eines mit WLED gesteuerten adressierbaren LED-Streifens mit dem WLED Calculator auslegt. Dabei gehen wir von einfachen zu komplexeren Beispielen. Die Ergebnisse rechnet diese Seite live mit demselben Rechenkern wie der Rechner; „Im Rechner öffnen“ übernimmt alle Eingaben.

> Achtung: Diese Beispiele haben keinen Anspruch auf Vollständigkeit und sollen nur einige Ideen erläutern, die Sie in Ihrem Aufbau anwenden können.

## Beispiel 1: Ein einfacher LED-Streifen (3 Meter mit 30 LEDs/Meter) {#Example1}

**Aufgabe:** Man möchte einen einfachen LED-Streifen mit 3 Meter Länge und 30 LEDs/Meter realisieren. Das Netzteil soll in der Nähe des LED-Streifens im Abstand von ca. 50 cm platziert werden. Es soll die volle Helligkeit des Streifens ausgenutzt werden. Man entscheidet sich aus Kostengründen für einen einfachen WS2812B-5-V-Streifen.

![Beispiel 1: Aufgabe – Netzteil, Controller und 3 m LED-Streifen](example1_1)

**Lösung:** Bei 3 Meter Länge und 30 LEDs/m müssen insgesamt 90 LEDs angesteuert werden. Man gibt die Daten in den Rechner ein und erhält das Ergebnis:

::calc led=ws2812b-5v&m=3&d=30&c=rgb&w=50&std=eu&vd=0.4

Der LED-Stromverbrauch beträgt maximal 3,70 A. Zusätzlich werden typisch ca. 0,5 A für den WLED Controller notwendig sein. Damit muss das Netzteil mindestens 4,2 A liefern können. Angenommen, man verwendet ein 10-A-Netzteil (50 Watt), das man für mögliche spätere Erweiterungen mit Reserve angeschafft hat. In diesem Fall ist unbedingt eine Sicherung zu verwenden. Die vom Rechner vorgeschlagene Sicherung hat 5 A Nennwert. Der Leitungsquerschnitt muss dabei mindestens 0,34 mm² betragen. Der Rechner sagt ferner, dass eine Einspeisestelle am Beginn des LED-Streifens ausreicht.

Die Sicherung kann in einem separaten Sicherungshalter integriert werden:

![Beispiel 1: Sicherung in einem separaten Sicherungshalter in der Zuleitung](example1_3)

Oder wenn z. B. ein Controller mit Sicherungsmöglichkeit verwendet werden soll (wie z. B. ein [ABC! WLED Controller Board V43](https://shop.myhome-control.de/ABC-WLED-Controller-5-24-V)), kann die Sicherung direkt im Controller verwendet werden.

![Beispiel 1: Sicherung direkt im Controller](example1_4)

Als Ergänzung wird gezeigt, was sich ändert, wenn der Abstand zwischen dem Netzteil und dem LED-Streifen auf 1,50 m vergrößert wird. In den Ergebnissen ändert sich nur der empfohlene Kabelquerschnitt von 0,34 mm² auf 1 mm². Diese Änderung ist notwendig, um den Spannungsabfall über die Zuleitung gering zu halten:

::calc led=ws2812b-5v&m=3&d=30&c=rgb&w=150&std=eu&vd=0.4

## Beispiel 2: Ein 75-Zoll-TV soll Ambilight bekommen, insgesamt 152 LEDs vom Typ SK6812 RGBNW {#Example2}

**Aufgabe:** Man möchte seinen 75-Zoll-TV mit Ambilight ausstatten (für Details siehe z. B. das [Hyperion-Projekt](https://hyperion-project.org/forum/)). Die LEDs möchte man dabei mit WLED steuern. Für eine bessere Farbwiedergabe wählt man als LED-Typ SK6812 NW. Man entscheidet für sich wie viele andere auch, dass 30 LEDs/Meter ausreichen. Das Netzteil und den WLED Controller möchte man unter (oder hinter) dem Fernseher platzieren (ca. 50 cm Abstand zu den LEDs).

![Beispiel 2: Aufgabe – LED-Streifen rund um einen 75-Zoll-Fernseher](example2_1)

**Lösung:** Ein 75-Zoll-TV hat die Seitenlängen ca. 167 cm × 94 cm. Mit 30 LEDs/Meter kann man also auf eine lange Seite 49 LEDs und auf eine kurze Seite 27 LEDs platzieren. Insgesamt sind es 49 × 2 + 27 × 2 = 152 LEDs. Man gibt die Daten in den Rechner ein, vergisst dabei nicht „RGB Weiß + Weiß“ zu wählen und erhält das Ergebnis:

::calc led=sk6812-rgbw-5v&n=152&d=30&c=rgbw&w=50&std=eu&vd=0.4&inj=20.20

Dabei fällt auf, dass der Rechner 2 Einspeisungen empfiehlt, um die volle Helligkeit bei „RGB Weiß + Weiß“ zu ermöglichen: am Anfang und am Ende des Streifens. Die Ergebnisse bzgl. empfohlenem Leitungsquerschnitt und Absicherung gelten also nur für den Abschnitt zwischen dem Netzteil und der Stromverteilung. Für die Auslegung nach der Stromverteilung geben wir im Schritt „Einspeisungen“ an, dass von der Stromverteilung bis zum LED-Streifen am Anfang und am Ende nur ein kurzes Stück von 20 cm liegt. Jede Einspeisung kann also mit 0,34 mm² realisiert werden und muss mit einer 5-A-Sicherung abgesichert werden. Das Ergebnis ist im Bild dargestellt:

![Beispiel 2: zwei abgesicherte Einspeisungen am Anfang und am Ende des Streifens](example2_4)

Die Sicherungen können im Kabel integriert werden.

## Beispiel 3: 18 Meter WS28xx-RGB-FCOB-Streifen 24 V (720 LEDs/m), mehrere Netzteile {#Example3}

**Aufgabe:** In einem Zimmer soll unter der Decke ein RGB-FCOB-LED-Streifen als Ambientebeleuchtung eingesetzt werden. Die Zimmergröße beträgt 5 m × 4 m. Es soll ein WS28xx-FCOB-Streifen mit 720 LEDs/m eingesetzt werden. Das Netzteil muss im Zimmer unten, also im Abstand von ca. 2 m zum LED-Streifen, platziert werden.

![Beispiel 3: Aufgabe – Streifen unter der Decke eines Raums von 5 m × 4 m](example3_1)

**Lösung:** Es müssen insgesamt (5 + 4) × 2 = 18 Meter LED-Streifen verlegt werden. Bei RGB-FCOB-Streifen mit der Angabe 720 LEDs/m sind pro Meter 240 LEDs jeder Farbe (R, G, B) vorhanden. Daher zählen wir wie bei Streifen mit einzelnen LEDs 240 LEDs pro Meter. Bei 18 Metern ergeben sich 18 × 240 = 4320 „RGB“-LEDs. Bei 24 V darf der Spannungsabfall höher sein, wir wählen 700 mV:

::calc led=cob-rgb-24v&m=18&d=240&c=rgb&w=200&std=eu&vd=0.7&inj=200.1100.200

Das Ergebnis zeigt, dass man insgesamt knapp 18 A braucht und 3 Einspeisungen realisieren muss: am Anfang, am Ende und in der Mitte. In der Mitte bedeutet in diesem Fall in der gegenüberliegenden Ecke des Raums. Würde man das Ganze mit einem Netzteil realisieren wollen, würde die Länge der Stromleitungen vom Netzteil zur jeweiligen Einspeisestelle 2 m, 11 m und 2 m betragen (siehe Einspeisungen oben). Dabei fällt auf, dass für die Mitteneinspeisung ein sehr dickes Kabel gebraucht wird, um den Spannungsabfall klein zu halten, und man trotzdem 700 mV überschreitet. Wir entscheiden uns deswegen, in der gegenüberliegenden Ecke des Raumes ein weiteres Netzteil zu platzieren. Somit versorgt jedes Netzteil nur die jeweilige Hälfte des LED-Streifens, dabei jeweils 4,5 Meter davon in jede Richtung:

![Beispiel 3: zwei Netzteile in gegenüberliegenden Ecken, je 9 m Streifen](example3_4)

Somit versorgt jedes Netzteil 9 Meter LED-Streifen, also müssen pro Netzteil im Rechner 2160 LEDs eingegeben werden:

::calc led=cob-rgb-24v&m=9&d=240&c=rgb&w=200&std=eu&vd=0.7&inj=10.10

Die Leitung vom Netzteil zum LED-Streifen muss also 1,5 mm² haben und wird mit einer 10-A-Sicherung abgesichert. Der Rechner schlägt zwei Einspeisungen vor, einmal am Anfang und einmal am Ende des LED-Streifens. Bei uns versorgt ein Netzteil zwei Stücke LED-Streifen, was vom Stromverbrauch her aber dasselbe ist. Daher kann man die Vorgaben des Rechners bzgl. der Einspeisungen übernehmen: Jede Einspeisung wird kurz ausgeführt, muss mindestens 0,34 mm² haben und wird mit einer 5-A-Sicherung abgesichert:

![Beispiel 3: Einspeisungen je Netzteil mit 5-A-Sicherungen](example3_7)

Noch vier Themen müssen angesprochen werden:

- An den roten Punkten muss die 24-V-Leitung am LED-Streifen durchtrennt sein. Damit wird sichergestellt, dass kein Strom aus einem Netzteil in das andere Netzteil fließen kann, um den störungsfreien und sicheren Betrieb der Netzteile zu gewährleisten.
- Der Standby-Stromverbrauch liegt insgesamt bei ca. 10 Watt (siehe Ergebnisse des Rechners). Daher sollte man Relais einsetzen, um Strom zu sparen und die Umwelt zu schonen.
- Die Anzahl der „äquivalenten“ physikalischen RGB-LEDs beträgt wie oben berechnet 4320 Stück. Da bei 24-V-Streifen meistens 12 davon in einer logischen Gruppe sind (das sehen Sie an der Anzahl der Trennstellen im Streifen pro Meter), beträgt die Anzahl der logischen LEDs 360 Stück. Diese können alle von einem Controller angesteuert werden; man gibt in der WLED-Software die Anzahl der LEDs als 360 an.
- Die Stromverteilung kann man direkt an jedem Netzteil machen, dann gehen von jedem Netzteil 4 Leitungen nach oben, also jeweils +24 V und GND für jeden 4,5-m-LED-Abschnitt (1080 LEDs). Für jedes Segment kann man das mit dem Rechner wie folgt berechnen:

::calc led=cob-rgb-24v&m=4.5&d=240&c=rgb&w=200&std=eu&vd=0.7

Das Ganze kann man dann z. B. mit einem Controller, zwei 24-V-Relaisboards und 4 × 5-A-Sicherungen von [MyHome-Control](https://shop.myhome-control.de) realisieren:

![Beispiel 3: Umsetzung mit Controller, zwei Relaisboards und vier Sicherungen](example3_9)

Ein Aspekt, nämlich die negative Wirkung von Masseschleifen, wurde in diesem Beispiel nicht behandelt. Schauen Sie dafür das nächste Beispiel an.

## Beispiel 4: 2 × 20 Meter WS2811-LED-Streifen für eine Bowlingbahn; EMV: Vermeidung von Masseschleifen {#Example4}

**Aufgabe:** Es soll eine Bowlingbahn von beiden Seiten jeweils mit einem RGB-LED-Streifen beleuchtet werden. Die LED-Streifen auf beiden Seiten sollen immer synchron leuchten. Die Bahn hat ca. 20 m Länge und ca. 1 m Breite. Da es bereits eine recht gute weiße Beleuchtung gibt, entscheidet man sich für RGB-Streifen ohne separate weiße LEDs. Man möchte aber die Möglichkeit haben, die LEDs auch mit voller Helligkeit als RGB-Weiß zu betreiben.

![Beispiel 4: Aufgabe – Bowlingbahn mit Streifen auf beiden Seiten](example4_1)

**Lösung:** Man setzt WS2811-RGB-Streifen mit 30 LEDs/m ein. Damit hat man 600 LEDs (= 20 m × 30 LEDs/m) pro Seite. Gibt man diese Angaben in den Rechner ein, ergibt sich ein Strombedarf von 8,13 A pro Seite und es muss von vorne und von hinten eingespeist werden:

::calc led=ws2811-12v&m=20&d=30&c=rgb&w=50&std=eu&vd=0.9&inj=50.2000

Wenn das Netzteil vorne platziert wird, beträgt die Länge der Zuleitung nach hinten für jede Seite ca. 20 Meter:

![Beispiel 4: Netzteil vorne, Zuleitung von 20 m nach hinten](example4_4)

Damit wäre ein sehr hoher Querschnitt der Leitung notwendig (6 mm²), um den Spannungsabfall ausreichend gering zu halten (siehe Einspeisungen oben).

Als Alternative käme ein zweites Netzteil in Betracht, das hinten platziert werden könnte und direkt von dort aus die zweite Hälfte beider LED-Streifen versorgen würde. Dafür würde man in der Mitte beider Streifen die 12 V trennen (aus Sicherheitsgründen, damit beide Netzteile entkoppelt sind):

![Beispiel 4: zweites Netzteil hinten, 12 V in der Mitte getrennt](example4_5)

Jedoch muss dabei noch ein potenzielles Problem betrachtet werden: Es ist eine durchgehende GND-Verbindung vorhanden, die quasi die ganze Fläche der Bowlingbahn umfasst. Damit entsteht eine sogenannte Masseschleife, also eine durch die Masseverbindung ausgebildete niederohmige großflächige Schleife. Solche Masseschleifen sind aus EMV-Sicht problematisch, da über sie sehr leicht Störungen in den Stromkreis eingekoppelt werden. Das kann zu Störungen der LEDs führen. Andererseits ist eine durchgehende Masseverbindung aller Komponenten für den Betrieb notwendig. Das Problem kann z. B. dadurch gelöst werden, dass man am hinteren Ende für jede Seite ein eigenes Netzteil verwendet:

![Beispiel 4: je ein eigenes Netzteil pro Seite hinten, keine Masseschleife](example4_6)

So bleiben alle relevanten GND-Verbindungen vorhanden, es wird jedoch keine Masseschleife ausgebildet.

Nun können alle Leitungen ausgelegt werden. Das erste Netzteil vorne (PSU1) versorgt zwei Streifenhälften mit je 300 LEDs. Das zweite und das dritte Netzteil (PSU2 und PSU3) versorgen auch jeweils 300 LEDs. Wir berechnen also pro Streifenhälfte (je 300 LEDs) die notwendige Leitung und Sicherung:

::calc led=ws2811-12v&m=10&d=30&c=rgb&w=50&std=eu&vd=0.9

Es reicht also jeweils eine 0,34-mm²-Leitung mit einer 5-A-Sicherung. Der Leitungsabschnitt zwischen PSU1 und der Stromverteilung zu beiden LED-Streifen muss jedoch größer dimensioniert werden. Bei einem 10-A-Netzteil ist der Querschnitt mit 1,5 mm² gut dimensioniert und durch den Überlastschutz des Netzteils typischerweise gut geschützt. Für mehr Sicherheit, oder wenn das Netzteil deutlich mehr als 10 A liefern kann, kann hier eine Sicherung eingesetzt werden.

Zur Vollständigkeit: Die Datenleitungen der beiden Streifen können an einen Datenausgang des WLED Controllers angeschlossen werden, da beide Streifen immer synchron arbeiten sollen.

Auf dem nächsten Bild ist beispielhaft eine Realisierung mit einem [ABC! WLED Controller (5–24 V)](https://shop.myhome-control.de/ABC-WLED-Controller-5-24-V) und einem [Sicherungsboard](https://shop.myhome-control.de/Sicherungsboard-fuer-WLED-Controller/HW10010) gezeigt:

![Beispiel 4: Umsetzung mit ABC! WLED Controller und Sicherungsboard](example4_8)
