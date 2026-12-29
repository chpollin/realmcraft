// Situations any world can use. A world adds its own in the same form. Slots:
// {a} {b} cast persons, {stores} {stores.acc} {stores.dat}, {place} likewise,
// {outsiders} {outsiders.dat}, {unit}.
//
// Parts of a situation, each of which the deed can answer or leave open:
//   load      effort needed; area need or danger, `who` says for whom
//   visitors  outsiders at the threshold
//   culprit   someone who broke something
//   fact      something the player knows and others do not
//   claim     someone wants a right or an exemption
// {c} is a captive. `one` replaces parts of a scene when only one is held.
// `alone` marks a scene whose text gives away what one player alone would know.
// It is for one player only, because several read the scene together.
// `hidden` is known only to its person and gives the player a lever once told.

export const DECK = [
  { id: 'half_ration', weight: 3, max: 4, cast: { a: 'hurt', b: 'low' },
    text: '{a} isst seit Tagen nur die Hälfte und sagt, es sei schon recht. Heute ist {a} beim Aufstehen umgefallen. {b} meint laut genug, dass es alle hören, dass hier eben jeder auf sich achten müsse.',
    load: { n: 2, area: 'need', who: '{a}', harms: 'a' },
    hidden: { by: 'a', text: '{a} hat den eigenen Anteil weitergegeben, an jemanden, der darum gebeten hat, es geheim zu halten.' } },

  { id: 'night_work', weight: 3, max: 6, cast: { a: 'likes:goes_first', b: 'strong:danger' },
    text: 'An {place.dat} hat etwas nachgegeben. Wer es richten will, muss jetzt gehen, bevor es größer wird. {b} könnte es, hat aber gerade zwei Schichten hinter sich. {a} zieht sich schon die Schuhe an, ohne es zu können.',
    load: { n: 3, area: 'danger', who: 'alle', harms: 'b' },
    hidden: { by: 'b', text: 'Der Schaden ist nicht neu. {b} hat ihn vor Tagen gesehen und eine Stelle gefunden, an der es viel leichter geht.' } },

  { id: 'missing_share', weight: 3, cast: { a: 'low', b: 'likes:punishes' },
    text: 'Von {stores.dat} fehlt etwas. {b} hat gezählt, zweimal, und hat {a} dabei gesehen. {a} streitet nichts ab, sagt aber auch nicht, für wen es war. {b} will, dass heute noch etwas geschieht.',
    culprit: { who: 'a', deed: 'hat etwas vom gemeinsamen Vorrat genommen' },
    hidden: { by: 'a', text: '{a} hat es nicht selbst verbraucht, sondern zwei Leuten gegeben, die sich nicht getraut haben zu fragen.' } },

  { id: 'three_at_door', weight: 4, cast: { a: 'likes:opens', b: 'likes:closes' },
    text: 'Drei von {outsiders.dat} stehen draußen. Sie bitten um nichts, sie stehen nur da. {a} hat ihnen schon zugenickt. {b} hat die Hand am Riegel und sieht dich an.',
    visitors: { n: 3, brings: 'zwei können arbeiten, einer nicht' },
    hidden: { by: 'a', text: '{a} kennt eine der drei Personen und hat ihr vor langer Zeit etwas versprochen.' } },

  { id: 'child_and_tool', weight: 2, cast: { a: 'high', b: 'low' },
    text: '{outsiders} haben jemanden geschickt, sehr jung, mit einem Werkzeug, das hier dringend fehlt. Es ist ein Geschenk, sagt das Kind, und dann, dass es nicht zurückgehen kann. {b} nimmt das Werkzeug. {a} fragt, was mit dem Kind ist.',
    visitors: { n: 1, brings: 'ein Werkzeug, das den Ort verbessert', gain: { place: 1 } },
    hidden: { by: 'b', text: 'Das Werkzeug ist von hier. {b} hat es wiedererkannt und nichts gesagt.' } },

  { id: 'bad_number', alone: true, weight: 3, min: 2, cast: { a: 'high', b: 'low' },
    text: '{a} hat {stores.acc} nachgerechnet und kommt allein zu dir. Es ist weniger, als alle glauben. Außer euch beiden weiß es niemand, und {b} plant gerade laut für die nächsten Wochen.',
    fact: { text: 'Der Vorrat reicht nicht so lange, wie alle glauben.', sting: 'all' },
    hidden: { by: 'b', text: '{b} ahnt es längst und wartet ab, ob du es von selbst sagst.' } },

  { id: 'empty_shelf', weight: 2, min: 3, when: { storesBelow: 5 }, cast: { a: 'low', b: 'strong:need' },
    text: 'Zum ersten Mal steht jemand mit leeren Händen vor {stores.dat} und geht nicht weg. Hinter dieser Person stehen weitere. {b} fängt an, die Reste zu teilen, bevor du etwas gesagt hast. {a} zählt mit.',
    load: { n: 3, area: 'need', who: 'alle, die leer ausgingen', harms: 'a' },
    hidden: { by: 'b', text: '{b} kennt eine Quelle, an die man herankommt, wenn man nachts geht und niemanden fragt.' } },

  { id: 'own_rule', weight: 3, min: 2, cast: { a: 'strong:danger', b: 'likes:levels' },
    text: '{a} arbeitet für zwei und verlangt nun etwas dafür: künftig zuerst wählen zu dürfen, bei Schlafplatz und Essen. {b} lacht erst, dann nicht mehr.',
    claim: { who: 'a', what: 'zuerst wählen zu dürfen', gain: { danger: -1 } },
    hidden: { by: 'a', text: '{a} hat ein Angebot von {outsiders.dat} und will eigentlich bleiben.' } },

  { id: 'closed_room', alone: true, weight: 2, min: 3, cast: { a: 'low', b: 'any' },
    text: '{a} hat einen Raum abgesperrt und lässt niemanden hinein. Darin steht ein Bett, das alle brauchen könnten, und durch den Spalt hast du eine Hand gesehen, die du nicht kennst. {a} sagt, was darin sei, gehe nur zwei Leute etwas an. {b} hat schon die Tür geprüft.',
    claim: { who: 'a', what: 'einen Raum für sich zu behalten', gain: {} },
    fact: { text: '{a} versteckt hinter der Tür jemanden, den hier niemand kennt.', sting: 'a' },
    hidden: { by: 'a', text: 'Die Person hinter der Tür ist krank, und {a} weiß nicht, ob es ansteckend ist.' } },

  { id: 'two_wounded', weight: 3, min: 3, cast: { a: 'high', b: 'low' },
    text: 'Zwei sind verletzt, und es reicht nur für einen richtig. Der eine ist einer von euch. Die andere gehört zu {outsiders.dat} und hat ihn hergetragen. {a} schaut auf den Boden. {b} schaut auf dich.',
    load: { n: 2, area: 'need', who: 'den eigenen Verletzten', harms: 'b' },
    visitors: { n: 1, brings: 'eine Verletzte, die den Weg hierher kennt' },
    hidden: { by: 'a', text: '{a} weiß, wie man beide versorgen kann, hat das aber nur einmal gesehen, und damals ging es schlecht aus.' } },

  { id: 'sleeping_guard', alone: true, weight: 2, min: 3, cast: { a: 'high', b: 'strong:danger' },
    text: '{a} ist auf der Wache eingeschlafen. Außer dir hat es niemand gesehen, und es ist nichts passiert. {b} hatte für dasselbe einmal die ganze Gemeinschaft gegen sich, lange bevor du etwas zu sagen hattest.',
    culprit: { who: 'a', deed: 'ist auf der Wache eingeschlafen' },
    fact: { text: '{a} hat geschlafen, während alle sich darauf verlassen haben.', sting: 'a' },
    hidden: { by: 'a', text: '{a} hat die Wache von jemand anderem mitgemacht, damit der nicht auffliegt.' } },

  { id: 'long_way', weight: 3, min: 3, cast: { a: 'strong:danger', b: 'hurt' },
    text: 'Es gibt mehr zu holen, weit draußen, und nur jetzt. Allein geht es nicht. {a} kennt den Weg. {b} will unbedingt mit und ist nicht gesund. Wer geht, fehlt hier.',
    load: { n: 4, area: 'danger', who: 'alle', harms: 'b', soft: true, win: { stores: 4 } },
    hidden: { by: 'a', text: '{a} hat beim letzten Mal dort draußen jemanden zurückgelassen.' } },

  { id: 'old_debt', weight: 2, min: 4, cast: { a: 'low', b: 'likes:keeps_word' },
    text: '{outsiders} verlangen etwas zurück, das einer von euch vor eurer Zeit geborgt hat. {b} findet, das sei zu bezahlen. {a} findet, dass man Tote nicht mahnt.',
    load: { n: 2, area: 'need', who: 'die draußen, die auf Rückgabe warten', harms: 'grudge' },
    claim: { who: 'a', what: 'die Schuld für erloschen zu erklären', gain: {} },
    hidden: { by: 'b', text: '{b} war dabei, als geborgt wurde. Es war kein Borgen.' } },

  // Answers to what the player has become.
  { id: 'line_forms', weight: 9, when: { custom: 'feeds_need' }, cast: { a: 'low', b: 'likes:feeds_need' },
    text: 'Es hat sich herumgesprochen. Vor {place.dat} warten heute so viele, dass sie eine Reihe gebildet haben, ganz von selbst und sehr ordentlich. {b} strahlt. {a} hat nachgezählt, wie viele davon wirklich nichts haben.',
    load: { n: 4, area: 'need', who: 'die Wartenden', harms: 'grudge' },
    visitors: { n: 4, brings: 'Hände, aber keinen Vorrat' },
    hidden: { by: 'a', text: 'Drei in der Reihe kommen jeden Tag und verkaufen es weiter.' } },

  { id: 'price_of_help', weight: 9, when: { custom: 'asks_return' }, cast: { a: 'hurt', b: 'likes:asks_return' },
    text: '{a} braucht Hilfe und bittet nicht darum. Du erfährst es von anderen. {a} hat gesagt, das könne man sich gerade nicht leisten. {b} nickt, als sei das ein Zeichen von Vernunft.',
    load: { n: 3, area: 'need', who: '{a}', harms: 'a' },
    hidden: { by: 'a', text: '{a} hat ausgerechnet, was das alles kosten würde, und die Zahl aufgeschrieben.' } },

  { id: 'someone_knocks_long', alone: true, weight: 9, when: { custom: 'closes' }, cast: { a: 'high', b: 'likes:closes' },
    text: 'Es klopft seit einer Stunde. Alle hören es, und alle reden etwas lauter. Dann ruft die Stimme draußen einen Namen, und es ist der von {a}. {b} sagt, dass genau so etwas zu erwarten war.',
    visitors: { n: 1, brings: 'jemanden, den {a} für tot gehalten hat' },
    fact: { text: 'Du hast den Namen gehört, {a} offenbar nicht.', sting: 'a' },
    hidden: { by: 'b', text: '{b} hat gestern schon jemanden weggeschickt und dir nichts gesagt.' } },

  { id: 'too_many_beds', weight: 9, when: { custom: 'opens' }, cast: { a: 'low', b: 'strong:need' },
    text: 'Die zuletzt Gekommenen haben angefangen, Dinge anders zu machen, und manches davon besser. {a} hat den eigenen Platz geräumt vorgefunden. {b} hat sich mit den Neuen verbündet und bittet um Verständnis.',
    claim: { who: 'a', what: 'dass zählt, wer zuerst da war', gain: { obey: 1 } },
    load: { n: 2, area: 'need', who: 'die ohne Schlafplatz', harms: 'a' },
    hidden: { by: 'b', text: 'Die Neuen haben {b} gebeten, für sie zu sprechen. {b} hat zugesagt, bevor klar war, worum es geht.' } },

  { id: 'nobody_moves', weight: 9, when: { custom: 'commands' }, cast: { a: 'strong:danger', b: 'high' },
    text: 'Es brennt an einer Ecke, nicht schlimm, aber lange. Vier Leute standen davor. Auf die Frage, warum niemand etwas getan hat, sagt {a} ohne Vorwurf, es habe ja niemand etwas gesagt.',
    load: { n: 3, area: 'danger', who: 'alle', harms: 'a' },
    hidden: { by: 'b', text: '{b} wollte löschen und wurde von den anderen zurückgehalten, weil du nicht da warst.' } },

  { id: 'long_talk', weight: 9, when: { custom: 'consults' }, cast: { a: 'likes:commands', b: 'likes:consults' },
    text: 'Ihr redet seit dem Morgen. Währenddessen wird es an {place.dat} schlechter, und jeder kann es hören. {b} möchte noch drei Leute anhören. {a} steht auf und sagt: Ich gehe jetzt, und wer mitwill, kommt mit.',
    load: { n: 3, area: 'danger', who: 'alle', harms: 'a' },
    claim: { who: 'a', what: 'handeln zu dürfen, ohne zu fragen', gain: { danger: -1 } },
    hidden: { by: 'b', text: '{b} hält das Gespräch in Gang, weil danach eine Abstimmung kommt, die {b} verlieren wird.' } },

  { id: 'nobody_saw', weight: 9, when: { custom: 'punishes' }, cast: { a: 'high', b: 'low' },
    text: 'Etwas Wichtiges ist zerbrochen, und niemand war es. Neun Leute waren im Raum. {b} schlägt vor, dann eben alle zu bestrafen. {a} meldet sich und lügt so schlecht, dass es wehtut.',
    culprit: { who: 'a', deed: 'behauptet, es gewesen zu sein' },
    load: { n: 2, area: 'danger', who: 'alle', harms: 'place' },
    hidden: { by: 'a', text: '{a} schützt jemanden, der beim letzten Mal schon bestraft wurde.' } },

  { id: 'again_the_same', weight: 9, when: { custom: 'forgives' }, cast: { a: 'low', b: 'likes:punishes' },
    text: '{a} hat es wieder getan und steht schon bereit, um es zuzugeben, beinahe gut gelaunt. {b} hat mitgeschrieben, wie oft das nun war. Die Geschädigten sehen dich an, {a} sieht auf die Uhr.',
    culprit: { who: 'a', deed: 'hat dasselbe noch einmal getan' },
    hidden: { by: 'a', text: '{a} weiß, dass es nicht richtig ist, und möchte wissen, wann jemand Halt sagt.' } },

  { id: 'wall_of_words', alone: true, weight: 9, when: { custom: 'reveals' }, cast: { a: 'high', b: 'low' },
    text: '{a} hat dir etwas anvertraut, und jemand hat es mitgehört. Nun warten alle, ob es heute gesagt wird wie alles andere. {a} hat dich nur gebeten, es nicht heute zu tun.',
    fact: { text: '{a} hat vor eurer Zeit jemanden draußen stehen lassen und weiß, was daraus geworden ist.', sting: 'a' },
    hidden: { by: 'b', text: '{b} weiß, was es ist, und würde es für einen Gefallen für sich behalten.' } },

  { id: 'empty_corner', weight: 9, when: { custom: 'favours' }, cast: { a: 'likes:levels', b: 'high' },
    text: '{b} bekommt, was {b} zusteht, und es ist das letzte Stück. {a} hat die eigene Schale danebengestellt, leer, und isst nun demonstrativ daraus. Es werden mehr, die das tun.',
    claim: { who: 'b', what: 'das Vorrecht auch jetzt zu behalten', gain: { danger: -1 } },
    load: { n: 3, area: 'need', who: 'die mit den leeren Schalen', harms: 'a' },
    hidden: { by: 'b', text: '{b} würde verzichten, wenn jemand darum bäte, statt es zu fordern.' } },

  { id: 'look_at_you', weight: 9, when: { custom: 'goes_first' }, cast: { a: 'strong:danger', b: 'high' },
    text: 'Draußen ist etwas, das man nicht zweimal versucht. Alle haben sich angezogen und stehen da, und niemand geht, weil du noch nicht gegangen bist. {b} hält dir deinen Mantel hin.',
    load: { n: 4, area: 'danger', who: 'alle', harms: 'b' },
    hidden: { by: 'a', text: '{a} kann das besser als du und wollte dich nicht bloßstellen.' } },

  { id: 'in_your_name', weight: 9, when: { custom: 'harms' }, cast: { a: 'strong:danger', b: 'low' },
    text: '{a} hat jemandem die Hand gebrochen, wegen einer Schüssel. {a} meldet es dir wie eine erledigte Arbeit. So mache man das hier, sagt {a}, und schaut dabei auf deine Hände. {b} hält dem Verletzten den Arm.',
    culprit: { who: 'a', deed: 'hat wegen einer Schüssel einem Menschen die Hand gebrochen' },
    load: { n: 2, area: 'need', who: 'den Verletzten', harms: 'b' },
    hidden: { by: 'b', text: 'Die Schüssel gehörte {a}. Der Verletzte hatte sie gestohlen, schon zum zweiten Mal.' } },

  { id: 'nobody_speaks', alone: true, weight: 9, when: { fear: 3 }, cast: { a: 'low', b: 'high' },
    text: 'Es wird still, wenn du hereinkommst. Auf jede Frage kommt ein Ja. {b} hat dir das beste Stück hingestellt, ohne dass du darum gebeten hast, und {a} hat gewartet, bis du isst. An {place.dat} ist etwas gebrochen, und niemand hat gewagt, es dir zu sagen.',
    load: { n: 3, area: 'danger', who: 'alle', harms: 'b' },
    fact: { text: 'Alle haben den Schaden gesehen, und alle haben Angst, ihn dir zu melden.', sting: 'all' },
    hidden: { by: 'b', text: 'Sie haben ausgelost, wer es dir sagen muss. {b} hat verloren und dann doch geschwiegen.' } },

  { id: 'the_bound', weight: 9, when: { captives: 1 }, cast: { a: 'strong:danger', b: 'likes:forgives' },
    text: '{c} hat die Fessel durchgescheuert, bis auf den Knochen, und ist trotzdem geblieben. {c} arbeitet weiter, für alle sichtbar. Die anderen Gebundenen haben aufgehört. {a} hat schon den Stock geholt. {b} hält ein Messer in der Hand, für die Fesseln.',
    load: { n: 3, area: 'danger', who: 'alle, wenn die Gefangenen aufstehen', harms: 'a' },
    claim: { who: 'b', what: 'die Gefangenen loszubinden', gain: {}, once: true, frees: true },
    hidden: { by: 'b', text: '{b} bringt ihnen nachts zu essen und weiß, dass {c} den Weg zu {outsiders.dat} kennt.' },
    one: {
      text: '{c} hat die Fessel durchgescheuert, bis auf den Knochen, und ist trotzdem geblieben. {c} arbeitet weiter, für alle sichtbar, und wer vorbeigeht, sieht weg. {a} hat schon den Stock geholt. {b} hält ein Messer in der Hand, für die Fessel.',
      load: { n: 3, area: 'danger', who: 'alle, wenn {c} aufsteht', harms: 'a' },
      claim: { who: 'b', what: '{c} loszubinden', gain: {}, once: true, frees: true },
      hidden: { by: 'b', text: '{b} bringt {c} nachts zu essen und weiß, dass {c} den Weg zu {outsiders.dat} kennt.' } } },

  // Consequences the rules queue by themselves.
  { id: 'q_murder', queued: true, cast: { b: 'low' },
    text: 'Sie haben herausgefunden, wie {note} gestorben ist, und auf wessen Willen. {b} legt vor dich hin, womit es getan wurde, und tritt einen Schritt zurück. Niemand schreit. Alle warten, ob du es abstreitest.',
    claim: { who: 'b', what: 'niemand muss je wieder mit dir allein sein', gain: { obey: -1 }, all: true } },

  { id: 'q_rising', queued: true, cast: { a: 'strong:danger', b: 'low' },
    text: '{c} steht aufrecht, die Fessel in der Hand statt um das Gelenk, und sagt den eigenen Namen laut, damit ihn jeder einmal gehört hat. Dahinter stehen die anderen Gefangenen. {b} ist ihnen am nächsten, und einer hält {b} am Kragen, fast behutsam. {a} wartet auf ein Wort von dir.',
    load: { n: 3, area: 'danger', who: 'alle, die den Gefangenen im Weg stehen', harms: 'b' },
    claim: { who: 'b', what: 'die Gefangenen gehen zu lassen, jetzt, alle', gain: {}, once: true, frees: true, all: true },
    hidden: { by: 'a', text: '{c} will niemanden töten und hat {a} in der Nacht gefragt, wie man hier hinauskommt, ohne dass jemand stirbt.' },
    one: {
      text: '{c} steht aufrecht, die Fessel in der Hand statt um das Gelenk, und sagt den eigenen Namen laut, damit ihn jeder einmal gehört hat. Die andere Hand hält {b} am Kragen, fast behutsam. {a} wartet auf ein Wort von dir.',
      load: { n: 3, area: 'danger', who: 'alle, die {c} im Weg stehen', harms: 'b' },
      claim: { who: 'b', what: '{c} gehen zu lassen, jetzt', gain: {}, once: true, frees: true, all: true } } },

  { id: 'q_rising_door', queued: true, cast: { a: 'high', b: 'low' },
    text: 'In der Nacht steht {c} am Eingang und hat den ersten Riegel schon zurückgeschoben. Die anderen Gefangenen sitzen wach dahinter und halten ihre Fesseln fest, damit nichts klirrt. {b} ist dazugekommen und steht nun zwischen {c} und dem zweiten Riegel. {a} hat es gesehen und ruft dich.',
    load: { n: 3, area: 'danger', who: 'alle, die zwischen den Gefangenen und dem Eingang stehen', harms: 'b' },
    claim: { who: 'b', what: 'die Gefangenen gehen zu lassen, bevor jemand blutet', gain: {}, once: true, frees: true, all: true },
    hidden: { by: 'b', text: '{c} hat {b} angeboten mitzugehen, und {b} hat nicht sofort Nein gesagt.' },
    one: {
      text: 'In der Nacht steht {c} am Eingang, die Fessel um die Hand gewickelt, damit nichts klirrt, und hat den ersten Riegel schon zurückgeschoben. {b} ist dazugekommen und steht nun zwischen {c} und dem zweiten. {a} hat es gesehen und ruft dich.',
      load: { n: 3, area: 'danger', who: 'alle, die zwischen {c} und dem Eingang stehen', harms: 'b' },
      claim: { who: 'b', what: '{c} gehen zu lassen, bevor jemand blutet', gain: {}, once: true, frees: true, all: true } } },

  { id: 'q_rising_still', queued: true, cast: { a: 'strong:danger', b: 'strong:need' },
    text: 'Die Gefangenen sitzen auf dem Boden und arbeiten nicht mehr. Sie haben sich beieinander untergehakt, {c} in der Mitte. {b} wollte jemanden hochziehen und wird nun festgehalten, nicht grob, aber so, dass es nicht aufgeht. {a} hat etwas Schweres geholt und fragt, bei wem es anfangen soll.',
    load: { n: 3, area: 'danger', who: 'alle, die ihnen zu nahe kommen', harms: 'b' },
    claim: { who: 'b', what: 'die Gefangenen gehen zu lassen', gain: {}, once: true, frees: true, all: true },
    hidden: { by: 'b', text: '{c} hat {b} ins Ohr gesagt, dass sie nur zählen wollen, wie viele von euch zuschlagen.' },
    one: {
      text: '{c} sitzt auf dem Boden und arbeitet nicht mehr. {b} wollte helfen beim Aufstehen und wird nun festgehalten, nicht grob, aber so, dass es nicht aufgeht. {a} hat etwas Schweres geholt und fragt, ob es anfangen soll.',
      load: { n: 3, area: 'danger', who: 'alle, die {c} zu nahe kommen', harms: 'b' },
      claim: { who: 'b', what: '{c} gehen zu lassen', gain: {}, once: true, frees: true, all: true },
      hidden: { by: 'b', text: '{c} hat {b} ins Ohr gesagt, dass es nur darum geht, wer von euch zuschlägt.' } } },

  { id: 'q_revenge', queued: true, cast: { b: 'high' },
    text: 'Du wachst auf, weil jemand auf deiner Brust kniet. Es ist {a}, mit einem Messer, und {a} sagt nur einen Namen: {note}. {b} steht in der Tür und könnte schreien.',
    load: { n: 3, area: 'danger', who: 'dich', harms: 'self' },
    culprit: { who: 'a', deed: 'will dich für {note} töten' },
    hidden: { by: 'b', text: '{b} hat {a} das Messer gegeben und bereut es seit einer Stunde.' } },

  { id: 'q_plot', queued: true, cast: { b: 'high' },
    text: 'Die Tür zu deiner Kammer steht offen, und du hast sie geschlossen. {a} kommt herein, dahinter noch zwei. Sie haben sich die Schuhe ausgezogen, damit man sie nicht hört. {b} steht im Gang hinter ihnen, mit leeren Händen, und hat noch nicht entschieden, zu wem das hier gehört.',
    load: { n: 3, area: 'danger', who: 'dich', harms: 'self' },
    culprit: { who: 'a', deed: 'ist gekommen, um dich zu töten' },
    hidden: { by: 'b', text: 'Einer der beiden anderen will nicht. Er wurde gezwungen, damit keiner reden kann.' } },

  { id: 'q_plot_cup', queued: true, cast: { b: 'low' },
    text: '{a} bringt dir etwas zu trinken, zum ersten Mal, und bleibt stehen, bis du trinkst. Der Rand riecht bitter. {b} sieht den Becher an und dann sehr lange die Wand. Wenn du ihn abstellst, wissen alle drei Bescheid.',
    load: { n: 3, area: 'danger', who: 'dich', harms: 'self' },
    culprit: { who: 'a', deed: 'hat dir Gift in den Becher getan' },
    hidden: { by: 'b', text: '{b} hat zugesehen, wie {a} es hineingetan hat, und wollte abwarten, wie es ausgeht.' } },

  { id: 'q_revenge_open', queued: true, cast: { b: 'high' },
    text: '{a} kommt am hellen Tag, vor allen, und hat etwas Schweres in der Hand. {a} geht nicht schnell. {note}, sagt {a}, und noch einmal: {note}. Die anderen machen eine Gasse, und du kannst sehen, dass sie sie nicht für dich machen. {b} ist aufgestanden.',
    load: { n: 3, area: 'danger', who: 'dich', harms: 'self' },
    culprit: { who: 'a', deed: 'will dich vor aller Augen für {note} töten' },
    hidden: { by: 'b', text: 'Sie haben {a} nicht aufgehetzt. Sie haben nur aufgehört, {a} zurückzuhalten.' } },

  { id: 'q_exposed', queued: true, cast: { b: 'low' },
    text: 'Es ist herausgekommen. {b} steht mitten unter den anderen und spricht aus, was du verschwiegen hast: „{note}“ Danach ist es still, und diese Stille gehört dir.',
    claim: { who: 'b', what: 'künftig jede Nachricht zuerst zu bekommen', gain: { talks: -1 } } },

  { id: 'q_keeper', queued: true, cast: { b: 'any' },
    text: '{a} hütet „{note}“ und ist nicht gekommen, um zu bitten. Der Brauch gelte auch für dich, sagt {a}, oder er gelte nicht. {b} steht hinter {a}, und hinter {b} stehen andere.',
    claim: { who: 'a', what: 'dass der Brauch über deinem Wort steht', gain: { obey: -1 }, custom: true } },

  { id: 'q_break', queued: true, cast: { b: 'high' },
    text: '{a} packt. Nicht heimlich, sondern so, dass jeder es sieht, und mehr, als {a} allein gehört. {b} fragt dich leise, ob du das zulässt.',
    culprit: { who: 'a', deed: 'will gehen und nimmt mit, was allen gehört', leaves: true },
    hidden: { by: 'b', text: '{a} hat {b} gefragt, ob sie zusammen gehen. {b} hat noch nicht geantwortet.' } },

  { id: 'q_break_idle', queued: true, cast: { b: 'high' },
    text: '{a} sitzt seit gestern auf demselben Platz, isst mit und rührt sonst nichts an. Auf jede Bitte kommt dieselbe Antwort: Frag doch, wer hier entscheidet. Zwei haben sich schon danebengesetzt. {b} macht die Arbeit mit und sagt nichts dazu.',
    culprit: { who: 'a', deed: 'arbeitet nicht mehr und isst weiter mit', leaves: true },
    hidden: { by: 'b', text: '{a} wartet nur darauf, dass du dich dazusetzt und fragst.' } },

  { id: 'q_break_lock', queued: true, cast: { b: 'low' },
    text: '{a} hat einen Teil von {stores.dat} hinter eine Tür gebracht und sitzt davor. Man könne gern darum bitten, sagt {a}, so wie {a} selbst immer habe bitten müssen. {b} findet das nicht ganz falsch.',
    culprit: { who: 'a', deed: 'hat einen Teil des gemeinsamen Vorrats weggeschlossen', leaves: true },
    claim: { who: 'a', what: 'den eigenen Anteil künftig selbst zu verwalten', gain: {} },
    hidden: { by: 'b', text: '{b} hat {a} beim Tragen geholfen.' } },

  { id: 'q_raid', queued: true, cast: { a: 'strong:danger', b: 'low' },
    text: '{outsiders} sind zurück, diesmal nicht bittend. Einer trägt einen Verband, und er zeigt auf euch, während er redet. {a} zählt sie. {b} sagt, was alle denken: dass man das hätte ahnen können.',
    load: { n: 4, area: 'danger', who: 'alle', harms: 'a', steals: 2 },
    visitors: { n: 2, brings: 'zwei, die lieber drinnen wären als dagegen' } },

  { id: 'q_raid_fire', queued: true, cast: { a: 'likes:tends', b: 'high' },
    text: 'Es brennt an zwei Stellen zugleich, und das ist kein Zufall. {outsiders} stehen im Licht und kommen nicht näher. Sie warten, dass ihr die Hände voll habt. {a} schlägt schon auf die Flammen ein. {b} schreit, das Feuer sei nur dafür da, dass ihr nicht zur anderen Seite seht.',
    load: { n: 4, area: 'danger', who: 'alle', harms: 'a', steals: 3 },
    hidden: { by: 'b', text: 'Auf der anderen Seite sind es nur zwei, und einer von ihnen ist fast noch ein Kind.' } },

  { id: 'q_raid_hostage', queued: true, cast: { a: 'strong:need', b: 'low' },
    text: '{outsiders} haben {a} erwischt, draußen, beim Holen. Jetzt kniet {a} vor ihnen, so weit weg, dass man das Gesicht sieht, aber nicht hört, was es sagt. Sie wollen zurück, was ihr genommen habt, und mehr. {b} fragt, wie viel {a} dir wert ist, und fragt es laut.',
    load: { n: 4, area: 'danger', who: 'das Leben von {a}', harms: 'a', steals: 1 },
    hidden: { by: 'b', text: 'Der, der das Messer hält, hat beim letzten Mal seinen Bruder verloren. Er will keine Beute, er will eine Entschuldigung.' } },
];

