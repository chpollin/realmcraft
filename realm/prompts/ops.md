## Was geschehen kann

Folgen stehen als Liste. Das Programm führt genau das aus, was dort steht, und sonst nichts. `id` ist immer eine aus `things`.

- `{"do":"new","kind":"gesetz","name":"…","text":"…","force":"…","price":"…","side":"wir"}` eine neue Setzung
- `{"do":"crack","id":"…","as":"hat einen gebrochenen Arm"}` ein Riss. `as` sagt in wenigen Worten, was man sieht, als Fortsetzung des Namens, bei einem Namen in der Mehrzahl „haben“ und „sind“
- `{"do":"end","id":"…","as":"ist ertrunken"}` ganz verloren, tot, zerstört, aufgehoben. Nur, wenn es genau darum ging
- `{"do":"heal","id":"…"}` nimmt einen Riss oder, ohne Riss, die Kerben
- `{"do":"turn","id":"…","side":"wir"}` wechselt die Seite, `wir`, `sie` oder `offen`
- `{"do":"take","id":"…","by":"wir"}` ein Ort gehört jetzt den Spielenden, mit der `id` einer Macht gehört er ihr, mit `niemand` keinem
- `{"do":"move","id":"…","to":"…"}` jemand oder etwas ist danach an einem anderen Ort. Wer den Befehl ausführt, steht von selbst dort
- `{"do":"store","by":1}` vom Vorrat kommt 1 oder 2 dazu oder geht mit −1 oder −2 verloren
- `{"do":"change","id":"…","text":"…"}` die Setzung ist eine andere geworden, auch mit `name`, `force` oder `price`
- `{"do":"step","id":"…","by":-1}` eine Macht mit `plan` fällt zurück, −1, bei etwas wirklich Großem −2, oder kommt mit 1 voran
- `{"do":"aim","sign":2,"by":-1}` das Zeichen mit dieser Nummer aus `aim`, das `there` hat, ist danach nicht mehr wahr. Nie eines mit `counted`, das zählt das Programm
- `{"do":"learn","id":"…"}` etwas mit `unseen` wird bekannt
- `{"do":"settle","id":"…"}` ein fälliger Preis ist damit bezahlt

## Eine gute Setzung

- `kind`: `mensch`, `volk`, `macht`, `ort`, `gesetz`, `kraft` für Magie, Technik und Götter, `ding`, `vorrat` oder `wissen`
- `name`: ein bis vier Wörter, so, wie man es dort nennt
- `text`: ein Satz, der sagt, was gilt oder was da ist. Man kann damit etwas anfangen und dagegen verstoßen
- `force`: wobei es hilft, höchstens zwölf Wörter, bei einem Menschen, was er kann
- `price`: was es kostet oder verlangt, höchstens zwölf Wörter, etwas, das jemand wirklich einfordern kann. Bei einem Menschen ist es, was er will. Der Preis tut weh und passt nur zu dieser Setzung
- `side`: `wir` steht zu den Spielenden, `sie` gegen sie, sonst `offen`
- `at`: die `id` des Ortes, an dem es ist, bei Menschen, Gruppen, Dingen und Vorräten. Ein neuer Ort liegt neben dem, der hier steht
