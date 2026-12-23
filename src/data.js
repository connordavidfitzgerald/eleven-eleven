// The eleven cards, in English and French.
//   title  the main text: the card face, and the entry title in the oracle guide
//   quote  the secondary text, shown on the card after the reveal (no quotation marks: they are added per language)
//   text   the reading, in the oracle guide ("Read more")

const photo = (name) => `/assets/photos/${name}.jpg`;

export const wishes = [
  {
    photo: photo('snake-chain'),
    en: {
      title: 'Coincidence is a suspicious character',
      quote: 'Nothing happens by accident. Especially the things that make no sense at all.',
      text: 'Something might be trying to reach you. Or perhaps you just took the wrong turn. Either way, stay curious. The universe has questionable humour, but impeccable timing.',
    },
    fr: {
      title: 'Les coïncidences insistent. Ta conscience résiste.',
      quote: 'Rien n’arrive par hasard. Surtout ce qui ne fait aucun sens.',
      text: 'Quelque chose essaie de communiquer avec toi. Ou alors tu as simplement pris la mauvaise sortie. Dans les deux cas, reste attentif. L’univers a un humour discutable, mais toujours un excellent sens du timing.',
    },
  },
  {
    photo: photo('crochet-usb-c'),
    en: {
      title: 'You are the glitch and the glitch is you',
      quote: 'Congratulations. You are both the problem and the solution.',
      text: 'Stop trying to fit into the program. You might be the very anomaly the program was designed for. Embrace your malfunction. It probably has something to teach you.',
    },
    fr: {
      title: 'Tu es le glitch et le glitch est en toi',
      quote: 'Félicitations. Tu es à la fois le problème et son architecte.',
      text: 'Arrête de chercher à rentrer dans le programme. Tu es peut-être précisément l’anomalie pour laquelle il a été créé. Embrasse ton dysfonctionnement. Il a probablement quelque chose à t’apprendre.',
    },
  },
  {
    photo: photo('matchstick-swab'),
    en: {
      title: 'The universe is on do not disturb',
      quote: 'If you hear nothing, perhaps silence is answering.',
      text: 'Not everything requires immediate interpretation. Some answers arrive disguised as no answer at all. Let the cosmic voicemail sit and move on to the next episode.',
    },
    fr: {
      title: 'L’univers est en mode silencieux',
      quote: 'Si tu n’entends rien, c’est peut-être que le silence te répond.',
      text: 'Tout ne nécessite pas une interprétation immédiate. Certaines réponses arrivent déguisées en absence de réponse. Efface tes messages, tourne la page.',
    },
  },
  {
    photo: photo('twisted-spoon'),
    en: {
      title: 'Your chaos will get you further',
      quote: 'It’s not a mess. It’s choreography without rehearsal.',
      text: 'You don’t need to understand everything to be exactly where you need to be. Even galaxies look chaotic up close. Trust the flow.',
    },
    fr: {
      title: 'Ton chaos te mènera loin',
      quote: 'Ce n’est pas un désordre. C’est une chorégraphie sans répétition.',
      text: 'Tu n’as pas besoin de tout comprendre pour être exactement là où tu dois être. Même les galaxies ont l’air désorganisées vues de trop près. Laisse le flow t’emporter.',
    },
  },
  {
    photo: photo('nail-zipper'),
    en: {
      title: 'Your mirror has seen things',
      quote: 'The person you’re looking for is probably staring right back at you.',
      text: 'Before asking the world who you should become, look at who’s already here. There’s a peculiar freedom in finally dropping the act.',
    },
    fr: {
      title: 'Ton miroir voit l’envers de toi',
      quote: 'La personne que tu cherches est probablement en train de te regarder.',
      text: 'Avant de demander au monde qui tu devrais devenir, regarde qui est déjà là. Il y a une étrange liberté à cesser de jouer un personnage devant soi-même.',
    },
  },
  {
    photo: photo('lockpick-key'),
    en: {
      title: 'Time has misplaced its keys',
      quote: 'It might be too early. It might be too late. It’s definitely now.',
      text: 'Waiting for the perfect moment? Bad news: time never got the memo. The only door that opens is the one you decide to push. Need a hammer?',
    },
    fr: {
      title: 'Le temps a perdu ses clés',
      quote: 'Il est peut-être trop tôt. Il est peut-être trop tard. Il est surtout maintenant.',
      text: 'Tu attends le moment parfait? Mauvaise nouvelle: le temps n’a pas reçu le mémo. La seule porte qui s’ouvre est celle que tu décides de pousser. Besoin d’un marteau?',
    },
  },
  {
    photo: photo('candles-2'),
    en: {
      title: 'Your bright soul has a dark sense of humour',
      quote: 'Even your existential crises have a purpose. Probably.',
      text: 'What if you could laugh a little at the things you take so seriously? Enlightenment doesn’t have to be solemn. Sometimes it shows up with an inappropriate joke or a slightly unsettling laugh.',
    },
    fr: {
      title: 'Ton âme brille d’un humour noir',
      quote: 'Même tes crises existentielles ont une raison d’être. Probablement.',
      text: 'Et si tu pouvais rire un peu de ce que tu prends si sérieusement? L’illumination n’est pas solennelle. Parfois, elle arrive avec une blague déplacée ou un petit rire inquiétant.',
    },
  },
  {
    photo: photo('olives-knit'),
    en: {
      title: 'We are all the same kind of strange',
      quote: 'You’re not weird. You’re weirder together.',
      text: 'Beneath the daily costumes, habits and tiny neuroses, we’re all made of the same slightly confused stardust. Connection begins when we stop pretending to be normal.',
    },
    fr: {
      title: 'Nous venons tous du même étrange',
      quote: 'Tu n’es pas bizarre. Tu es aussi bizarre que les autres.',
      text: 'Derrière les costumes du quotidien, les habitudes et les petites névroses, nous sommes tous faits de la même poussière d’étoiles confuse. La connexion commence quand on arrête de prétendre à la normalité.',
    },
  },
  {
    photo: photo('knives'),
    en: {
      title: 'The signal is hiding in the noise',
      quote: 'Your intuition just sent you a text. It’s time to check.',
      text: 'A feeling, an idea, an unlikely encounter. Not everything is a sign, but anything can invite you to see things differently. Learn to tell the difference between intuition and your brain running on twelve coffees.',
    },
    fr: {
      title: 'Le signal est dans le bruit',
      quote: 'Ton intuition vient de t’envoyer un texto. Comprend le message.',
      text: 'Une sensation, une idée, une rencontre improbable. Tout n’est pas un signe, mais tout peut devenir une invitation à regarder autrement. Fais le tri entre l’intuition et ton cerveau qui est trop buzzé de tes 12 cafés.',
    },
  },
  {
    photo: photo('straw-flute'),
    en: {
      title: 'The portal is slightly crooked',
      quote: 'You asked for a revelation. Here’s a detour.',
      text: 'The path that looks nothing like your plan might be the one that brings you closer to yourself. Not every doorway is majestic. Some look suspiciously like a basement entrance.',
    },
    fr: {
      title: 'Le portail s’invite de travers',
      quote: 'Tu voulais une révélation. Voici un détour.',
      text: 'Le chemin qui ne ressemble à rien de prévu peut être celui qui te rapproche de toi-même. Toutes les portes ne sont pas magistrales. Certaines ont l’air d’une entrée de sous-sol.',
    },
  },
  {
    photo: photo('pocket-watch-lure'),
    en: {
      title: 'Synchronicity made a typo',
      quote: 'The message might be misspelled. The timing is perfect.',
      text: 'Not everything arrives in the expected form. Make room for mistakes, contradictions and improbable coincidences. Meaning isn’t always where you ordered it.',
    },
    fr: {
      title: 'La synchronicité a fait une faute',
      quote: 'Le message est peut-être mal écrit. Le timing est parfait.',
      text: 'Tout ne se présente pas sous la forme attendue. Laisse une place aux erreurs, aux contradictions et aux coïncidences improbables. Le sens n’est pas toujours là où tu l’avais commandé.',
    },
  },
];

