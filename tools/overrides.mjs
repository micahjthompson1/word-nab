// Hand-written meanings for the words where the automatic Wiktionary pick is
// wrong or unhelpful. These are mostly the small grammar words that turn up in
// every song, so they are worth getting right. Everything else in the word
// list is generated — see build-dictionary.mjs.

// Keyed by the exact word form. Replaces every reading of that word.
export const WORD_OVERRIDES = {
  // articles and contractions
  le: 'the; him, it', la: 'the; her, it', les: 'the; them',
  un: 'a, an, one', une: 'a, an, one',
  des: 'some, of the', du: 'of the, some', au: 'to the, at the', aux: 'to the, at the',
  // pronouns
  je: 'I', tu: 'you (informal)', il: 'he, it', elle: 'she, her, it', on: 'we, one, people',
  nous: 'we, us', vous: 'you (formal or plural)', ils: 'they', elles: 'they, them (feminine)',
  me: 'me, myself', te: 'you, yourself', se: 'oneself, himself, herself',
  moi: 'me', toi: 'you', lui: 'him, to him, to her', eux: 'them', leur: 'their, to them',
  ce: 'this, that, it', ça: 'that, it', cela: 'that', y: 'there', en: 'in; of it, some',
  qui: 'who, which, that', que: 'that, which, what; than', quoi: 'what', dont: 'whose, of which',
  où: 'where', rien: 'nothing, anything', personne: 'nobody, no one; person',
  celui: 'the one, that one', celle: 'the one, that one (feminine)',
  ceux: 'those, the ones', celles: 'those, the ones (feminine)',
  'celle-là': 'that one (feminine)', 'ceux-là': 'those ones',
  laquelle: 'which, which one (feminine)', lesquels: 'which, which ones',
  lesquelles: 'which, which ones (feminine)',
  chacune: 'each one (feminine)', uns: 'ones, some',
  "l'un": 'one (of them)', "l'une": 'one (of them, feminine)', "d'autres": 'others, other',
  mienne: 'mine (feminine)', sien: 'his, hers, its own', sienne: 'his, hers (feminine)',
  nôtre: 'ours', nôtres: 'ours (plural)',
  // possessives and demonstratives
  mon: 'my', ton: 'your', son: 'his, her, its',
  ma: 'my (feminine)', ta: 'your (feminine)', sa: 'his, her, its (feminine)',
  mes: 'my (plural)', tes: 'your (plural)', ses: 'his, her, its (plural)',
  notre: 'our', votre: 'your (formal or plural)', nos: 'our (plural)',
  vos: 'your (plural, formal)', leurs: 'their (plural)',
  cette: 'this, that (feminine)', cet: 'this, that (before a vowel)', ces: 'these, those',
  quel: 'what, which', quelle: 'what, which (feminine)',
  quels: 'what, which (plural)', quelles: 'what, which (feminine plural)',
  quelque: 'some, a few', quelques: 'a few, some',
  aucun: 'no, none, not any', aucune: 'no, none (feminine)', nulle: 'no, none (feminine)',
  certains: 'some, certain', certaines: 'some, certain (feminine)',
  telle: 'such (feminine)', tels: 'such (plural)', telles: 'such (feminine plural)',
  // prepositions and conjunctions
  de: 'of, from', à: 'to, at, in', dans: 'in, into, inside', sur: 'on, upon, about',
  par: 'by, through, per', pour: 'for, in order to', avec: 'with', sans: 'without',
  chez: 'at the home of, at, among', contre: 'against', pendant: 'during, for, while',
  devant: 'in front of, before', derrière: 'behind', après: 'after, afterwards',
  mais: 'but', ou: 'or', ni: 'neither, nor', car: 'because, for', si: 'if; so',
  comme: 'like, as; how', lorsque: 'when', donc: 'so, therefore',
  // adverbs and little words
  pas: 'not', ne: 'not', plus: 'more; no longer (with ne)', non: 'no, not', oui: 'yes',
  très: 'very', trop: 'too, too much', tant: 'so much, so many', tellement: 'so, so much',
  beaucoup: 'a lot, much, many', assez: 'enough, quite', moins: 'less, fewer', mieux: 'better',
  toujours: 'always, still', maintenant: 'now', pourquoi: 'why', puis: 'then, next',
  alors: 'then, so', ainsi: 'thus, so, like this', enfin: 'finally, at last; well',
  sinon: 'otherwise, or else', seulement: 'only, just', partout: 'everywhere',
  loin: 'far, far away', vite: 'quickly, fast', tard: 'late', tôt: 'early',
  'là-dessus': 'on that, thereupon', voilà: 'there is, there you go',
  // interjections
  ouais: 'yeah', oh: 'oh', ô: 'oh', eh: 'hey, eh', hein: 'huh, eh', heu: 'um, er',
  merci: 'thank you, thanks', pardon: 'sorry, pardon; forgiveness',
  salut: 'hi, bye; salvation',
  // numbers and irregular forms
  deux: 'two', mille: 'thousand', cents: 'hundred (plural)',
  yeux: 'eyes', vieil: 'old (before a vowel)', nouvel: 'new (before a vowel)',
  nouvelle: 'new (feminine); piece of news', bijoux: 'jewels, jewellery',
  clef: 'key', prof: 'teacher', événements: 'events', revolver: 'revolver',

  // commonly said words whose first dictionary meaning misleads
  voila: 'here is, there you go (= voilà)', tien: 'yours', portable: 'mobile phone; laptop', chou: 'cabbage; sweetie, cute', bosse: 'to work (informal); bump', fac: 'uni, college',
  préviens: 'to warn, to let know', conduis: 'to drive', conduit: 'to drive, to lead', apprécie: 'to like, to appreciate', apprécier: 'to like, to appreciate', plaisante: 'to joke', dégagez: 'to clear off, to get out of the way',
  pub: 'advert; pub', puce: 'flea; chip; sweetie (ma puce)', panne: 'breakdown (en panne = broken down)', mandat: 'warrant, mandate', arrange: 'to arrange, to fix; to suit', énerve: 'to annoy, to get on someone’s nerves', énerver: 'to annoy, to get on someone’s nerves',
  piscine: 'swimming pool', partenaire: 'partner', tape: 'to hit, to type', lave: 'to wash; lava', technique: 'technique; technical', coupez: 'to cut', cap: 'cape; course (t’es pas cap = you wouldn’t dare)', sauce: 'sauce', crève: 'to die (informal); bad cold', bouffer: 'to eat (informal)', bouffe: 'food (informal)',
  saloperie: 'filth, nasty thing (vulgar)', habits: 'clothes', navré: 'sorry', pigé: 'understood, got it (informal)', piges: 'to get it (informal)', congé: 'leave, day off', bourse: 'grant; stock exchange; purse', tuyau: 'pipe; tip (informal)', balance: 'scales; to throw, to snitch (informal)', balancé: 'to throw; to snitch (informal)',
  came: 'dope, drugs (informal)', fonce: 'to go for it, to rush', légende: 'legend', piqué: 'to sting; to steal (informal)', piquer: 'to sting; to steal (informal)', pique: 'to sting; to steal (informal); spade', casier: 'locker; criminal record', loge: 'dressing room; to live (somewhere)', avocats: 'lawyer; avocado', grouille: 'to hurry up (se grouiller, informal)',
  bourré: 'drunk (informal); packed', échec: 'failure', montez: 'to go up, to get in', monte: 'to go up, to get in', issue: 'way out', issus: 'coming from', volée: 'to steal; to fly', aile: 'wing', ailles: 'to go', détends: 'to relax', opérer: 'to operate', discute: 'to talk, to discuss', centrale: 'central; power station', commissariat: 'police station',
  sou: 'penny, money', vaudrait: 'to be worth (il vaudrait mieux = it would be better)', urgences: 'emergency room; emergencies', pognon: 'cash, dough (informal)', adjoint: 'deputy, assistant', rigole: 'to laugh, to joke', rigoles: 'to laugh, to joke', rigoler: 'to laugh, to have a laugh', zut: 'damn, darn', galerie: 'gallery', ticket: 'ticket', tickets: 'tickets',
  cran: 'guts, nerve; notch', dalle: 'slab (avoir la dalle = to be starving)', sagesse: 'wisdom', milliards: 'billions', foire: 'fair; to mess up', déconne: 'to mess around (informal, vulgar)', taré: 'crazy, nuts (informal)', sorcières: 'witches', trafic: 'traffic; trafficking', jalousie: 'jealousy', chienne: 'female dog; bitch', débrouille: 'to manage, to get by (se débrouiller)', débrouiller: 'to manage, to get by (se débrouiller)',
  paris: 'Paris; bets', parait: 'it seems (= paraît)', sympathique: 'nice, friendly', fichez: 'not to care; to clear off (se ficher)', coucou: 'hey there, hi; cuckoo', nègre: 'offensive slur for a Black person', pédé: 'offensive slur for a gay man', crevé: 'exhausted (informal); burst', casque: 'helmet; headphones', machin: 'thingy, thing', sure: 'sure (= sûre)', chaussure: 'shoe', frites: 'chips, French fries', vaisselle: 'dishes', magicien: 'magician',
  boite: 'box; nightclub (= boîte)', marks: 'marks', fuis: 'to run away', fui: 'to run away', chiottes: 'toilet (vulgar)', fillette: 'little girl', juges: 'judges; to judge', pull: 'jumper, sweater', étude: 'study', collège: 'secondary school, middle school', demoiselle: 'young lady, Miss', vedette: 'star, celebrity', baraque: 'house, shack (informal)', pétrin: 'mess, trouble (informal)', gai: 'cheerful, merry', effrayant: 'frightening', batterie: 'drums; battery', guéri: 'to heal, to cure',
  comble: 'height, peak (the last straw)', nage: 'to swim', activités: 'activities', ciné: 'cinema (informal)', brise: 'to break; breeze', médicaments: 'medicine', bêtises: 'silly things, nonsense', cinglé: 'crazy, nuts', coincé: 'stuck; uptight', ravie: 'delighted', manques: 'to be missed (tu me manques = I miss you)', emporte: 'to take away', serrer: 'to hold tight, to squeeze', entraîner: 'to train; to drag along', entraîne: 'to train; to drag along', mêle: 'to mix (mêle-toi de tes affaires = mind your own business)', sensass: 'great', putes: 'whore (vulgar)', bol: 'bowl; luck (informal)', vire: 'to fire, to kick out', virer: 'to fire, to kick out', viré: 'to be fired, to be kicked out',
  fumier: 'bastard (insult); manure', salopard: 'bastard (vulgar)', ordure: 'bastard (insult); rubbish', ordures: 'rubbish; bastards (insult)', homicide: 'homicide, murder', héroïne: 'heroine; heroin', refait: 'to do again', caches: 'to hide', remise: 'to put back; discount', attraper: 'to catch', amener: 'to bring', amenez: 'to bring', retire: 'to take off, to withdraw', tremble: 'to tremble, to shake', reverra: 'to see again', revois: 'to see again', revu: 'to see again',
};