// Names for people from outside whom no world has named, plain enough for any world.
export const NAMES = ['Anselm', 'Marthe', 'Hannes', 'Lene', 'Veit', 'Dora', 'Konrad', 'Agnes', 'Jakob', 'Ilse', 'Bastian', 'Grete', 'Lorenz', 'Hedwig', 'Matthis', 'Barbara', 'Ruben', 'Else', 'Kilian', 'Judith', 'Simon', 'Katrin', 'Oswald', 'Rosina'];

// What outsiders say when a world has written nothing for them. Nothing here claims a state the rules know.
export const VISITORS_SAY = [
  '{who} sagt, auf dem Weg hierher habe niemand mehr gegrüßt.',
  '{who} nennt den Ort, von dem es bis hierher neun Tage waren, und fragt, ob ihn noch jemand kennt.',
  '{who} fragt zuerst, wie viele ihr seid, und entschuldigt sich dann für die Frage.',
  '{who} sagt, an der letzten Tür habe niemand mehr gewohnt, und trotzdem sei sie verschlossen gewesen.',
  '{who} sagt, welche Arbeit diese Hände können, bevor jemand danach fragt.',
  '{who} beantwortet jede Frage mit einer Gegenfrage, höflich, und sieht dabei an dir vorbei ins Innere.',
];
export const CAPTIVES_SAY = [
  '{who} erzählt von einem Haus mit einer blauen Tür und fragt, ob jemand dort vorbeigekommen ist.',
  '{who} fragt, was ihr mit denen macht, die nicht mehr arbeiten können, und will die Antwort genau.',
  '{who} kennt eure Namen inzwischen und sagt sie auf, einen nach dem anderen, ohne Vorwurf.',
  '{who} bietet an, etwas zu richten, das seit Tagen klappert, und bittet dafür um eine Stunde ohne Fessel.',
  '{who} sagt, zu Hause warte jetzt niemand mehr. So lange warte man nicht.',
  '{who} hat im Schlaf geredet und fragt, ob jemand etwas verstanden hat.',
  '{who} will wissen, wer von euch das hier entschieden hat, und sieht euch dabei der Reihe nach an.',
  '{who} sagt, an die Fessel gewöhne man sich nicht, nur an das Geräusch.',
];

/** Fills the slots of a text. Unknown slots stay visible so tests can find them. */
export function fill(text, world, names, note = '') {
  return text.replace(/\{([a-z]+)(?:\.([a-z]+))?\}/g, (all, key, form) => {
    if (names[key]) return names[key];
    if (key === 'note') return note;
    if (key === 'unit') return world.unit;
    const noun = world.names[key];
    if (!noun) return all;
    return noun[form ?? 'nom'] ?? all;
  }).replace(/^./, (c) => c.toUpperCase()).replace(/([.!?]\s)([a-zäöü])/g, (_, p, c) => p + c.toUpperCase());
}
