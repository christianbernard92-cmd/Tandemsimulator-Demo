// ===== Tandem – NPCs, Quests (pro Nacht variierend) & Freundschaft =====
const NPCs = (() => {

  function L(skin, hair, hairCol, shirt, pants, extra) {
    return Object.assign({ skin, hair, hairCol, shirt, pants }, extra || {});
  }

  // hair: 0 Kurz,1 Lang,2 Spikes,3 Locken,4 Glatze,5 Zopf,6 Irokese
  // Jeder NPC hat mehrere Quest-Varianten – pro Nacht ist eine aktiv!
  const ROSTER = [
    {
      id: 'jonny', name: 'Jonny', map: 'inside', spot: [28, 6], arrive: 0, qshift: 0,
      look: L(0, 6, 8, 10, 1, { facial: 'mustache' }),
      lines: [
        'Hast du das neue IPA probiert? Schmeckt nach Zitrusbombe!',
        'Fußball? Im Tandem? Niemals. Dann geh ich.',
        'Nächsten Sommer: drei Festivals. Mindestens.',
      ],
      arc: true,
      arcDoneLines: [
        'Jonny hebt sein Glas. „Du und ich gegen Samok – das ist gegessen, Kumpel. Auf uns!"',
        'Jonny grinst. „Die Shot-Runde sitzt, oder? Gib den Samok-Leuten Saures, wenn sie kommen."',
      ],
      quests: [
        {
          offer: 'Jonny zieht dich beiseite, ungewöhnlich ernst. „Ey. Diese Szene-Bar Samok schnüffelt hier rum, hast du\'s gehört? Die wollen uns die Stammgäste klauen." Er knallt zwei Gläser auf den Tresen. „Erster Schritt: Stammtisch-Schwur. Trink zwei Helle mit mir – auf das Tandem."',
          type: 'drinkBeer', target: 2, task: 'Stammtisch-Schwur: 2 Helle mit Jonny', time: 35, reward: { coins: 3, renown: 1 },
          done: 'Ihr stoßt an. „Auf das Tandem – und drauf, dass Samok sich warm anziehen kann!" Jonny wirkt sichtlich erleichtert, dass du dabei bist.',
        },
        {
          offer: 'Jonny nickt zufrieden. „Gut. Aber zwei Mann sind kein Laden. Geh rum, red mit allen, schwör sie ein – ich will, dass keiner zu Samok abwandert." (2 Runden in der Sofa-Ecke)',
          type: 'talkSofa', target: 2, task: 'Schwör die Leute ein: 2× Sofa-Talk', time: 40, reward: { coins: 4, renown: 2 },
          done: 'Du machst die Runde. Überall dasselbe: keiner will weg. Jonny grinst breit. „Siehst du? DAS ist das Tandem."',
        },
        {
          offer: 'Jonny legt dir die Hand auf die Schulter. „Du hast bewiesen, dass du für den Laden einstehst. Zeit, dass ich dir meine Geheimwaffe für die Bar-Duelle zeige – damit du Samok eigenhändig aufmischst."',
          type: 'instant', task: 'Jonnys Geheimwaffe lernen', time: 30, reward: { coins: 5, renown: 3 }, teach: 'shot', final: true,
          done: 'Jonny bringt dir die „Shot-Runde" bei – seinen legendären Konter. „Ab jetzt bist du einer von uns. Wenn die Samok-Leute kommen: gib ihnen Saures." 🍺',
        },
        {
          offer: 'Jonny zeigt seine frische Tätowierung. „Kräutertinktur drauf – hilft beim Heilen. Madita hat was gemischt, das liegt noch bei ihr. Kannst du\'s holen?"',
          type: 'fetch', from: 'madita', item: 'Kräutertinktur',
          fetchLine: 'Madita lächelt. „Für Jonny? Natürlich. Hier – frisch gemischt, direkt aus dem Tandem."',
          task: 'Hol Jonnys Kräutertinktur bei Madita', time: 30, reward: { coins: 4 },
          done: 'Jonny reibt die Tinktur vorsichtig auf sein Handgelenk. „Perfekt. Madita ist die beste Tattoopflegerin, die kein Tattoo macht."',
        },
        {
          offer: 'Jonny grinst. „Nächste Woche: Wanderung im Schwarzwald. Meine Karte liegt noch bei Erci – der wollte die Route checken. Hol sie?"',
          type: 'fetch', from: 'erci', item: 'Wanderkarte',
          fetchLine: 'Erci nickt. „Jonnys Wanderkarte! Ich hab kurz die Routen analysiert. Topografisch suboptimal, aber es geht." Er reicht sie dir.',
          task: 'Hol Jonnys Wanderkarte bei Erci', time: 25, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Jonny rollt die Karte aus. „Perfekt. 18 km, 400 Höhenmeter. Wer dabei sein will – nächsten Samstag, 8 Uhr!"',
        },
      ],
    },
    {
      id: 'erci', name: 'Erci', map: 'inside', spot: [31, 17], arrive: 0, qshift: 1,
      look: L(3, 0, 0, 6, 1, { facial: 'beard' }),
      lines: [
        'Frag dich mal: Ist ein Hotdog ein Sandwich? Eben.',
        'Das Universum ist im Grunde nur schlecht dokumentierter Code.',
        'Ich hab da eine Theorie über Aufzüge und das Schicksal...',
      ],
      quests: [
        {
          offer: 'Erci grinst. „Setz dich, mein Freund. Ich hab da eine bahnbrechende Theorie. Hörst du sie dir an?"',
          type: 'instant', task: 'Erci zuhören', time: 30, reward: { coins: 2, xp: ['quatschen', 30] },
          done: 'Erci erklärt 25 Minuten lang, warum Ampeln eigentlich Kunst sind. Du verstehst die Hälfte – aber es war irgendwie genial. 🤯',
        },
        {
          offer: 'Erci zückt sein Handy. „Bro. Eine Minute. Mein neues Startup. Du MUSST den Pitch hören."',
          type: 'instant', task: 'Ercis Startup-Pitch anhören', time: 25, reward: { coins: 3 },
          done: '„Eine App, die andere Apps löscht. Minimalismus als Service. MaaS!" – Du investierst... Applaus. Erci ist zufrieden.',
        },
      ],
    },
    {
      id: 'kili', name: 'Kili', map: 'inside', spot: [23, 8], arrive: 30, qshift: 0,
      look: L(1, 5, 4, 1, 5, {}),
      lines: [
        'Volleyball heute war stark. Aber Tischtennis ist mein Reich.',
        'Alkohol? Nö. Ich brauch keinen, um gut drauf zu sein.',
        'Tetris, Kicker, Tischtennis – such dir was aus, ich gewinn trotzdem.',
      ],
      quests: [
        { offer: 'Kili dreht den Schläger in der Hand. „Du glaubst, du bist gut? Schlag mich im Tischtennis – dann reden wir."', type: 'win', cat: 'tischtennis', target: 1, task: 'Gewinn ein Tischtennis-Match', time: 35, reward: { coins: 4 } },
        { offer: 'Kili wirbelt herum. „Heute Kicker! Vier Tore in einem Match, sonst zählt\'s nicht."', type: 'win', cat: 'kicker', target: 1, task: 'Gewinn eine Kicker-Runde (4+ Tore)', time: 35, reward: { coins: 4 } },
        {
          offer: 'Kili springt auf der Stelle. „Meine Volleyball-Pumpe liegt bei Michi – er hat sie nach dem Spiel eingesteckt. Kannst du sie holen? Ball ist fast platt."',
          type: 'fetch', from: 'michi', item: 'Volleyball-Pumpe',
          fetchLine: 'Michi grinst und zieht die Pumpe aus dem Rucksack. „Ah! Kilis Pumpe! Hab ich beim Kicker-Training mitgenommen. Hier."',
          task: 'Hol Kilis Volleyball-Pumpe bei Michi', time: 25, reward: { coins: 4 },
          done: 'Kili pumpt den Ball auf und schlägt ihn gegen die Wand. „PERFEKT! Fast wie auf dem Platz. Du bist mein Lebensretter."',
        },
        {
          offer: 'Kili raschelt mit Schlüsseln. „Jonny hat meinen Tandem-Ersatzschlüssel letzte Woche angenommen und vergessen zurückzugeben. Ich brauch ihn fürs Wochenende!"',
          type: 'fetch', from: 'jonny', item: 'Tandem-Ersatzschlüssel',
          fetchLine: 'Jonny kramt in seiner Jackentasche. „Oh!! Kilis Schlüssel! Hab ich echt vergessen. Hier – tut mir leid, Kili!"',
          task: 'Hol Kilis Tandem-Ersatzschlüssel bei Jonny', time: 30, reward: { coins: 5, renown: 1 },
          done: 'Kili hängt den Schlüssel an seinen Karabiner. „DANKE. Ohne diesen Schlüssel wäre der Laden am Wochenende nicht offen gewesen. Held des Tandems."',
        },
      ],
    },
    {
      id: 'franzi', name: 'Franzi', map: 'inside', spot: [38, 18], arrive: 45, qshift: 0,
      look: L(1, 1, 2, 4, 5, {}),
      lines: [
        'Diese Couch ist der beste Ort der Welt. Fight me.',
        'Kili und Felix und ich – wilde Studienzeit, sag ich dir.',
        'Mmh, ich bleib einfach liegen. Erzähl mir was Schönes.',
      ],
      quests: [
        { offer: 'Franzi klopft auf das Sofapolster. „Komm, setz dich. Quatsch ein bisschen mit mir, ja?"', type: 'talkSofa', target: 1, task: 'Quatsch eine Runde in der Sofa-Ecke', time: 25, reward: { xp: ['quatschen', 35] } },
        { offer: 'Franzi streckt sich. „Heute ist Laber-Abend. Zwei Runden Sofa-Talk, du und ich und alle."', type: 'talkSofa', target: 2, task: 'Quatsch 2 Runden in der Sofa-Ecke', time: 35, reward: { coins: 3, xp: ['quatschen', 20] } },
        {
          offer: 'Franzi hebt den Arm vom Sofa. „Meine Stricknadeln – Micha hat sie aus Versehen eingesteckt. Kannst du sie holen? Ich will endlich stricken."',
          type: 'fetch', from: 'micha', item: 'Stricknadeln',
          fetchLine: 'Micha kichert. „Franzis Stricknadeln! Die hatte ich gar nicht gemerkt – die lagen unter meinem Mehrweg-Beutel. Hier!"',
          task: 'Hol Franzis Stricknadeln bei Micha', time: 25, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Franzi greift sofort nach den Nadeln und beginnt zu stricken. „Ich strick dir was! ...Irgendwann. Wenn ich mal vom Sofa aufstehe."',
        },
        {
          offer: 'Franzi streckt sich wohlig. „Madita hat für mich Himalaya-Wolle mitgebracht. Liegt bei ihr. Kannst du holen? Ich hebe den Hintern nicht vom Sofa."',
          type: 'fetch', from: 'madita', item: 'Himalaya-Wolle',
          fetchLine: 'Madita lächelt. „Franzis Wolle! Aus echtem Himalaya-Garn. Ich hab sie nach ihrer Energie befragt – sie schwingt sehr angenehm. Hier."',
          task: 'Hol Franzis Himalaya-Wolle bei Madita', time: 30, reward: { coins: 4 },
          done: 'Franzi drückt die Wolle ans Gesicht. „Wunderbar weich. Das wird der beste Schal aller Zeiten. Wenn ich anfange. Irgendwann."',
        },
      ],
    },
    {
      id: 'micha', name: 'Micha', map: 'inside', spot: [34, 18], arrive: 60, qshift: 0,
      look: L(1, 1, 1, 2, 6, { glasses: true }),
      lines: [
        'Ein Butterbier wäre jetzt magisch. Aber alkoholfrei, klar.',
        'Ich bin definitiv ein Ravenclaw. Jonny? Pures Gryffindor-Chaos.',
        'Hast du deinen Mehrwegbecher dabei? Sehr löblich.',
      ],
      quests: [
        { offer: 'Micha lächelt. „Du musst nicht immer Alk trinken, weißt du? Gönn dir mal ein Wasser – dem Planeten und dem Kopf zuliebe."', type: 'drinkWater', target: 1, task: 'Trink ein Wasser an der Bar', time: 25, reward: { xp: ['quatschen', 40] } },
        {
          offer: 'Micha strahlt. „Sortier mich ein! Wir machen das Häuser-Quiz. Jetzt. Es dauert nur kurz!"',
          type: 'instant', task: 'Das Hogwarts-Häuser-Quiz machen', time: 25, reward: { coins: 1, xp: ['quatschen', 30] },
          done: 'Nach 12 sehr detaillierten Fragen steht fest: Du bist ein Hufflepuff. Micha nickt feierlich. „Loyal. Hab ich\'s doch gewusst."',
        },
        {
          offer: 'Micha atmet tief durch. „Ich hab ein Formular für das Landesamt für Umwelt beim Streetworker zur Prüfung gegeben. Kannst du es zurückholen?"',
          type: 'fetch', from: 'street', item: 'Umweltformular',
          fetchLine: 'Der Streetworker nickt respektvoll. „Michas Formular für das Landesamt. Gut ausgefüllt – sehr gründlich. Hier. Lobenswert."',
          task: 'Hol Michas Umweltformular beim Streetworker', time: 25, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Micha prüft das Formular sorgfältig. „Alles korrekt. Jonny sagt, ich bin obsessiv. Aber nachhaltig sein kostet etwas Zeit."',
        },
        {
          offer: 'Micha rollt die Augen. „Jonny und ich wohnen zusammen – er hat den Putzplan in seiner Jackentasche. Hol ihn? Damit er nicht wieder sagt, er hat\'s vergessen."',
          type: 'fetch', from: 'jonny', item: 'WG-Putzplan',
          fetchLine: 'Jonny lacht und kramt. „Der Putzplan! Ja, den hab ich... hier. Sag Micha – ich HAB ihn gelesen. Seite 1."',
          task: 'Hol den WG-Putzplan bei Jonny', time: 20, reward: { coins: 2, xp: ['quatschen', 25] },
          done: 'Micha nimmt den Zettel und pinnt ihn an die Wand. „Danke. Jetzt kann er nicht mehr leugnen, dass er an der Reihe ist."',
        },
      ],
    },
    {
      id: 'max', name: 'Max', map: 'outside', spot: [20, 8], arrive: 75, qshift: 0,
      look: L(1, 0, 4, 11, 0, { facial: 'sideburns' }),
      lines: [
        'Bier, Wein, eine Kippe und gute Leute. Mehr braucht\'s nicht.',
        'Drinnen ist mir zu laut. Hier draußen ist\'s perfekt.',
        'Die Nachtluft, sag ich dir... unbezahlbar.',
      ],
      quests: [
        { offer: 'Max zieht an seiner Zigarette. „Ah, ein Mitstreiter. Komm, mach mit mir eine Pause und rauch eine."', type: 'smoke', target: 1, task: 'Rauch draußen eine mit Max', time: 30, reward: { coins: 3 } },
        { offer: 'Max lehnt an der Wand. „Heute ist Doppel-Pausen-Tag. Zwei Kippen, zwei Gespräche über das Leben."', type: 'smoke', target: 2, task: 'Rauch 2× mit Max draußen', time: 40, reward: { coins: 4 } },
        {
          offer: 'Max reibt die Hände. „Mein Chalk-Bag ist beim letzten Bouldern bei Kili gelandet. Ohne Chalk kein Grip. Kannst du fragen?"',
          type: 'fetch', from: 'kili', item: 'Chalk-Bag',
          fetchLine: 'Kili grinst. „Max\' Chalk-Bag! Hat er bei unserer letzten Boulder-Session vergessen. Hier – ich hab es aufgehoben."',
          task: 'Hol Max\' Chalk-Bag bei Kili', time: 25, reward: { coins: 3 },
          done: 'Max reibt sich die Hände im Chalk. „Jetzt hab ich wieder Grip. Morgen früh: Bouldern, wenn du Lust hast. 8 Uhr, Kletterhalle."',
        },
        {
          offer: 'Max zieht an seiner Zigarette. „Mein Kletterseil – Jonny lagert es im Keller. Ich brauch\'s morgen früh für die Pfalz. Kannst du\'s holen?"',
          type: 'fetch', from: 'jonny', item: 'Kletterseil',
          fetchLine: 'Jonny nickt und geht kurz hinter die Theke. „Max\' Seil! Das haben wir sicher eingelagert. Hier – 50 Meter, gutes Stück."',
          task: 'Hol Max\' Kletterseil bei Jonny', time: 30, reward: { coins: 4, xp: ['quatschen', 15] },
          done: 'Max rollt das Seil sorgfältig auf. „Perfekt. Damit kann man die Schlüsselstelle in der Pfalz klettern. Bier jetzt – Fels morgen."',
        },
      ],
    },
    {
      id: 'robert', name: 'Robert', map: 'inside', spot: [27, 8], arrive: 90, qshift: 0,
      look: L(2, 0, 0, 10, 1, {}),
      lines: [
        'War das eben zu hart? ...Nee. War genau richtig.',
        'Humor ist, wenn man trotzdem lacht. Und ich lache viel.',
        'Ich hab noch zwölf davon. Willst du nicht hören. Doch, willst du.',
      ],
      quests: [
        {
          offer: 'Robert lehnt sich grinsend rüber. „Ich hab da einen Witz. Moralisch... grenzwertig. Aber gut. Willst du?"',
          type: 'instant', task: 'Roberts Witz ertragen', time: 25, reward: { coins: 2, xp: ['quatschen', 20] },
          done: 'Robert erzählt einen Witz, der so unfassbar daneben ist, dass du erst stöhnst – und dann doch lachen musst. Hat er dich. 😈',
        },
        {
          offer: 'Robert reibt sich die Hände. „Roast-Battle. Du gegen mich. Verlierer gibt einen aus. Na?"',
          type: 'instant', task: 'Roast-Battle gegen Robert', time: 30, reward: { coins: 3 },
          done: 'Ihr roastet euch fünf Minuten lang. Robert gewinnt haushoch, gibt dir aber trotzdem Münzen. „Für den Mut. Respekt."',
        },
        {
          offer: 'Robert seufzt. „Meine Inliner-Schutzkappen – hab die bei Max draußen vergessen. Hol sie, bevor er geht?"',
          type: 'fetch', from: 'max', item: 'Inliner-Schutzkappen',
          fetchLine: 'Max lacht. „Roberts Kappen! Hat er letzte Woche beim Skaten vergessen. Hier – ich frag mich, wie er so lange ohne Knie geblieben ist."',
          task: 'Hol Roberts Inliner-Schutzkappen bei Max', time: 25, reward: { coins: 3 },
          done: 'Robert schnallt die Kappen an und macht eine Testdrehung auf der Stelle. „Perfekt. Meine Knie danken dir."',
        },
        {
          offer: 'Robert tippt sich an die Stirn. „Ich hab Michi meine besten Roasts zum Drübersetzen gegeben – hol die Liste zurück, ich brauch sie heute Abend."',
          type: 'fetch', from: 'michi', item: 'Roast-Liste',
          fetchLine: 'Michi grinst. „Roberts Roast-Liste. Ich hab sie auf Nachhaltigkeitspotenzial geprüft. Hier – mit Notizen."',
          task: 'Hol Roberts Roast-Liste bei Michi (Mike)', time: 30, reward: { coins: 4, xp: ['quatschen', 15] },
          done: 'Robert liest die Liste und grinst. „Michi hat Kommentare gemacht! ‚Zu direkt\', ‚Gut.\' – zwei von drei, passt."',
        },
      ],
    },
    {
      id: 'jalil', name: 'Jalil', map: 'inside', spot: [20, 19], arrive: 110, qshift: 0,
      look: L(4, 0, 0, 0, 0, {}),
      lines: [
        'Die Arcade-Maschine? Selbst gelötet. Jeder Pixel mein Baby.',
        'Chiara meinte, ich soll mal Pause machen. Niemals.',
        'Wenn was klemmt am Automaten – einfach treten. Hilft immer.',
      ],
      quests: [
        { offer: 'Jalil deutet stolz auf den Automaten. „Den hab ich selbst gebaut! Los, spiel eine Runde – ich will sehen, wie er sich schlägt."', type: 'play', cat: 'tetris', target: 1, task: 'Spiel eine Runde Tetris am Automaten', time: 35, reward: { coins: 3 } },
        { offer: 'Jalil tippt auf den Bildschirm. „Stresstest! Zwei Runden hintereinander. Für die Wissenschaft... äh, Wartung!"', type: 'play', cat: 'tetris', target: 2, task: 'Spiel 2 Runden Tetris', time: 45, reward: { coins: 5 } },
        {
          offer: 'Jalil vibriert vor Aufregung. „Ich mach Tandem-Merch! T-Shirts, Sticker, alles! Erci hat den ersten Entwurf – hol ihn, ich will loslegen!"',
          type: 'fetch', from: 'erci', item: 'Merch-Entwurf',
          fetchLine: 'Erci nickt und reicht ein Blatt rüber. „Der Tandem-Merchandise-Entwurf. Ich hab noch einen Loop-Algorithmus für die Schrift optimiert. Jalil wird staunen."',
          task: 'Hol Jalils Merch-Entwurf bei Erci', time: 25, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Jalil schaut den Entwurf an und nickt langsam. „Mmh. Das Logo ist 3 Pixel zu weit links. Aber Erci hat Talent. Version 2 wird LEGENDARY!"',
        },
        {
          offer: 'Jalil zeigt auf den Automaten. „Ich will Schutz-Sticker drauf – Madita hat welche bemalt! Sind bei ihr. Kannst du holen?"',
          type: 'fetch', from: 'madita', item: 'Schutzamulett-Sticker',
          fetchLine: 'Madita lächelt und öffnet eine kleine Dose. „Für Jalils Automaten? Mit viel positiver Energie gemalt. Die werden ihn beschützen."',
          task: 'Hol Jalils Schutzamulett-Sticker bei Madita', time: 30, reward: { coins: 4 },
          done: 'Jalil klebt einen Sticker vorsichtig auf den Automaten. „Schöner Schutzcharm. Ich glaub nicht wirklich dran – aber der Automat läuft seitdem 12% zuverlässiger."',
        },
      ],
    },
    {
      id: 'michi', name: 'Michi (Mike)', map: 'inside', spot: [24, 19], arrive: 130, qshift: 0,
      look: L(1, 0, 3, 5, 0, {}),
      lines: [
        'Nenn mich Mike. Oder Michi. Ist mir ehrlich gesagt egal.',
        'Kicker ist Kopfsache. Und ein bisschen Glück.',
        'Eine Runde noch. Dann noch eine. Dann noch eine...',
      ],
      quests: [
        { offer: 'Mike wirbelt eine Kickerstange. „Hey, frische Beine! Hau eine Runde am Kicker raus, ja?"', type: 'play', cat: 'kicker', target: 1, task: 'Spiel eine Runde Kicker', time: 30, reward: { coins: 2 } },
        { offer: 'Mike kreidet ein Turnier-Tableau an. „Best of Two! Zwei Runden Kicker, zeig was du kannst."', type: 'play', cat: 'kicker', target: 2, task: 'Spiel 2 Runden Kicker', time: 40, reward: { coins: 4 } },
        {
          offer: 'Michi tritt ein Brett weg. „Ich hab eine Petition fürs Straßenbauamt eingereicht. Der Streetworker hat sie zur Prüfung – hol sie zurück?"',
          type: 'fetch', from: 'street', item: 'Skatepark-Petition',
          fetchLine: 'Der Streetworker nickt. „Michis Petition für den Skatepark. Ich hab sie gelesen – solide. Gut formuliert." Er gibt sie dir.',
          task: 'Hol Michis Skatepark-Petition beim Streetworker', time: 30, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Michi rollt die Petition auf. „47 Unterschriften und ein positives Votum! Das Straßenbauamt MUSS reagieren. Du bist mein Held."',
        },
        {
          offer: 'Michi klopft auf sein Board. „Mein Wachs – ich glaub, Jalil hat\'s versehentlich eingesteckt. Kannst du mal fragen?"',
          type: 'fetch', from: 'jalil', item: 'Skateboard-Wachs',
          fetchLine: 'Jalil wühlt in seiner Jackentasche. „Oh! Das ist Michis Wachs! Der sucht das bestimmt. Hier – sorry!"',
          task: 'Hol Michis Skateboard-Wachs bei Jalil', time: 25, reward: { coins: 4 },
          done: 'Michi reibt das Board ein und dreht eine Pirouette. „VIEL besser. Danke, Kumpel – Jalil ist super, aber manchmal etwas... zerstreut."',
        },
      ],
    },
    {
      id: 'madita', name: 'Madita', map: 'inside', spot: [18, 21], arrive: 150, qshift: 0,
      look: L(1, 1, 9, 3, 3, {}), dog: true,
      lines: [
        'Spürst du die Energie heute Abend? Ziemlich klares Feld.',
        'Mein Hund heißt Mango. Er ist ein alter Seelenhund.',
        'Ich hab Mango und meinen Kräutertee – mir geht\'s prächtig. ✨',
      ],
      quests: [
        {
          offer: 'Madita mustert dich. „Deine Aura flackert heute. Komm, ich lese kurz deine Energie. Mango assistiert."',
          type: 'instant', task: 'Energie-Reading über dich ergehen lassen', time: 30, reward: { xp: ['quatschen', 25], coins: 1 },
          done: '„...und dein drittes Chakra ist überraschend aufgeräumt." Mango bellt zustimmend. Du fühlst dich seltsam geschmeichelt.',
        },
        {
          offer: 'Madita streichelt Mango. „Er mag dich. Geh mit ihm eine Runde an die frische Luft, ja? Tut euch beiden gut."',
          type: 'smoke', target: 1, task: 'Geh einmal raus an die frische Luft', time: 30, reward: { xp: ['quatschen', 20], coins: 2 },
          done: 'Mango tollt draußen herum, du atmest durch. Madita nickt wissend, als du zurückkommst. „Gereinigt."',
        },
        {
          offer: 'Madita atmet tief ein. „Meine Kräuter – Lavendel, Thymian, Bergamotte – hab sie Micha zur Lagerung gegeben. Kannst du sie mir holen?"',
          type: 'fetch', from: 'micha', item: 'Kräutersäckchen',
          fetchLine: 'Micha nickt. „Maditas Kräuter! Habe sie kühl und trocken gelagert – sehr umweltfreundlich verpackt. Hier." Sie gibt dir ein duftendes Säckchen.',
          task: 'Hol Maditas Kräutersäckchen bei Micha', time: 25, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Madita atmet tief ein. „Mmh. Perfekt gelagert. Dafür bekommst du eine kostenlose Aura-Reinigung." Mango nickt zustimmend.',
        },
        {
          offer: 'Madita schaut verträumt. „Mein Wien-Stadtplan – ich war drei Jahre da. Felix hat ihn ausgeliehen. Hol ihn?"',
          type: 'fetch', from: 'felix', item: 'Wien-Stadtplan',
          fetchLine: 'Felix schaut überrascht. „Maditas Stadtplan? Ich hab kurz die Topografie studiert – sehr interessante Stadtentwicklung. Faszinierend!" Er reicht ihn dir.',
          task: 'Hol Maditas Wien-Stadtplan bei Felix', time: 30, reward: { coins: 3, xp: ['quatschen', 15] },
          done: 'Madita streicht über den Plan. „Wien... Das nächste Mal nimmst du Mango und mich mit. Als Seelenverwandte haben wir da so eine Abmachung." Mango bellt.',
        },
      ],
    },
    {
      id: 'felix', name: 'Felix', map: 'inside', spot: [36, 19], arrive: 180, qshift: 0,
      look: L(1, 0, 1, 8, 2, { glasses: true }),
      lines: [
        'Wusstest du, dass Oktopusse drei Herzen haben? Faszinierend.',
        'Ich hab gerade ein Paper über mittelalterliche Bierbraukunst gelesen.',
        'Frag mich irgendwas. Wirklich. Irgendwas.',
      ],
      quests: [
        { offer: 'Felix schiebt die Brille hoch. „Konversation ist eine Kunst. Übe sie – steig eine Stufe im Quatschen auf, dann reden wir."', type: 'levelup', cat: 'quatschen', target: 1, task: 'Steige eine Stufe in Quatschen auf', time: 40, reward: { coins: 5 } },
        { offer: 'Felix deutet zur Dartscheibe. „Darts ist angewandte Ballistik! Wirf eine Runde – ich notiere die Messwerte."', type: 'play', cat: 'darts', target: 1, task: 'Spiel eine Runde Darts', time: 30, reward: { coins: 4 } },
        {
          offer: 'Felix schiebt die Brille hoch. „Jalil wollte mein Werkstoffkunde-Buch lesen. Finde ich gut! Aber er hat es jetzt schon drei Wochen. Hol es zurück?"',
          type: 'fetch', from: 'jalil', item: 'Werkstoffkunde-Buch',
          fetchLine: 'Jalil wühlt in seiner Tasche und zieht ein dickes Buch heraus. „Felix\' Buch! Ich hab Seite 1 gelesen – sehr interessant. Der Rest... nächste Woche."',
          task: 'Hol Felix\' Werkstoffkunde-Buch bei Jalil', time: 25, reward: { coins: 3, xp: ['quatschen', 25] },
          done: 'Felix nimmt das Buch und prüft es liebevoll. „Unversehrt. Gut. Kapitel 7 über Festigkeitslehre ist übrigens phänomenal – empfehle ich Jalil ausdrücklich."',
        },
        {
          offer: 'Felix tritt von einem Fuß auf den anderen. „Erci und ich haben über Geopolitik debattiert – meine Notizen sind noch bei ihm. Ich brauch sie zum Weiterdenken."',
          type: 'fetch', from: 'erci', item: 'Geopolitik-Notizen',
          fetchLine: 'Erci reicht ein Heft rüber. „Felix\' Geopolitik-Aufzeichnungen! Wir hatten eine intensive Debatte. Er hat Recht. Sage ich aber nicht laut."',
          task: 'Hol Felix\' Geopolitik-Notizen bei Erci', time: 30, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Felix schlägt das Heft auf und beginnt sofort zu schreiben. „Gut. Erci hatte interessante Punkte. Statistisch war meine Analyse jedoch präziser."',
        },
      ],
    },
    {
      id: 'street', name: 'Streetworker', map: 'inside', spot: [22, 27], arrive: 210, qshift: 0,
      look: L(2, 0, 6, 9, 0, { glasses: true }),
      lines: [
        'Alles ruhig hier? Gut. Macht weiter, aber haltet\'s sauber.',
        'Die Stadt hat wieder neue Ideen. Ich bin nur der Bote.',
        'Solange keiner randaliert, bin ich der entspannteste Typ hier.',
      ],
      quests: [
        {
          offer: 'Der Streetworker nickt dir zu. „Ich schau nur nach dem Rechten. Ach – die Stadt hat eine neue Auflage geschickt. Kurz Zeit?"',
          type: 'instant', task: 'Neue Auflage anhören', time: 20, reward: { coins: 2 },
          done: 'Neue Auflage: Ab sofort Pfand auf alle Becher und um 3 Uhr ist Schluss. Du nickst kooperativ – er drückt dir ein Trinkgeld in die Hand.',
        },
        {
          offer: 'Der Streetworker seufzt. „Beschwerde von den Nachbarn. Zu laut, zu fröhlich. Hilfst du mir, das Protokoll auszufüllen?"',
          type: 'instant', task: 'Beim Protokoll helfen', time: 25, reward: { coins: 3 },
          done: 'Unter „Art der Störung" schreibt ihr gemeinsam: „Übermäßige Lebensfreude". Er grinst. „Das geht so raus."',
        },
        {
          offer: 'Der Streetworker murmelt. „Die Stadt schickt ständig neue Pläne – Felix hat den neuesten Ordner, weil er eh alles liest. Hol ihn zurück?"',
          type: 'fetch', from: 'felix', item: 'Stadtentwicklungsplan',
          fetchLine: 'Felix hält den Ordner hoch. „Der Stadtentwicklungsplan! Faszinierend – habe die topografischen Implikationen studiert. Hier." Er reicht ihn hin.',
          task: 'Hol den Stadtentwicklungsplan bei Felix', time: 25, reward: { coins: 4, xp: ['quatschen', 15] },
          done: 'Er überfliegt die Seiten. „Hmm. Neue Auflagen ab nächstem Quartal. Ich schau, was das fürs Tandem bedeutet."',
        },
        {
          offer: 'Der Streetworker senkt die Stimme. „Unter uns – ich bewerbe mich auf eine neue Stelle. Erci hat meine Mappe gedruckt. Diskret, ja?"',
          type: 'fetch', from: 'erci', item: 'Bewerbungsmappe',
          fetchLine: 'Erci nickt verschwörerisch. „Die Bewerbungsmappe des Streetworkers! Ich hab sogar das Layout optimiert. Sehr professionell. Hier."',
          task: 'Hol die Bewerbungsmappe diskret bei Erci', time: 30, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Er nimmt die Mappe und nickt. „Danke. Wenn das klappt: mehr Verantwortung, bessere Zeiten – und ich sorg trotzdem dafür, dass das Tandem in guten Händen bleibt."',
        },
      ],
    },
    // ---- Neue NPCs ----
    {
      id: 'steffson', name: 'Steff & Steffi', map: 'inside', spot: [25, 14], arrive: 90, qshift: 0,
      look: L(2, 3, 5, 3, 3, {}),
      pair: L(0, 1, 4, 6, 5, {}),  // Steffi: helle Haut, langes blondes Haar (#e6c84f), anderes Outfit
      lines: [
        '„Wir sind SO ein gutes Team!" – Steff. Steffi nickt.',
        'Steffi findet, der Kicker ist zu hoch eingestellt. Steff auch.',
        '„Wir haben uns hier kennengelernt!" – rufen beide gleichzeitig.',
      ],
      quests: [
        {
          offer: 'Steff und Steffi zeigen auf die Bar. „Wir teilen IMMER. Wir machen ALLES zusammen. Hol uns eins an der Bar – ein Spezi!" – Stereo.',
          type: 'fetch', from: 'bar', item: 'Spezi', barCost: 3,
          task: 'Kauf ein Spezi an der Bar und bring es zu Steff & Steffi', time: 20, reward: { coins: 3, xp: ['quatschen', 20] },
          done: 'Sie trinken reihum, wortlos synchron. Gänsehaut. Aber auch sehr süß.',
        },
        {
          offer: 'Steff (oder Steffi?) zupft dich am Ärmel. „Wir wollen Tischtennis spielen – aber keiner will gegen zwei antreten. Spiel du gegen uns!"',
          type: 'win', cat: 'tischtennis', target: 1, task: 'Gewinn ein Match gegen Steff & Steffi', time: 35, reward: { coins: 4 },
          done: 'Du gewinnst! Steff und Steffi geben sich gegenseitig die Schuld – liebevoll. „Nächstes Mal: zusammen gegen dich!"',
        },
        {
          offer: 'Steff & Steffi schlagen eine Wette vor. „Drei Darts im Bull. Wir zahlen, wenn\'s klappt – liegst du daneben, zahlst du je einen aus."',
          type: 'play', cat: 'darts', target: 1, task: 'Nimm Steff & Steffis Dart-Wette an', time: 30, reward: { coins: 5 },
          done: '„Wahnsinn!" – beide gleichzeitig. Die Reaktion ist identisch, egal was passiert. Sie zahlen großzügig.',
        },
        {
          offer: 'Steff & Steffi haben ihre Jacken verwechselt. „Kili hat beim Rausgehen BEIDE Jacken mitgenommen! Hol sie, bitte!"',
          type: 'fetch', from: 'kili', item: 'die Jacken',
          fetchLine: 'Kili hebt die Augenbraue. „Zwei Jacken? Hatte ich gar nicht gemerkt... hier." Er kramt sie aus seinem Rucksack.',
          task: 'Hol Steff & Steffis Jacken bei Kili', time: 30, reward: { coins: 4, xp: ['quatschen', 15] },
          done: 'Steff und Steffi tauschen die Jacken – in Echtzeit synchron. „Du bist unser Lieblingsmensch." „Außer uns natürlich." In Stereo.',
        },
        {
          offer: 'Steff & Steffi planen einen Tagesausflug. „Jalil hat unsere Festivalflyer – kannst du die holen? Wir suchen Mitreisende."',
          type: 'fetch', from: 'jalil', item: 'Festivalflyer',
          fetchLine: 'Jalil wühlt in der Tasche. „Die Flyer von Steff und Steffi! Ich hab die völlig vergessen. Hier – Entschuldigung!"',
          task: 'Hol Steff & Steffis Festivalflyer bei Jalil', time: 25, reward: { coins: 3, xp: ['quatschen', 20] },
          done: '„Super!" – in Stereo. Sie verteilen die Flyer sofort an alle im Raum. Jalil kriegt einen direkt ins Gesicht.',
        },
      ],
    },
    {
      id: 'gressi', name: 'Gressi', map: 'inside', spot: [26, 15], arrive: 120, qshift: 0,
      look: L(3, 3, 2, 7, 4, { glasses: true }),
      lines: [
        '„Faszinant, wie Großraumveranstaltungen die lokale Infrastruktur belasten. Aber ich amüsiere mich."',
        '„Wusstest du, dass der Wasserturm topografisch auf einem ehemaligen Schwemmfächer steht?"',
        '„Jonny und ich – seit dem ersten Semester. Er hat nie Geografie verstanden, aber er hört immer zu."',
      ],
      quests: [
        {
          offer: 'Gressi schiebt die Brille hoch. „Ich führe eine Feldstudie über Barkultur durch. Zehn Minuten Interview? Vollständig ethisch geprüft."',
          type: 'instant', task: 'Gressis Barkultur-Interview geben', time: 25, reward: { coins: 2, xp: ['quatschen', 35] },
          done: 'Gressi stellt präzise, methodisch korrekte Fragen und lacht genau einmal – kontrolliert. „Sehr aufschlussreich. Danke für deine Partizipation."',
        },
        {
          offer: 'Gressi zieht einen Zettel raus. „Ich habe einen Witz. Intersektional geprüft, niemanden verletzend. Drei Sekunden Investition."',
          type: 'instant', task: 'Gressis intersektionalen Witz anhören', time: 20, reward: { coins: 3, xp: ['quatschen', 25] },
          done: 'Gressi: „Warum trinken Geographen auf Partys? Weil sie den Raum für sich beanspruchen." Eine Pause. Dann ein kurzes, kontrolliertes Lachen. „Der ist neu."',
        },
        {
          offer: 'Gressi klopft auf sein Notizbuch. „Kleine Lektion: Geomorphologie. Jonny hat schon zugesagt. Komm in die Sofa-Ecke?"',
          type: 'talkSofa', target: 1, task: 'Gressis Geo-Lektion beiwohnen', time: 30, reward: { coins: 3, xp: ['quatschen', 40] },
          done: 'Gressi erklärt 25 Minuten Geomorphologie. Du verstehst: Berge, Wasser, Zeit. Jonny schläft halb. Du nicht.',
        },
        {
          offer: 'Gressi lehnt sich vor. „Meine Geomorphologie-Skizzen liegen bei Erci – er wollte einen Blick riskieren. Kannst du sie holen?"',
          type: 'fetch', from: 'erci', item: 'Geo-Skizzen',
          fetchLine: 'Erci kramt in seiner Tasche. „Gressis Skizzen! Ich hab kurz drin gezeichnet – er findet das bestimmt gut." Er reicht das Heft rüber.',
          task: 'Hol Gressis Geo-Skizzen bei Erci', time: 30, reward: { coins: 4, xp: ['quatschen', 20] },
          done: 'Gressi öffnet das Heft und schaut lange. „Erci hat Lemniskaten eingezeichnet. Ungefragt. Topografisch irrelevant. Aber... interessant."',
        },
        {
          offer: 'Gressi murmelt. „Jonny hat mein Promotions-Exkursionsheft. Er wird es nie lesen, aber ich probiere es trotzdem."',
          type: 'fetch', from: 'jonny', item: 'Exkursionsheft',
          fetchLine: 'Jonny wühlt in seiner Jacke. „Oh! Das Heft! Hab ich tatsächlich noch. Ich hab auf Seite 1 geschaut – sehr schöne Karten!" Er gibt es dir.',
          task: 'Hol Gressis Exkursionsheft bei Jonny', time: 25, reward: { coins: 3, xp: ['quatschen', 30] },
          done: 'Gressi nimmt das Heft, ohne die Miene zu verziehen. „Seite 1. Danke, Jonny." Dann zu dir: „Das ist bereits Fortschritt."',
        },
      ],
    },
  ];

  // Samok-Rivalen: laufen während des Boss-Kampfs (Story-State 'boss') physisch im Tandem herum.
  const RIVALS = [
    { id: 'samok_levi', name: 'Levi', map: 'inside', spot: [26, 12], look: L(1, 2, 0, 10, 1, { glasses: true }) },
    { id: 'samok_mara', name: 'Mara', map: 'inside', spot: [26, 12], look: L(2, 5, 9, 7, 1, {}) },
    { id: 'samok_samir', name: 'Samir', map: 'inside', spot: [26, 12], look: L(3, 0, 0, 10, 1, { facial: 'beard' }) },
  ];

  // Laufzeit-Felder vorbereiten
  function initActor(n) {
    n.px = n.spot[0] * TILE + 8; n.py = n.spot[1] * TILE + 8;
    n.homeT = [n.spot[0], n.spot[1]];
    n.dir = 0; n.frame = 0; n.animT = 0;
    n.moveT = null;
    n.wanderT = 2 + Math.random() * 6;
    n.emote = null; n.emoteWait = 4 + Math.random() * 8;
  }
  ROSTER.forEach(initActor);
  RIVALS.forEach(n => { n.rival = true; initActor(n); });

  const MAPS = { inside: World, outside: Outside };

  function presentRivals(mapId) {
    const id = (window.Story && Story.activeRival) ? Story.activeRival() : null;
    if (!id) return [];
    return RIVALS.filter(n => n.map === mapId && n.id === id);
  }
  function actorsOn(mapId) { return onMap(mapId).concat(presentRivals(mapId)); }

  function attends(n) {
    const d = Stats.data;
    if (!d) return false;
    if (n.id === 'erci') return true;
    if (!d.attending || !d.attending.length) return true;
    return d.attending.includes(n.id);
  }
  function present(n) { return Stats.data && attends(n) && Stats.data.minutes >= n.arrive; }
  function onMap(mapId) { return ROSTER.filter(n => n.map === mapId && present(n)); }
  function byId(id) { return ROSTER.find(n => n.id === id); }
  function lookOf(id) { const n = ROSTER.find(x => x.id === id) || RIVALS.find(x => x.id === id); return n ? n.look : null; }

  function attendeesToday() {
    return ROSTER.filter(n => attends(n)).slice().sort((a, b) => a.arrive - b.arrive);
  }
  function absentToday() { return ROSTER.filter(n => !attends(n)); }

  function rollAttendance() {
    let out;
    do {
      out = ['erci'];
      ROSTER.forEach(n => { if (n.id !== 'erci' && Math.random() < 0.65) out.push(n.id); });
    } while (out.length < 6);
    return out;
  }

  // ---------- Sofa-Gossip ----------
  const GOSSIP = {
    jonny: ['Jonny schwört, das neue IPA sei „lebensverändernd".', 'Jonny plant schon wieder das nächste Festival.', 'Jonny verlässt fast den Raum, als jemand „Fußball" sagt.'],
    kili: ['Kili hat heute drei Leute am Kicker zerlegt – komplett nüchtern.', 'Kili trinkt nur Mate und ist trotzdem der Lauteste.', 'Kili erzählt vom letzten Volleyball-Match.'],
    micha: ['Micha sortiert gerade alle ins Hogwarts-Haus ein.', 'Micha hat für jede Gelegenheit einen Mehrwegbecher dabei.', 'Micha und Jonny streiten liebevoll übers Butterbier.'],
    erci: ['Erci erklärt, warum Aufzüge eigentlich Zeitmaschinen sind.', 'Erci pitcht ungefragt sein drittes Startup des Abends.', 'Erci sagt aus Versehen etwas erstaunlich Tiefgründiges.'],
    michi: ['Mike will „nur noch eine Runde" Kicker. Zum fünften Mal.', 'Mike weiß selbst nicht, ob er heute Mike oder Michi ist.'],
    robert: ['Robert reißt einen Witz, der gerade so legal ist.', 'Robert grinst verdächtig – besser nicht nachfragen.'],
    max: ['Max ist mal wieder draußen am Rauchen.', 'Max philosophiert über den perfekten Wein zur Kippe.'],
    franzi: ['Franzi ist mit der Couch verwachsen und stolz drauf.', 'Franzi schwärmt von der wilden Studienzeit mit Kili und Felix.'],
    felix: ['Felix erklärt zum dritten Mal, dass Oktopusse drei Herzen haben.', 'Felix hat ein ganzes Paper über Bierbraukunst gelesen.'],
    jalil: ['Jalil bastelt heimlich am Arcade-Automaten weiter.', 'Jalil vermisst Chiara, sagt es aber natürlich nicht.'],
    madita: ['Madita liest gerade jemandem die Aura – Mango assistiert.', 'Madita schwört, der Nebenraum habe „besondere Energie".'],
    street: ['Der Streetworker erwähnt beiläufig eine neue Auflage.', 'Der Streetworker nickt zufrieden – alles im grünen Bereich.'],
    steffson: ['Steff und Steffi sagen wieder alles gleichzeitig.', 'Steff & Steffi überlegen, ob sie ihre Instagram-Profile zusammenlegen.'],
    gressi: ['Gressi erklärt gerade jemandem den Unterschied zwischen Karte und Territorium.', 'Gressi hat einen Witz erzählt – er war statistisch korrekt.'],
  };
  function gossip() {
    const here = onMap('inside').filter(n => GOSSIP[n.id]);
    const pool = here.length ? here : ROSTER.filter(n => GOSSIP[n.id]);
    const n = pick(pool);
    return pick(GOSSIP[n.id]);
  }
  function twoNames() {
    const here = onMap('inside').map(n => n.name);
    if (here.length >= 2) {
      const a = pick(here); let b = pick(here); let g = 0;
      while (b === a && g++ < 6) b = pick(here);
      return [a, b];
    }
    if (here.length === 1) return [here[0], here[0]];
    return ['Jonny', 'Kili'];
  }

  // ---------- Beziehungs-Lore ----------
  const LORE = {
    jonny: {
      bffCat: 'trinken', fav: 'getraenk', perk: 'Bester Kumpel an der Bar (+20% Trink-XP)',
      story3: 'Jonny wird ehrlich: „Die Festivals, das Bier, der ganze Lärm – das ist meine Art, nicht stehenzubleiben." Kurzer Moment. Dann grinst er wieder.',
      story5: 'Jonny boxt dir an die Schulter. „Weißt du was? Du gehörst zur Crew. Nächstes Festival kommst du mit, kein Wenn und Aber." Er meint es ernst.',
    },
    kili: {
      bffCat: 'tischtennis', fav: 'kram', perk: 'Sparringspartner (+20% Tischtennis-XP)',
      story3: 'Kili dreht den Schläger. „Alle denken, ich brauch keinen Alk, um Spaß zu haben. Stimmt auch. Aber manchmal ist das einsam, weißt du?"',
      story5: 'Kili nickt dir respektvoll zu. „Du bist der Erste, der mich nüchtern unter den Tisch quatscht. Bruder im Geiste. Echt jetzt."',
    },
    micha: {
      bffCat: 'quatschen', fav: 'blume', perk: 'Seelenverwandte (+20% Quatsch-XP)',
      story3: 'Micha lächelt. „Jonny ist mein Chaos, aber ich brauch auch Leute, mit denen man tief reden kann. So wie jetzt."',
      story5: 'Micha drückt dir einen selbstgemachten Mehrweg-Talisman in die Hand. „Für die Erde – und für uns. Du bist Familie."',
    },
    erci: {
      bffCat: null, fav: 'kram', perk: 'Investor (Quest-Belohnungen +1 🪙)',
      story3: 'Erci wird leise. „Die ganzen Startups? Ich will einfach was bauen, das bleibt. Bevor ich selbst... naja. Tiefsinnig genug für heute."',
      story5: 'Erci legt dir die Hand auf die Schulter. „Mein bestes Investment war nie eine App. Es waren die Leute. Du gehörst dazu, Bro."',
    },
    michi: {
      bffCat: 'kicker', fav: 'snack', perk: 'Kicker-Buddy (+20% Kicker-XP)',
      story3: 'Mike zuckt mit den Schultern. „Mike, Michi, egal – Hauptsache, jemand ruft mich für eine Runde. Allein zocken ist doof."',
      story5: 'Mike grinst breit. „Du bist mein Stamm-Gegner. Best of unendlich, ab jetzt für immer." Faustcheck.',
    },
    robert: {
      bffCat: null, fav: 'snack', perk: 'Eisbrecher (mehr 🪙 aus seinen Quests)',
      story3: 'Robert wird kurz ernst. „Die Witze sind ein Schutzschild, schon klar. Aber bei dir muss ich grad gar nichts beweisen."',
      story5: 'Robert reicht dir die Hand. „Kein Witz jetzt: Du bist einer der Guten. Sag\'s aber keinem weiter, ruiniert meinen Ruf."',
    },
    max: {
      bffCat: null, fav: 'getraenk', perk: 'Rauch-Kumpel (Rauchen wirkt stärker + 🪙)',
      story3: 'Max bläst Rauch in die Nacht. „Drinnen der Trubel, hier draußen die Ruhe. Beides braucht der Mensch. Schön, dass du das verstehst."',
      story5: 'Max stößt mit dir an. „Bier, Wein, gute Luft und ein echter Freund. Mehr will ich vom Leben nicht. Auf uns."',
    },
    franzi: {
      bffCat: 'quatschen', fav: 'snack', perk: 'Couch-Crew (+20% Quatsch-XP)',
      story3: 'Franzi macht Platz auf der Couch. „Kili, Felix und ich – wir haben uns nie aus den Augen verloren. Schön, wenn der Kreis größer wird."',
      story5: 'Franzi gähnt zufrieden. „Du bist jetzt offiziell Teil der Couch-Crew. Höchste Ehre, die ich zu vergeben habe."',
    },
    felix: {
      bffCat: 'darts', fav: 'kram', perk: 'Wett-Analyst (+20% Darts-XP)',
      story3: 'Felix schiebt die Brille hoch. „Ich weiß so viel – und manchmal so wenig darüber, wie man Freunde findet. Mit dir ist es leicht."',
      story5: 'Felix strahlt. „Faszinierend: Die wertvollste Erkenntnis war, dass du mein Freund bist. Empirisch eindeutig belegt."',
    },
    jalil: {
      bffCat: 'tetris', fav: 'kram', perk: 'Mit-Bastler (+20% Tetris-XP)',
      story3: 'Jalil klopft auf den Automaten. „Den hab ich gebaut, als Chiara weg war. Hat geholfen. Reden hilft aber auch. Danke dafür."',
      story5: 'Jalil zeigt dir heimlich einen zweiten Automaten in Einzelteilen. „Wollen wir den zusammen bauen? Du und ich. Partner."',
    },
    madita: {
      bffCat: null, fav: 'blume', perk: 'Gute Energie (Nebenraum öfter offen)',
      story3: 'Madita lächelt wissend. „Mango mag nicht jeden. Dich mag er. Das sagt mehr über dich als tausend Worte."',
      story5: 'Madita legt dir einen Kräuterbeutel hin. „Deine Energie und meine schwingen im Einklang. Mango stimmt zu." Er wedelt heftig.',
    },
    street: {
      bffCat: null, fav: 'getraenk', perk: 'Guter Draht zur Stadt (+Renommee pro Abend)',
      story3: 'Der Streetworker wird locker. „Offiziell schau ich nur nach dem Rechten. Inoffiziell mag ich diesen Laden. Sehr sogar."',
      story5: 'Er senkt die Stimme. „Solange ich hier bin, passiert dem Tandem nichts. Versprochen. Unter Freunden."',
    },
    steffson: {
      bffCat: 'trinken', fav: 'getraenk', perk: 'Team-Power (+20% Trink-XP)',
      story3: 'Steff nimmt das Wort, Steffi ergänzt: „Wir hatten kurz getrennte Phasen. Klingt komisch, war komisch. Aber dann haben wir uns hier im Tandem wieder getroffen." Pause. „Gleichzeitig."',
      story5: 'Steff & Steffi geben dir ein simultanes High-Five – natürlich synchronisiert. „Du bist der einzige Mensch, dem wir beide gleichzeitig vertrauen. Außer uns gegenseitig natürlich."',
    },
    gressi: {
      bffCat: 'quatschen', fav: 'kram', perk: 'Geo-Insight (+20% Quatsch-XP)',
      story3: 'Gressi räuspert sich. „Jonny und ich – er hat nie auch nur einen Höhenlinien-Kurs bestanden. Aber er hat immer zugehört. Das ist mehr, als die meisten tun."',
      story5: 'Gressi reicht dir eine handgezeichnete Karte des Tandems. Detailliert. Maßstabsgerecht. „Du navigierst den sozialen Raum hier mit bemerkenswerter Kompetenz. Das ist mein höchstes Kompliment."',
    },
  };

  function isBff(id) { return Stats.data && (Stats.data.friends[id] || 0) >= 15; }
  function bffXpMult(cat) {
    let m = 1;
    for (const id in LORE) {
      if (LORE[id].bffCat === cat && isBff(id)) m *= 1.2;
    }
    return m;
  }

  // ---------- Geschenke ----------
  const NPC_GIFTS = {
    jonny: { icon: '🍺', name: 'Sixpack IPA', price: 7, line: '„Ein ganzes Sixpack IPA?! Du bist ein wahrer Freund!"' },
    kili: { icon: '🧉', name: 'Kasten Club Mate', price: 6, line: '„Mate-Nachschub! Damit halt ich locker bis 3 Uhr durch. Danke!"' },
    micha: { icon: '🪄', name: 'Echtes Butterbier', price: 6, line: '„Butterbier?! Das ist ja magisch. Voll lieb von dir!"' },
    erci: { icon: '📟', name: 'Retro-Gadget', price: 7, line: '„Oha, ein Sammlerstück! Da geht mein Tüftlerherz auf, Bro."' },
    michi: { icon: '⚽', name: 'Neuer Kickerball', price: 5, line: '„Frischer Ball! Jetzt wird erst recht gezockt. Top!"' },
    robert: { icon: '🃏', name: 'Scherzartikel-Set', price: 5, line: '„Furzkissen UND Juckpulver? Du verstehst mich wirklich."' },
    max: { icon: '🍷', name: 'Flasche Rotwein', price: 7, line: '„Ein guter Tropfen für draußen. Sehr aufmerksam, Kumpel!"' },
    franzi: { icon: '🛋️', name: 'Kuschelkissen', price: 5, line: '„Noch ein Kissen für die Couch?! Du sprichst meine Sprache."' },
    felix: { icon: '📚', name: 'Seltenes Buch', price: 7, line: '„Eine Erstausgabe! Faszinierend. Tausend Dank!"' },
    jalil: { icon: '🔧', name: 'Lötkolben-Set', price: 6, line: '„Perfekt fürs nächste Bastelprojekt. Du kennst mich!"' },
    madita: { icon: '🌿', name: 'Räucherstäbchen', price: 5, line: '„Die Schwingungen sind sofort reiner. Danke, Seele."' },
    street: { icon: '☕', name: 'Thermoskanne Kaffee', price: 5, line: '„Für die langen Schichten. Sehr fürsorglich von dir!"' },
    steffson: { icon: '🎭', name: 'Pärchen-Gutschein', price: 6, line: '„Oh, das brauchen wir gar nicht – WIR LIEBEN ES TROTZDEM!" – in Stereo.' },
    gressi: { icon: '🗺️', name: 'Topografische Karte', price: 6, line: '„Eine 1:25.000 Karte. Das ist... unerwartet präzise von dir. Danke."' },
  };

  function giftOf(id) { return NPC_GIFTS[id]; }
  function ownsGift(id) { return Stats.data.gifts && Stats.data.gifts.includes(id); }

  function rollGiftShop() {
    const ids = Object.keys(NPC_GIFTS);
    const shop = [];
    const pool = ids.slice();
    const count = 3 + rint(3);
    for (let i = 0; i < count && pool.length; i++) shop.push(pool.splice(rint(pool.length), 1)[0]);
    return shop;
  }

  function openGiftShop() {
    const d = Stats.data;
    const avail = (d.giftShop || []).filter(id => !ownsGift(id));
    const choices = avail.map(id => {
      const g = NPC_GIFTS[id], who = byId(id);
      return {
        label: `${g.icon} ${g.name} – ${g.price} 🪙`,
        sub: `Geschenk für ${who ? who.name : id}`,
        disabled: d.coins < g.price,
        keep: true,
        fn: () => {
          if (d.coins < g.price) return;
          Stats.addCoins(-g.price);
          d.gifts.push(id);
          Sfx.coin();
          UI.toast(`🎁 ${g.name} gekauft – jetzt ${who ? who.name : id} überreichen!`);
          openGiftShop();
        }
      };
    });
    choices.push({ label: 'Fertig' });
    const txt = avail.length
      ? `Heute im Angebot (wechselt jeden Abend). Münzen: ${d.coins} 🪙`
      : 'Heute sind keine (weiteren) Geschenke mehr zu haben. Schau nächsten Donnerstag wieder vorbei!';
    UI.dialog({ title: '🎁 Geschenke kaufen', text: txt, choices });
  }

  function deliverGift(n) {
    const d = Stats.data, g = NPC_GIFTS[n.id];
    if (!ownsGift(n.id)) return;
    d.gifts.splice(d.gifts.indexOf(n.id), 1);
    addFriend(n, 5);
    Sfx.fanfare();
    if (window.Game && Game.confetti) Game.confetti(24);
    const hearts = clamp(Math.floor((d.friends[n.id] || 0) / 3), 0, 5);
    UI.dialog({ title: `🎁 für ${n.name}`, text: `Du überreichst ${g.icon} ${g.name}.\n\n${g.line}\n\n💞 ${'♥'.repeat(hearts)}` });
  }

  function maybeStory(n) {
    const d = Stats.data;
    const hearts = clamp(Math.floor((d.friends[n.id] || 0) / 3), 0, 5);
    const seen = d.storiesSeen[n.id] || 0;
    const lore = LORE[n.id]; if (!lore) return false;
    let lvl = 0, txt = null;
    if (hearts >= 5 && seen < 5) { lvl = 5; txt = lore.story5; }
    else if (hearts >= 3 && seen < 3) { lvl = 3; txt = lore.story3; }
    if (!lvl) return false;
    d.storiesSeen[n.id] = lvl;
    const coins = lvl === 5 ? 5 : 3, ren = lvl === 5 ? 4 : 2;
    Stats.addCoins(coins); Stats.addRenown(ren);
    Sfx.fanfare();
    if (window.Game && Game.confetti) Game.confetti(30);
    let extra = `\n\n💞 ${'♥'.repeat(hearts)}  +${coins} 🪙 · +${ren} Renommee`;
    if (lvl === 5) extra += `\n✨ Perk freigeschaltet: ${lore.perk}`;
    UI.dialog({ title: `💞 ${n.name} – ${lvl === 5 ? 'Beste Freunde!' : 'Gute Freunde'}`, text: txt + extra });
    Stats.save();
    return true;
  }

  function chainIdx(n) { return (Stats.data && Stats.data.chain[n.id]) || 0; }
  function activeQuest(n) {
    const i = chainIdx(n);
    if (n.arc) {
      if (i < n.quests.length) return n.quests[i];
      const cd = (Stats.data.arcCooldown && Stats.data.arcCooldown[n.id]) || 0;
      if ((Stats.data.life.quests || 0) >= cd) {
        Stats.data.chain[n.id] = 0;
        if (Stats.data.arcCooldown) delete Stats.data.arcCooldown[n.id];
        return n.quests[0];
      }
      return null;
    }
    return n.quests[i % n.quests.length];
  }

  function qstate(n) {
    const q = Stats.data.quests;
    if (!q[n.id]) q[n.id] = { taken: false, ready: false, talked: false, base: {} };
    return q[n.id];
  }

  function activeQuestCount() {
    const q = Stats.data.quests;
    return ROSTER.reduce((c, n) => c + ((q[n.id] && q[n.id].taken) ? 1 : 0), 0);
  }

  function questReady(n, q) {
    const d = Stats.data, b = qstate(n).base;
    switch (q.type) {
      case 'drinkBeer': return (d.drinks - (b.drinks || 0)) >= q.target;
      case 'drinkWater': return (d.waters - (b.waters || 0)) >= q.target;
      case 'smoke': return (d.smokes - (b.smokes || 0)) >= q.target;
      case 'talkSofa': return (d.talks - (b.talks || 0)) >= q.target;
      case 'win': return ((d.wins[q.cat] || 0) - (b.win || 0)) >= q.target;
      case 'play': return ((d.plays[q.cat] || 0) - (b.play || 0)) >= q.target;
      case 'level': return Stats.levelOf(d.xp[q.cat]).level >= q.target;
      case 'levelup': return Stats.levelOf(d.xp[q.cat]).level >= (b.lvl || 0) + q.target;
      case 'fetch': return qstate(n).got === true;
      case 'secret': return d.secretFound;
      case 'instant': return true;
    }
    return false;
  }

  function progressText(n, q) {
    const d = Stats.data, b = qstate(n).base;
    switch (q.type) {
      case 'drinkBeer': return `${clamp(d.drinks - (b.drinks || 0), 0, q.target)}/${q.target} getrunken`;
      case 'drinkWater': return `${clamp(d.waters - (b.waters || 0), 0, q.target)}/${q.target} Wasser`;
      case 'smoke': return `${clamp(d.smokes - (b.smokes || 0), 0, q.target)}/${q.target} geraucht`;
      case 'talkSofa': return `${clamp(d.talks - (b.talks || 0), 0, q.target)}/${q.target} gequatscht`;
      case 'win': return `${clamp((d.wins[q.cat] || 0) - (b.win || 0), 0, q.target)}/${q.target} Siege`;
      case 'play': return `${clamp((d.plays[q.cat] || 0) - (b.play || 0), 0, q.target)}/${q.target} gespielt`;
      case 'level': return `Level ${Stats.levelOf(d.xp[q.cat]).level}/${q.target}`;
      case 'levelup': return `Stufe ${Stats.levelOf(d.xp[q.cat]).level} (Start: ${b.lvl || 0}, Ziel +${q.target})`;
      case 'fetch': return qstate(n).got ? '✔ geholt – jetzt zurückbringen' :
        (q.from === 'bar' ? '🥤 noch zu kaufen an der Bar' : `noch zu holen bei ${(byId(q.from) || {}).name || '?'}`);
      case 'secret': return 'Hinterzimmer noch nicht gefunden';
    }
    return '';
  }

  function rewardText(q) {
    const parts = [];
    if (q.reward.coins) parts.push(`${q.reward.coins} 🪙`);
    if (q.reward.renown) parts.push(`+${q.reward.renown} Renommee`);
    if (q.reward.xp) {
      const cat = Stats.categories.find(c => c.id === q.reward.xp[0]);
      parts.push(`+${q.reward.xp[1]} XP ${cat ? cat.icon : ''}`);
    }
    if (q.teach && window.Combat && Combat.MOVES[q.teach]) parts.push(`📖 ${Combat.MOVES[q.teach].name}`);
    return parts.join(' & ');
  }

  function applyReward(q) {
    if (q.reward.coins) Stats.addCoins(q.reward.coins);
    if (q.reward.renown) Stats.addRenown(q.reward.renown);
    if (q.reward.xp) Stats.addXP(q.reward.xp[0], q.reward.xp[1]);
  }

  function addFriend(n, pts) {
    const d = Stats.data;
    d.friends[n.id] = (d.friends[n.id] || 0) + pts;
    Stats.save();
  }

  function accept(n) {
    const d = Stats.data, st = qstate(n), q = activeQuest(n);
    st.taken = true; st.ready = false; st.got = false;
    st.base = {
      drinks: d.drinks, waters: d.waters, smokes: d.smokes, talks: d.talks,
      win: (d.wins[q.cat] || 0), play: (d.plays[q.cat] || 0),
      lvl: q.cat ? Stats.levelOf(d.xp[q.cat]).level : 0,
    };
    Stats.save();
    UI.toast(`📜 Quest angenommen: ${q.task}`);
    evaluate();
  }

  function maybeFetchHandover(n) {
    const d = Stats.data;
    for (const giver of ROSTER) {
      const st = d.quests[giver.id];
      if (!st || !st.taken || st.got) continue;
      const q = activeQuest(giver);
      if (q && q.type === 'fetch' && q.from === n.id) {
        st.got = true; Stats.save();
        Sfx.coin();
        UI.dialog({
          title: `🎁 ${n.name}`,
          text: `${q.fetchLine || `${n.name}: „Klar, hier – bring das ${giver.name}."`}\n\n📦 Erhalten: ${q.item || 'das Gesuchte'}.\nBring es jetzt zu ${giver.name} zurück!`,
        });
        evaluate();
        return true;
      }
    }
    return false;
  }

  function evaluate() {
    ROSTER.forEach(n => {
      const st = qstate(n), q = activeQuest(n);
      if (st.taken && !st.ready && q.type !== 'instant' && questReady(n, q)) {
        st.ready = true;
        UI.toast(`✅ Ziel erreicht! Hol dir die Belohnung bei ${n.name}.`);
        Sfx.coin();
        Stats.save();
      }
    });
  }
  function onEvent() { evaluate(); }

  function claimReward(n, q) {
    const d = Stats.data, st = qstate(n);
    d.questsDone++; d.life.quests++;
    addFriend(n, 2);
    applyReward(q);
    if (isBff('erci')) Stats.addCoins(1);
    if (n.id === 'robert' && isBff('robert')) Stats.addCoins(1);
    const adv = Stats.addTime(q.time);
    let keyMsg = '';
    const sr = d.sideRoom;
    if (sr && sr.mode === 'quest' && sr.keyFrom === n.id && !sr.hasKey) {
      sr.hasKey = true;
      keyMsg = '\n\n🔑 ' + n.name + ' drückt dir den Schlüssel zum Nebenraum in die Hand!';
      UI.toast('🔑 Schlüssel zum Nebenraum erhalten!');
    }
    if (n.arc) {
      d.chain[n.id] = chainIdx(n) + 1;
    } else {
      // Zufällige nächste Quest (nicht dieselbe wie gerade)
      const count = n.quests.length;
      const cur = chainIdx(n) % count;
      let next = cur;
      if (count > 1) { while (next === cur) next = rint(count); }
      d.chain[n.id] = next;
    }
    d.quests[n.id] = { taken: false, ready: false, talked: true, base: {} };
    d.lastQuestNpc = n.id;
    // Offer-Slot freigeben und durch neues Random-NPC ersetzen
    const slots = (d.offerSlots || []).filter(id => id !== n.id);
    if (!n.arc && slots.length < maxOffers()) {
      const cands = ROSTER.filter(c =>
        !c.arc && c.id !== n.id && attends(c) && activeQuest(c) &&
        !(d.quests[c.id] && d.quests[c.id].taken) &&
        !slots.includes(c.id) && c.id !== d.lastQuestNpc
      );
      if (cands.length) slots.push(cands[rint(cands.length)].id);
    }
    d.offerSlots = slots;
    if (n.arc && d.chain[n.id] >= n.quests.length) {
      d.arcCooldown = d.arcCooldown || {};
      d.arcCooldown[n.id] = (d.life.quests || 0) + 15;
    }
    Stats.save();
    Sfx.level();
    if (window.Game && Game.confetti) Game.confetti();
    UI.toast(`✅ ${n.name}: Belohnung erhalten! +${rewardText(q)}`);
    const moreLine = q.final
      ? `\n\n${n.name} ist jetzt voll auf deiner Seite gegen Samok. 🍻`
      : '';
    const choices = [{ label: 'Weiter' }];
    if (q.teach && window.Combat && !Combat.knows(q.teach)) {
      choices.unshift({ label: `📖 „${Combat.MOVES[q.teach].name}" lernen`, fn: () => Combat.learnFlow(n, q.teach) });
    }
    UI.dialog({ title: `✅ ${n.name}`, text: `${q.done || 'Stark, danke dir!'}\n\nBelohnung: ${rewardText(q)}${keyMsg}\n🕘 ${adv} Minuten vergehen.${moreLine}`, choices });
    if (window.Achieve) Achieve.check();
  }

  function talk(n) {
    if (n.rival) { if (window.Story) Story.startBoss(); return; }
    // Mango-Belohnung: immer claimbar bei Madita, unabhängig von Offer-Slots
    if (n.id === 'madita' && Stats.data.mangoCaught) {
      Stats.data.mangoCaught = false;
      addFriend(n, 2);
      Stats.addCoins(3);
      Sfx.fanfare();
      if (window.Game && Game.confetti) Game.confetti();
      Stats.save();
      UI.dialog({ title: '🐶 Madita', text: 'Madita strahlt. „Du hast Mango erwischt! Der freut sich so! Hier – als Dankeschön." Mango wedelt aufgeregt mit dem Schwanz.\n\n+3 🪙 · ❤️ +2 Herzen' });
      return;
    }
    if (maybeFetchHandover(n)) return;
    const d = Stats.data, st = qstate(n), q = activeQuest(n);
    // Bar-Fetch-Quest: Spezi aus der Tasche abgeben
    if (st.taken && !st.got && q && q.type === 'fetch' && q.from === 'bar') {
      const bagKey = (q.item || 'Spezi').toLowerCase();
      if (d.bag[bagKey] > 0) {
        d.bag[bagKey]--;
        st.got = true;
        Stats.save();
        evaluate();
      }
    }
    if (!st.talked) {
      st.talked = true;
      addFriend(n, 1);
      const hearts = Math.floor((d.friends[n.id] || 0) / 3);
      if (hearts >= 2 && !d.greeted[n.id]) {
        d.greeted[n.id] = 1;
        Stats.addCoins(1);
        UI.toast(`💝 ${n.name} freut sich, dich zu sehen! +1 🪙`);
      }
    }
    if (maybeStory(n)) return;

    const heartsStr = '♥'.repeat(clamp(Math.floor((d.friends[n.id] || 0) / 3), 0, 5));
    const title = heartsStr ? `${n.name} ${heartsStr}` : n.name;
    const sr = d.sideRoom;
    const keyHint = (sr && sr.mode === 'quest' && sr.keyFrom === n.id && !sr.hasKey)
      ? '\n\n🔑 „Erledige das, dann geb ich dir den Schlüssel zum Nebenraum!"' : '';
    const extras = [];
    if (ownsGift(n.id)) extras.push({ label: `🎁 ${NPC_GIFTS[n.id].name} überreichen`, fn: () => deliverGift(n) });
    if (window.Combat) {
      const teach = Combat.pendingTeach(n);
      if (teach) extras.push({ label: `📖 „${Combat.MOVES[teach].name}" lernen`, sub: `${n.name} bringt dir diese Attacke bei`, fn: () => Combat.learnFlow(n, teach) });
      const dueled = (Stats.data.duelsToday || []).includes(n.id);
      const str = Combat.strengthOf ? Combat.strengthOf(n) : 3;
      extras.push({
        label: `⚔️ ${n.name} herausfordern`,
        sub: dueled ? 'Heute schon gefordert – morgen wieder' : `Stärke ${'⭐'.repeat(str)} (${str}/5) · Stimmungs-Duell`,
        disabled: dueled,
        fn: () => Combat.startDuel(n),
      });
    }
    if (n.id === 'erci') extras.push({ label: '👀 Wer kommt heute?', fn: () => erciInfo() });
    const withExtras = arr => [arr[0], ...extras, ...arr.slice(1)];

    if (n.arc && !q) {
      UI.dialog({ title, text: `„${pick(n.arcDoneLines || n.lines)}"`, choices: withExtras([{ label: 'Auf uns! 🍻' }]) });
      return;
    }

    if (st.taken && st.ready) {
      UI.dialog({
        title, text: `${n.name}: „${q.done ? 'Na, geschafft?' : 'Stark, das hast du super gemacht!'}"\n\n📜 ${q.task} ✔\n🎁 Belohnung: ${rewardText(q)}`,
        choices: withExtras([{ label: `🎁 Belohnung abholen (+${rewardText(q)})`, fn: () => claimReward(n, q) }, { label: 'Gleich' }]),
      });
      return;
    }
    if (st.taken) {
      UI.dialog({ title, text: `📜 ${q.task}\n   (${progressText(n, q)})\n\n„${pick(n.lines)}"`, choices: withExtras([{ label: 'Mach ich!' }]) });
      return;
    }
    if (d.lastQuestNpc === n.id) {
      UI.dialog({ title, text: `${n.name}: „Immer mit der Ruhe! Hilf erst wem anders, dann hab ich wieder was für dich."`, choices: withExtras([{ label: 'Verstanden!' }]) });
      return;
    }
    const questCap = 4 + (hasBlockedFetchQuest() ? 1 : 0);
    if (q.type !== 'instant' && activeQuestCount() >= questCap) {
      UI.dialog({ title, text: `${n.name}: „Du hast schon alle Hände voll zu tun – schließ erst eine Aufgabe ab!"`, choices: withExtras([{ label: 'Stimmt.' }]) });
      return;
    }
    // Kein "!" über dem Kopf (nicht im heutigen Angebots-Slot) → keine Quest anbieten, nur Smalltalk
    if (!n.arc && !(d.offerSlots || []).includes(n.id)) {
      UI.dialog({ title, text: `„${pick(n.lines)}"`, choices: withExtras([{ label: 'Bis später!' }]) });
      return;
    }

    if (q.type === 'instant') {
      UI.dialog({
        title, text: q.offer + keyHint,
        choices: withExtras([
          { label: `👍 Klar! (${rewardText(q)})`, fn: () => { st.taken = true; claimReward(n, q); } },
          { label: 'Vielleicht später' },
        ]),
      });
    } else {
      UI.dialog({
        title,
        text: `${q.offer}\n\n📜 Aufgabe: ${q.task}\n🎁 Belohnung: ${rewardText(q)}${keyHint}`,
        choices: withExtras([
          { label: '✋ Quest annehmen', fn: () => accept(n) },
          { label: 'Nein, danke' },
        ]),
      });
    }
  }

  function erciInfo() {
    const clk = a => { const t = (21 * 60 + a) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
    const here = attendeesToday().filter(n => n.id !== 'erci');
    const away = absentToday();
    let html = '<div class="dlg-text">Erci überlegt kurz: „Lass mich kurz nachdenken... heute kommen:"</div>';
    html += '<div class="q-head">Heute da</div>';
    here.forEach(n => {
      const status = Stats.data.minutes >= n.arrive ? 'schon da' : `ab ${clk(n.arrive)}`;
      html += `<div class="q-row">🟢 <b>${n.name}</b> – ${status}</div>`;
    });
    html += `<div class="q-row">🟢 <b>Erci</b> – schon da (ist ja klar 😎)</div>`;
    if (away.length) {
      html += '<div class="q-head">Heute nicht</div>';
      html += `<div class="dlg-text">${away.map(n => n.name).join(', ')}</div>`;
    }
    UI.dialog({ title: 'Erci 😎', html, choices: [{ label: 'Danke, Erci!' }] });
  }

  function syncSeen() {
    if (!Stats.data) return;
    ROSTER.forEach(n => {
      if (present(n) && !Stats.data.npcSeen.includes(n.id)) Stats.data.npcSeen.push(n.id);
    });
    Stats.save();
  }

  function tickPresence() {
    if (!Stats.data) return;
    for (const n of ROSTER) {
      if (present(n) && !Stats.data.npcSeen.includes(n.id)) {
        Stats.data.npcSeen.push(n.id);
        UI.toast(`👋 ${n.name} ist eingetroffen.`);
        Sfx.plop();
        Stats.save();
        // NPC betritt durch die Eingangstür und läuft zu seinem Platz
        if (n.map === 'inside') {
          n.px = 20 * TILE + 8;   // Eingang (World.spawn)
          n.py = 26 * TILE + 8;
          n.moveT = [n.homeT[0] * TILE + 8, n.homeT[1] * TILE + 8];
        }
      }
    }
    refreshOfferSlots();   // hält die "!"-Slots passend zur Uhrzeit (1 → ab 02:00 dann 2)
  }

  // ---------- Lebendigkeit: Herumlaufen & Emotes ----------
  const EMOTES = ['♪', '!', '?', '♥', '…', 'haha'];

  function tick(dt, mapId, player) {
    for (const n of actorsOn(mapId)) {
      n.emoteWait -= dt;
      if (n.emoteWait <= 0) {
        n.emoteWait = 6 + Math.random() * 10;
        if (Math.random() < 0.6) { n.emote = pick(EMOTES); n.emoteT = 2.5; }
      }
      if (n.emote) { n.emoteT -= dt; if (n.emoteT <= 0) n.emote = null; }

      const nearPlayer = Math.hypot(player.x - n.px, player.y - n.py) < 26;

      if (n.moveT) {
        const dx = n.moveT[0] - n.px, dy = n.moveT[1] - n.py;
        const dist = Math.hypot(dx, dy);
        if (dist < 1.5) {
          n.px = n.moveT[0]; n.py = n.moveT[1];
          n.spot = [Math.floor(n.px / TILE), Math.floor(n.py / TILE)];
          n.moveT = null; n.frame = 0;
        } else {
          const sp = 26;
          n.px += dx / dist * sp * dt;
          n.py += dy / dist * sp * dt;
          n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3);
          n.animT += dt * 6;
          n.frame = [0, 1, 0, 2][Math.floor(n.animT) % 4];
        }
      } else if (!nearPlayer) {
        n.wanderT -= dt;
        if (n.wanderT <= 0) {
          n.wanderT = 4 + Math.random() * 8;
          const map = MAPS[n.map];
          const opts = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
            .map(([ox, oy]) => [n.homeT[0] + ox, n.homeT[1] + oy])
            .filter(([tx, ty]) => !map.isSolid(tx, ty) && !(tx === n.spot[0] && ty === n.spot[1]));
          if (opts.length) {
            const [tx, ty] = pick(opts);
            n.moveT = [tx * TILE + 8, ty * TILE + 8];
          }
        }
      }
    }
  }

  function nearest(mapId, px, py) {
    let best = null, bestD = 22;
    for (const n of actorsOn(mapId)) {
      const d = Math.hypot(px - n.px, py - n.py);
      if (d < bestD) { bestD = d; best = n; }
    }
    if (best) {
      const dx = px - best.px, dy = py - best.py;
      best.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3);
      best.moveT = null; best.frame = 0;
    }
    return best;
  }

  function npcAtPixel(mapId, wx, wy) {
    for (const n of actorsOn(mapId)) {
      if (Math.abs(wx - n.px) < 10 && wy > n.py - 26 && wy < n.py + 4) return n;
    }
    return null;
  }

  // Wie viele REGULÄRE NPCs gleichzeitig ein "!" zeigen dürfen (Story-Arc kommt separat dazu):
  // 1 bis 00:00 Uhr (Mitternacht, 21:00 + 180 Min), danach 2.
  function maxOffers() { return (Stats.data && Stats.data.minutes >= 180) ? 2 : 1; }

  function rollOfferSlots() {
    const d = Stats.data;
    const pool = ROSTER.filter(n => !n.arc && attends(n) && activeQuest(n));
    const slots = [];
    while (slots.length < maxOffers() && pool.length) {
      slots.push(pool.splice(rint(pool.length), 1)[0].id);
    }
    d.offerSlots = slots;
    Stats.save();
  }

  // Füllt die regulären Angebots-Slots im Lauf des Abends auf (ab 00:00 ist ein 2. erlaubt).
  // Der Story-Arc (Jonny) zeigt sein "!" separat über canOfferNew und zählt NICHT mit.
  function refreshOfferSlots() {
    const d = Stats.data; if (!d) return;
    const cap = maxOffers();
    // verwaiste Slots (NPC weg / Arc / Quest schon angenommen) entfernen
    let slots = (d.offerSlots || []).filter(id => {
      const n = byId(id);
      return n && !n.arc && attends(n) && activeQuest(n) && !(d.quests[id] && d.quests[id].taken);
    });
    while (slots.length < cap) {
      const cands = ROSTER.filter(n => !n.arc && attends(n) && activeQuest(n) && !slots.includes(n.id) &&
        !(d.quests[n.id] && d.quests[n.id].taken) && n.id !== d.lastQuestNpc);
      if (!cands.length) break;
      slots.push(cands[rint(cands.length)].id);
    }
    // Garantie: Es muss immer mind. 1 Quest verfügbar sein. Wenn die normale Befüllung
    // 0 Slots ergab (z.B. nur der zuletzt bediente NPC käme in Frage), den Cooldown ignorieren.
    if (!slots.length) {
      const fallback = ROSTER.filter(n => !n.arc && attends(n) && activeQuest(n) &&
        !(d.quests[n.id] && d.quests[n.id].taken));
      if (fallback.length) slots.push(fallback[rint(fallback.length)].id);
    }
    if (slots.length > cap) slots = slots.slice(0, cap);
    if (slots.length !== (d.offerSlots || []).length || slots.some((id, i) => id !== d.offerSlots[i])) {
      d.offerSlots = slots; Stats.save();
    }
  }

  // Gibt true zurück, wenn mind. eine angenommene Fetch-Quest blockiert ist
  // (Ziel-NPC heute nicht anwesend) → ein Extra-Slot wird erlaubt.
  function hasBlockedFetchQuest() {
    const d = Stats.data;
    for (const n of ROSTER) {
      const st = d.quests[n.id];
      if (!st || !st.taken || st.ready || st.got) continue;
      const q = activeQuest(n);
      if (!q || q.type !== 'fetch' || q.from === 'bar') continue;
      const src = byId(q.from);
      if (src && !present(src)) return true;
    }
    return false;
  }

  function canOfferNew(n) {
    if (n.rival) return false;
    const q = activeQuest(n);
    if (!q) return false;
    // Zuletzt bedienten NPC normalerweise sperren – außer er steht (als Garantie-Fallback)
    // bewusst im Angebots-Slot, damit immer mind. 1 Quest verfügbar bleibt.
    if (Stats.data.lastQuestNpc === n.id && !(Stats.data.offerSlots || []).includes(n.id)) return false;
    // Madita-Bypass: Mango eingefangen → immer "!" zeigen, kein Slot nötig
    if (n.id === 'madita' && Stats.data.mangoCaught) return true;
    // Blockierte Fetch-Quest erlaubt +1 extra Slot
    const cap = 4 + (hasBlockedFetchQuest() ? 1 : 0);
    if (q.type !== 'instant' && activeQuestCount() >= cap) return false;
    // Reguläre NPCs nur im heutigen Angebots-Slot; der Story-Arc (Jonny) zeigt sein "!" immer (separat, +1)
    if (!n.arc && !(Stats.data.offerSlots || []).includes(n.id)) return false;
    return true;
  }

  function drawMarker(g, n) {
    let sym, bg;
    if (n.rival) { sym = '⚔'; bg = '#c0392b'; }
    else {
      const st = Stats.data.quests[n.id];
      if (st && st.ready) { sym = '✓'; bg = '#4caf50'; }
      else if (st && st.taken) { sym = '…'; bg = '#7a7a86'; }
      else if (canOfferNew(n)) { sym = '!'; bg = '#e8b53a'; }
      else return;
    }
    const yo = Math.sin(performance.now() / 300 + n.px) * 1.5;
    const bx = n.px, by = n.py - 31 + yo;
    g.fillStyle = bg;
    g.beginPath(); g.arc(bx, by, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(sym, bx, by + 0.5);
    if (n.emote) {
      const ex = bx + 12, ey = by - 2;
      g.fillStyle = '#fffbe8';
      g.beginPath(); g.arc(ex, ey, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#4a2812';
      g.font = 'bold 7px monospace';
      g.fillText(n.emote, ex, ey + 0.5);
    }
    g.textBaseline = 'alphabetic';
  }

  function spritesFor(mapId) {
    const out = [];
    for (const n of actorsOn(mapId)) {
      const npc = n;
      out.push({
        base: npc.py, draw: g => {
          if (npc.dog && !Stats.data.dogActive) drawDog(g, npc.px + 7, npc.py - 3, performance.now() / 1000);
          drawCharacter(g, Math.round(npc.px) - 8, Math.round(npc.py) - 22, npc.dir, npc.frame, npc.look);
          if (npc.pair) {
            // Steffi: neben Steff, 6px tiefer → wirkt einen Kopf kleiner
            drawCharacter(g, Math.round(npc.px) + 8, Math.round(npc.py) - 16, npc.dir, npc.frame, npc.pair);
          }
          drawMarker(g, npc);
        }
      });
    }
    return out;
  }

  return {
    ROSTER, LORE, NPC_GIFTS, present, attends, attendeesToday, absentToday, rollAttendance,
    onMap, byId, gossip, twoNames, activeQuest, talk, onEvent, evaluate, tickPresence, tick, syncSeen,
    nearest, npcAtPixel, spritesFor, isBff, bffXpMult, canOfferNew, rollOfferSlots, refreshOfferSlots, maxOffers, lookOf,
    giftOf, ownsGift, rollGiftShop, openGiftShop, deliverGift,
  };
})();
window.NPCs = NPCs;