// Keyed by "lemma/class". Applies to every form of that lemma, so one line
// here fixes suis, es, est, sommes, étais, sera…
export const LEMMA_OVERRIDES = {
  'être/verb': 'to be', 'avoir/verb': 'to have', 'faire/verb': 'to do, to make',
  'savoir/verb': 'to know (how to)', 'pouvoir/verb': 'can, to be able to',
  'falloir/verb': 'to be necessary (il faut = one must)',
  'devoir/verb': 'must, to have to; to owe', 'vouloir/verb': 'to want',
  'venir/verb': 'to come', 'prendre/verb': 'to take', 'entendre/verb': 'to hear',
  'mourir/verb': 'to die', 'tuer/verb': 'to kill', 'finir/verb': 'to finish, end',
  'connaître/verb': 'to know, be familiar with',
  'importer/verb': 'to matter; to import', 'désoler/verb': 'to upset, sadden',
  'marcher/verb': 'to walk; to work (function)',
  'rentrer/verb': 'to go home, come back in',
  'passer/verb': 'to pass, spend (time), drop by',
  'souvenir/verb': 'to remember (se souvenir)',
  'plaire/verb': "to please (s'il te plaît = please)",
  'foutre/verb': 'to do, to give a damn (vulgar)',
  'oeil/noun': 'eye', 'temps/noun': 'time; weather', 'homme/noun': 'man',
  'femme/noun': 'woman, wife', 'mort/noun': 'death', 'nuit/noun': 'night',
  'argent/noun': 'money; silver', 'place/noun': 'place, room; square',
  'vieux/noun': 'old man', 'accord/noun': "agreement (d'accord = OK)",
  'fin/noun': 'end', 'peine/noun': 'sorrow, trouble; penalty',
  'tour/noun': 'turn, tour; tower', 'type/noun': 'guy; type', 'cas/noun': 'case',
  'fou/noun': 'madman, fool', 'noir/noun': 'black, darkness',
  'face/noun': 'face, side', 'regard/noun': 'look, gaze',
  'genre/noun': 'kind, type; gender', 'effet/noun': 'effect',
  'ombre/noun': 'shadow, shade', 'bonheur/noun': 'happiness',
  'espèce/noun': 'kind, sort; species', 'chambre/noun': 'bedroom, room',
  'histoire/noun': 'story, history', 'coup/noun': 'blow, knock, shot',
  'monde/noun': 'world; people', 'grand/noun': 'grown-up, big one',
  'cheveu/noun': 'hair', 'maître/noun': 'master, teacher',
  'bas/noun': 'bottom; stocking', 'lieu/noun': 'place',
  'revoir/noun': 'goodbye (au revoir)', 'bout/noun': 'end, tip, bit',
  'fond/noun': 'bottom, back', 'pied/noun': 'foot',
  'sens/noun': 'sense, meaning, direction',
  'putain/noun': 'damn! (vulgar); whore', 'gueule/noun': 'mouth, face (vulgar)',
  'con/noun': 'idiot, jerk (vulgar)', 'con/adj': 'stupid (vulgar)',
  'super/adj': 'great, super', 'propre/adj': 'own; clean',
  'droit/adj': 'straight; right', 'arrivé/adj': 'arrived',
  'entendu/adj': 'heard, understood; agreed',
  'désolé/adj': 'sorry',
};

// Words that songs use far more than film dialogue does: included however rare
// in the source.
export const SONG_WORDS = `
  ombres ombre lueur lueurs soie velours lointain lointaine regards gouttes goutte horizon balcon instants brume silencieux silhouette murmure murmures murmurer rideaux jardins toits seuil rive branches paupières élan soupir soupirs
  ivresse caresse caresses caresser frisson frissons frissonner mélancolie nostalgie chagrin chagrins crépuscule aurore refrain refrains mélodie accordéon rivage rivages azur tendrement éphémère infini infinie enlacer enlacés étreinte
  étoile étoiles lune printemps automne hiver orage orages nuages brouillard rosée pétale pétales parfums errer naufrage tourbillon vertige serments adieux insomnie solitaire solitude trottoir trottoirs terrasse inquiétude
  quarante mars plafond toilette jaunes grise humide épais armoire tables énormes ouvrait dormait montait tombait tournait restait
  éclat boulevard immobile vitres plume décor novembre indifférence gestes laissait phrases creux soupire
`.trim().split(/\s+/);

// Not words worth learning: letters, names, foreign words, noise in the source.
export const IGNORE = new Set('re are do go nan ha führer maria rex lires baby lady piper vid ut'.split(' '));
