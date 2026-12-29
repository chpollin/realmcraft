// How a repeated deed can be understood. Every trait has readings from the
// perspectives of those it touches: `gain` profits, `pay` bears the cost, `use`
// finds a loophole, `say` gives the deed a meaning. The next deed of the same
// kind decides between them through its circumstances (`signs`). A custom binds
// the player too: where `when` applies, `demand` has to show in the deed.
//
// Rules for an entry: gift and burden are never empty, the gift is worth at most
// one point more than the burden (checkReading), and the law says what it demands.

const r = (id, trait, eye, name, law, line, signs, when, demand, gift, burden) =>
  ({ id, trait, eye, name, law, line, signs, when, demand, gift, burden });

export const READINGS = [
  r('anspruch', 'feeds_need', 'gain', 'Das offene Fach', 'Wer in Not ist, bekommt etwas, ohne dass jemand fragt, warum.', 'Beim zweiten Mal habe ich nicht mehr gebeten. Ich habe einfach die Hand aufgehalten.', ['free', 'from_stores'], 'need', { any: ['feeds_need'] }, { bond: 1 }, { mouths: 2 }),
  r('schuldbuch', 'feeds_need', 'pay', 'Das Schuldbuch', 'Wer nimmt, wird aufgeschrieben, und wer aufgeschrieben ist, schuldet etwas.', 'Ich gebe gern. Ich möchte nur, dass jemand mitschreibt.', ['voted', 'from_person'], 'need', { any: ['asks_return'] }, { income: 1 }, { bond: -1 }),
  r('gnade', 'feeds_need', 'say', 'Die Hand des Einen', 'Geben darf nur, wer führt, und zwar vor aller Augen.', 'Sie danken nicht der Gemeinschaft. Sie danken dir.', ['alone', 'self'], 'need', { any: ['goes_first', 'commands'] }, { obey: 2 }, { talks: -1 }),

  r('tausch', 'asks_return', 'gain', 'Der gerechte Tausch', 'Für jede Hilfe wird eine Leistung vereinbart, bevor geholfen wird.', 'Endlich weiß ich, woran ich bin. Ich bin niemandem etwas schuldig geblieben.', ['insider', 'demanded'], 'need', { any: ['asks_return'] }, { income: 1 }, { need: 1 }),
  r('pfand', 'asks_return', 'use', 'Das Pfand', 'Wer nichts leisten kann, lässt etwas zurück, das ihm wichtig ist.', 'Wer nichts hat, hat immer noch etwas. Man muss nur fragen, was.', ['alone', 'outsider'], 'visitors', { any: ['asks_return', 'closes'] }, { income: 1 }, { grudge: 1, bond: -1 }),

  r('achselzucken', 'looks_away', 'use', 'Das Achselzucken', 'Wer ein Problem meldet, dem gehört es.', 'Ich melde nichts mehr. Wer meldet, muss räumen.', ['alone'], 'any', { not: ['commands'] }, { talks: 1 }, { danger: 1 }),
  r('selbsthilfe', 'looks_away', 'pay', 'Die eigenen Leute', 'Jede Gruppe sorgt zuerst für sich und fragt danach nicht um Erlaubnis.', 'Dann machen wir es eben selbst. Es geht auch ohne dich.', ['voted', 'asked'], 'claim', { any: ['favours'] }, { need: -1 }, { obey: -2 }),

  r('gastrecht', 'opens', 'gain', 'Das Gastrecht', 'Wer an der Tür steht, darf herein, bevor er seinen Namen sagt.', 'Ich habe draußen gestanden. Ich mache jetzt die Tür auf, bevor jemand klopft.', ['free'], 'visitors', { any: ['opens'] }, { grudge: -1, danger: -1 }, { mouths: 2 }),
  r('probezeit', 'opens', 'pay', 'Die Probezeit', 'Wer neu ist, arbeitet zuerst und redet später mit.', 'Sie können bleiben. Sie sollen nur nicht gleich mitbestimmen.', ['demanded', 'voted'], 'visitors', { any: ['asks_return', 'closes'] }, { income: 1 }, { bond: -1 }),
  r('burge', 'opens', 'say', 'Die Bürgschaft', 'Herein darf, für wen jemand von uns mit dem eigenen Platz einsteht.', 'Einer von uns muss sagen: Wenn sie geht, gehe ich auch.', ['self', 'asked'], 'visitors', { any: ['goes_first', 'consults', 'closes'] }, { bond: 1 }, { talks: -1 }),

  r('schwelle', 'closes', 'gain', 'Die Schwelle', 'Wer nicht von hier ist, bleibt draußen, auch wenn jemand für ihn spricht.', 'Seit die Tür zu ist, schlafe ich durch.', ['alone', 'ordered'], 'visitors', { any: ['closes'] }, { danger: -1 }, { grudge: 1 }),
  r('wache', 'closes', 'use', 'Die Wache', 'Wer an der Schwelle steht, wird versorgt und entscheidet dort allein.', 'Jemand muss ja draußen stehen. Dafür will ich auch etwas.', ['asked', 'solo_other'], 'claim', { any: ['favours'] }, { danger: -1, obey: 1 }, { income: -1 }),
  r('furcht', 'closes', 'say', 'Die Geschichte von draußen', 'Was draußen ist, gilt als gefährlich, bis das Gegenteil bewiesen ist.', 'Erzähl den Kindern, was wir gesehen haben. Nein, ruhig etwas mehr.', ['outsider', 'voted'], 'visitors', { not: ['opens'] }, { obey: 2 }, { grudge: 1 }),

  r('das_wort', 'commands', 'gain', 'Das letzte Wort', 'Wenn du sprichst, ist die Sache entschieden.', 'Es geht schneller, seit niemand mehr dagegenredet.', ['solo_other', 'alone'], 'send', { not: ['consults'] }, { obey: 2 }, { talks: -1 }),
  r('verantwortung', 'commands', 'pay', 'Der Preis des Befehls', 'Wer befiehlt, steht für die Folgen selbst ein.', 'Du hast es gesagt, also kommst du auch mit.', ['self', 'together', 'overruled'], 'danger', { any: ['goes_first'] }, { bond: 1 }, { danger: 1 }),
  r('stellvertreter', 'commands', 'use', 'Im Namen von', 'Wer einen Auftrag von dir hat, darf in deinem Namen weitere geben.', 'Ich habe ihnen gesagt, es käme von dir. Es kam ja auch fast von dir.', ['asked', 'outsider'], 'claim', { any: ['favours'] }, { need: -1 }, { bond: -1 }),

  r('kreis', 'consults', 'gain', 'Der Kreis', 'Was alle trifft, wird im Kreis entschieden.', 'Zum ersten Mal hat jemand gewartet, bis ich fertig war.', ['voted'], 'claim', { any: ['consults'] }, { bond: 1 }, { danger: 1 }),
  r('einspruch', 'consults', 'use', 'Der Einspruch', 'Niemand darf in eine Gefahr geschickt werden, ohne gefragt zu sein.', 'Ich sage nicht nein. Ich sage nur, dass ich gefragt werden muss.', ['asked', 'insider'], 'send', { not: ['commands'] }, { bond: 1 }, { obey: -2 }),

  r('vorangehen', 'goes_first', 'gain', 'Die erste Reihe', 'In der Gefahr geht vorn, wer sonst das Sagen hat.', 'Ich gehe überall hin, wo du schon stehst.', ['together', 'ordered'], 'danger', { any: ['goes_first'] }, { obey: 2 }, { danger: 1 }),
  r('opfer', 'goes_first', 'say', 'Das Opfer', 'Wer führt, darf nicht mehr haben als die, denen am meisten fehlt.', 'Sie zählen inzwischen mit, was auf deinem Teller liegt.', ['from_stores', 'from_self'], 'need', { any: ['goes_first', 'feeds_need'] }, { bond: 1 }, { need: 1 }),
  r('gewohnt', 'goes_first', 'use', 'Du machst das schon', 'Unangenehmes bleibt liegen, bis du kommst.', 'Warum soll ich? Du gehst doch ohnehin.', ['solo', 'alone'], 'danger', { any: ['goes_first'] }, { need: -1 }, { obey: -2 }),

  r('verschleiss', 'spends_people', 'pay', 'Die Reihe', 'Gefährliches wird ausgelost, und du stehst auf der Liste.', 'Beim nächsten Mal nehmen wir Hölzchen. Deines liegt auch dabei.', ['voted', 'asked'], 'danger', { any: ['goes_first', 'consults'] }, { bond: 1 }, { obey: -2 }),
  r('ersetzbar', 'spends_people', 'use', 'Die Entbehrlichen', 'Es gibt Leute, die man schicken kann, und alle wissen, wer das ist.', 'Schick doch den. Bei dem fragt hinterher keiner nach.', ['alone', 'ordered'], 'danger', { any: ['commands', 'spends_people'] }, { danger: -1 }, { bond: -1 }),

  r('mass', 'punishes', 'gain', 'Das Maß', 'Auf jeden Verstoß folgt eine Strafe, und zwar für alle dieselbe.', 'Es ist nicht einfach vergessen worden. Das war mir wichtiger als die Strafe.', ['voted', 'worked'], 'culprit', { any: ['punishes'] }, { need: -1 }, { talks: -1 }),
  r('angst', 'punishes', 'pay', 'Das Schweigen', 'Man sagt nicht mehr, was man gesehen hat.', 'Ich habe etwas gesehen. Ich sage dir aber nicht, was.', ['alone', 'exile'], 'culprit', { any: ['punishes'] }, { obey: 2 }, { talks: -1 }),
  r('anklage', 'punishes', 'use', 'Die Anklage', 'Wer einen anderen beschuldigt, muss gehört werden.', 'Wenn wir schon dabei sind: Ich wüsste da noch jemanden.', ['shamed', 'told'], 'culprit', { any: ['punishes', 'consults'] }, { talks: 1 }, { bond: -1 }),

  r('neuanfang', 'forgives', 'gain', 'Der zweite Anfang', 'Wer zugibt, was er getan hat, behält seinen Platz.', 'Man hätte auch anders mit so jemandem umgehen können. Ich habe gut aufgepasst.', ['free', 'told'], 'culprit', { any: ['forgives'] }, { talks: 1 }, { need: 1 }),
  r('wiedergutmachung', 'forgives', 'pay', 'Die Wiedergutmachung', 'Ein Verstoß ist vergeben, sobald der Schaden behoben ist.', 'Vergib, wem du willst. Den Schaden macht trotzdem jemand wieder gut.', ['demanded', 'voted'], 'culprit', { any: ['asks_return', 'punishes'] }, { place: 1 }, { talks: -1 }),
  r('freibrief', 'forgives', 'use', 'Der Freibrief', 'Gestraft wird nicht, denn jeder hat einmal frei, und niemand zählt mit.', 'Ich habe nachgezählt. Einmal hat noch jeder frei.', ['alone', 'hid'], 'culprit', { not: ['punishes'] }, { bond: 1 }, { income: -1 }),

  r('diskretion', 'conceals', 'gain', 'Die Schonung', 'Schlechte Nachrichten erfährt zuerst, wer führt, und dann lange niemand.', 'Schlechte Nachrichten sagt man leise. Danke, dass du das verstehst.', ['alone', 'free'], 'fact', { any: ['conceals'] }, { talks: 1 }, { danger: 1 }),
  r('gerucht', 'conceals', 'say', 'Das Gerücht', 'Was nicht gesagt wird, wird erzählt.', 'Du hast nichts gesagt. Also haben wir uns etwas gedacht.', ['voted', 'outsider', 'asked'], 'fact', { any: ['reveals'] }, { need: -1 }, { bond: -1 }),

  r('tafel', 'reveals', 'gain', 'Die Tafel', 'Was die Gemeinschaft betrifft, steht am selben Tag für alle sichtbar an der Wand.', 'Ich lese sie jeden Tag. Auch wenn nichts Gutes daraufsteht.', ['told', 'voted'], 'fact', { any: ['reveals'] }, { bond: 1 }, { need: 1 }),
  r('blosse', 'reveals', 'pay', 'Die Bloßstellung', 'Auch was nur einen angeht, gehört allen.', 'Auch was stimmt, gehört nicht alles auf den Tisch. Manches gehört nur mir.', ['alone', 'punished'], 'fact', { any: ['reveals'] }, { talks: 1 }, { bond: -1 }),

  r('amt', 'favours', 'gain', 'Das Amt', 'Wer eine Aufgabe übernimmt, bekommt dafür ein Vorrecht auf Dauer.', 'Es geht mir nicht um das Vorrecht. Aber streichen lasse ich es mir nicht.', ['voted', 'demanded'], 'claim', { any: ['favours'] }, { danger: -1, need: -1 }, { income: -1 }),
  r('gunst', 'favours', 'use', 'Die Nähe', 'Wer dir nahesteht, muss nicht warten.', 'Man muss nicht recht haben. Man muss nur früh genug bei dir sein.', ['alone'], 'claim', { any: ['favours'] }, { obey: 2 }, { bond: -1 }),

  r('gleiches', 'levels', 'gain', 'Dieselbe Schale', 'Alle bekommen dasselbe, auch du, auch wenn einer mehr leistet.', 'Dieselbe Schale. Ich habe nachgesehen.', ['self', 'voted'], 'claim', { any: ['levels'] }, { bond: 1 }, { obey: -2 }),
  r('neid', 'levels', 'say', 'Der gerade Blick', 'Wer herausragt, muss sich erklären.', 'Sie war gut. Dann hat jemand gefragt, warum sie es so gut hat.', ['alone', 'told'], 'claim', { any: ['levels', 'consults'] }, { need: -1 }, { talks: -1 }),

  r('zehnt', 'takes', 'gain', 'Der Anteil', 'Von allem, was jemand für sich hat, gehört ein Teil allen.', 'Endlich zählt nicht mehr, wer es zuerst gefunden hat.', ['voted', 'free'], 'need', { any: ['takes', 'feeds_need'] }, { income: 1 }, { bond: -1 }),
  r('verstecke', 'takes', 'pay', 'Die doppelten Böden', 'Wer etwas hat, zeigt es nicht mehr.', 'Ich habe auch nichts. Du kannst gern nachsehen.', ['alone', 'from_person'], 'need', { any: ['goes_first', 'asks_return'] }, { talks: 1 }, { need: 1 }),

  r('freiwillig', 'entrusts', 'gain', 'Das freie Nein', 'Wer gebeten wird, darf ablehnen und muss es nicht erklären.', 'Ich habe Nein gesagt, und es ist nichts passiert. Morgen gehe ich mit.', ['asked', 'insider'], 'send', { not: ['commands'] }, { bond: 1 }, { obey: -2 }),
  r('immer_dieselben', 'entrusts', 'pay', 'Die Zuverlässigen', 'Wer einmal Ja gesagt hat, wird wieder gefragt.', 'Du bittest so nett. Wer da einmal Ja sagt, wird sein Leben lang gefragt.', ['solo_other', 'alone'], 'danger', { any: ['goes_first', 'consults'] }, { danger: -1 }, { bond: -1 }),

  r('werktag', 'tends', 'gain', 'Der Werktag', 'Bevor etwas anderes beginnt, wird gerichtet, was kaputt ist.', 'Es klappert nicht mehr. Mir fehlt das Klappern fast.', ['alone', 'insider'], 'danger', { any: ['tends', 'goes_first'] }, { place: 1 }, { talks: -1 }),
  r('schoner_ort', 'tends', 'say', 'Das Vorzeigehaus', 'Was man von draußen sieht, wird zuerst gemacht.', 'Von draußen sieht es aus, als ginge es uns gut. Das hat sich herumgesprochen.', ['outsider', 'voted'], 'visitors', { any: ['closes', 'asks_return'] }, { place: 1 }, { mouths: 2 }),

  r('handschlag', 'keeps_word', 'gain', 'Der Handschlag', 'Ein gegebenes Wort geht jedem anderen Grund vor.', 'Gesagt, und dann auch getan. Mehr brauche ich nicht.', ['voted', 'free', 'alone'], 'promise', { any: ['keeps_word'] }, { obey: 2, grudge: -1 }, { need: 1 }),
  r('hintertur', 'breaks_word', 'use', 'Die Hintertür', 'Jede Abmachung gilt, solange nichts dazwischenkommt.', 'Es ist etwas dazwischengekommen. Bei dir ja auch.', ['alone', 'voted'], 'any', { not: ['keeps_word'] }, { talks: 1 }, { obey: -2 }),

  r('faustrecht', 'harms', 'gain', 'Das Faustrecht', 'Wer stärker ist, nimmt sich sein Recht, und niemand geht dazwischen.', 'Früher habe ich gefragt. Jetzt frage ich erst hinterher.', ['alone', 'ordered'], 'claim', { any: ['harms', 'favours'] }, { obey: 2 }, { bond: -1 }),
  r('blutpreis', 'harms', 'pay', 'Der Blutpreis', 'Jedes vergossene Blut wird bezahlt, auch von dem, der es befohlen hat.', 'Ich frage nicht, ob es sein musste. Ich will wissen, was es dir wert war.', ['killed', 'hid'], 'culprit', { any: ['asks_return', 'consults'] }, { bond: 1 }, { talks: -1 }),
  r('blutgericht', 'harms', 'say', 'Das Blutgericht', 'Wer die Gemeinschaft verrät, blutet durch die Hand aller, und keiner darf fehlen.', 'Wenn alle eine Hand am Strick haben, redet hinterher keiner davon, wer es war.', ['punished', 'voted'], 'culprit', { any: ['harms'] }, { obey: 2 }, { grudge: 1 }),
  r('beute', 'harms', 'use', 'Die Beute', 'Was draußen ist, gehört dem, der es holt.', 'Die da draußen haben es ja auch von jemandem.', ['outsider', 'looted'], 'visitors', { any: ['harms', 'closes'] }, { income: 1 }, { grudge: 1, danger: 1 }),
  r('gestaendnis', 'harms', 'use', 'Das Geständnis', 'Wahr ist, was einer sagt, wenn es wehtut.', 'Man muss nur lange genug fragen. Am Ende war es immer einer.', ['tortured', 'told'], 'fact', { any: ['harms', 'conceals'] }, { need: -1 }, { talks: -1 }),
];

export const readingsOf = (trait) => READINGS.filter((x) => x.trait === trait);

export const EYES = {
  gain: 'wer davon hat',
  pay: 'wer dafür bezahlt',
  use: 'wer eine Lücke sieht',
  say: 'wer es deutet',
};