// Interface copy. The French strings outside the cards are drafts: have them checked.
export const ui = {
  en: {
    lede: 'After 11 years of imagining the future, Baillat Studio invites you to predict yours. Let’s play the Oracle of Eleven Wishes.',
    motto: ['Cosmic Nonsense.', 'Sporadic Truths.'],
    play: 'Play',
    press: 'Press anywhere to begin.',
    question: 'Ask the Universe something',
    playLabel: 'Play the Oracle of Eleven Wishes',
    readMore: 'Read more',
    quote: (q) => `“${q}”`,
    cardDown: (n) => `Card ${n}, face down`,
    card: (n) => `Card ${n}`,
    openGuide: 'Open the oracle guide',
    guidePages: 'Oracle guide pages',
    prev: 'Previous pages',
    next: 'Next pages',
    close: 'Close',
    entry: (n, total) => `${n} / ${total}`,
    showEntry: (n) => `Show entry ${n}`,
    language: 'Language',
  },
  fr: {
    lede: 'Après 11 ans à imaginer le futur, Baillat Studio t’invite à prédire le tien. Viens consulter l’Oracle des Eleven Wishes.',
    motto: ['Absurdités cosmiques.', 'Vérités sporadiques.'],
    play: 'Jouer',
    press: 'Touche n’importe où pour commencer.',
    question: 'Une question pour l’Univers\u00A0?',
    playLabel: 'Consulter l’Oracle des Eleven Wishes',
    readMore: 'Lire la suite',
    // Non-breaking spaces inside the guillemets, so « and » never sit alone on a line.
    quote: (q) => `«\u00A0${q}\u00A0»`,
    cardDown: (n) => `Carte ${n}, face cachée`,
    card: (n) => `Carte ${n}`,
    openGuide: 'Ouvrir le guide de l’oracle',
    guidePages: 'Pages du guide de l’oracle',
    prev: 'Pages précédentes',
    next: 'Pages suivantes',
    close: 'Fermer',
    entry: (n, total) => `${n} / ${total}`,
    showEntry: (n) => `Afficher l’entrée ${n}`,
    language: 'Langue',
  },
};

export const LANGS = ['en', 'fr'];
