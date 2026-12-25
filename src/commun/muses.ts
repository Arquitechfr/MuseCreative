import type { Angle, CleMuse, Format, QuestionPosee } from './types';

type Paire = [question: string, relance: string];

export const CLES: CleMuse[] = ['Amie', 'Ennemie', 'Neutre'];

export const MUSES: Record<CleMuse, { nom: string; role: string; action: string; questions: Paire[] }> = {
  Amie: {
    nom: 'La Bestfriend',
    role: 'La muse complice et drôle',
    action: 'Lui répondre',
    questions: [
      ["C'est quoi le moment où j'aurais envie de crier « mais embrasse-le ! » ?", "Et qu'est-ce qui les en empêche, à ce moment-là ?"],
      ['Si je devais craquer pour un seul de tes personnages, ce serait lequel ?', "Qu'est-ce qu'il fait, concrètement, pour que je craque ?"],
      ["Quelle scène t'a fait quelque chose en l'écrivant ?", 'Tu ressentais quoi ?'],
      ['Tes personnages viennent dîner chez moi. Il se passe quoi ?', 'Qui fait une gaffe en premier ?'],
      ["Quelle réplique de ton livre tu aurais aimé qu'on te dise en vrai ?", 'Qui la dit, et à quel moment ?'],
      ["C'est quoi la pire décision de ton héroïne ?", 'Elle la regrette ?'],
    ],
  },
  Ennemie: {
    nom: "L'ennemie",
    role: 'La muse piquante, parfaite pour te challenger',
    action: 'Lui tenir tête',
    questions: [
      ["Encore un héros torturé. Il a quoi que je n'ai pas déjà lu cent fois ?", 'Mouais. Donne-moi un exemple précis.'],
      ['Ton héroïne aurait dû partir en courant. Pourquoi elle reste ?', "Ça, c'est l'excuse. Et la vraie raison ?"],
      ["Pourquoi je lirais ton livre plutôt qu'un autre ?", 'Quelle scène me le prouverait ?'],
      ["Résume-moi ton livre en une phrase. Et ne m'endors pas.", "Trop sage. Qu'est-ce qui dérange, dedans ?"],
      ['Quel personnage tes lectrices vont détester, et elles auront raison ?', 'Il a fait quoi de pire ?'],
      ["Quel cliché tu as gardé en l'assumant ?", 'Et tu en as fait quoi de différent ?'],
    ],
  },
  Neutre: {
    nom: 'La neutre',
    role: 'La muse plus posée',
    action: 'Se confier',
    questions: [
      ["Que perdrait chacun de tes personnages s'il tombait amoureux de l'autre ?", 'Lequel des deux a le plus à perdre, et pourquoi ?'],
      ["Quelle promesse ton personnage s'est-il faite avant le début de l'histoire ?", "Qu'est-ce qui pourrait la lui faire rompre ?"],
      ['Quelle phrase de ton livre le résume le mieux ?', 'Qui la prononce, et dans quelle situation ?'],
      ["D'où vient l'idée de ce livre ?", 'Te souviens-tu du moment précis ?'],
      ['Quel lieu de ton histoire connais-tu par cœur ?', "Que s'y passe-t-il d'important ?"],
      ["Quel personnage t'a donné le plus de mal ?", "Qu'as-tu fini par comprendre de lui ?"],
    ],
  },
};

export const FORMATS: Record<Format, { nom: string; un: string; detail: string; pluriel: string; complet: string }> = {
  Carrousel: { nom: 'Des carrousels', un: 'Carrousel', detail: 'Plusieurs images à faire défiler, avec peu de texte sur chacune.', pluriel: 'idées de carrousels', complet: 'Pour un carrousel de 4 images' },
  Reel: { nom: 'Des reels', un: 'Reel', detail: 'De courtes vidéos, avec ou sans ton visage.', pluriel: 'idées de reels', complet: 'Pour un reel de 4 plans, sans te montrer' },
  Texte: { nom: 'Du texte', un: 'Post texte', detail: 'Des posts à lire, pour Threads ou Facebook par exemple.', pluriel: 'idées de posts', complet: 'Pour un post texte' },
};
export const CLES_FORMATS = Object.keys(FORMATS) as Format[];

export const ANGLES: Angle[] = ['Storytelling', 'Conversation', 'Polémique'];

export const PLANS = [
  "Le livre fermé, posé près d'une fenêtre.",
  'Ta main qui ouvre la première page.',
  'Les pages qui défilent, sans montrer ton visage.',
  'Le livre qui se referme.',
];

export const ETAPES = ["Je l'écris encore", 'Il sort bientôt', 'Il est sorti'];
export const MOMENTS = ['En écriture', 'Avant la sortie', 'Après la sortie'];
export const REPONSES_GRATUIT = 12;
export const QUESTIONS_PAR_JOUR = 20;

/** Questions toutes prêtes, en évitant celles déjà posées. Les 3 premières sont posées, les autres servent de réserve. */
export function questionsPretes(muse: CleMuse | 'Toutes', dejaPosees: string[] = []): QuestionPosee[] {
  const vues = new Set(dejaPosees);
  const banque = (m: CleMuse) => {
    const toutes = MUSES[m].questions.map(([question, relance]) => ({ muse: m, question, relance }));
    const neuves = toutes.filter((q) => !vues.has(q.question));
    return neuves.concat(toutes.filter((q) => vues.has(q.question)));
  };
  if (muse !== 'Toutes') return banque(muse);
  return [0, 1].flatMap((i) => CLES.map((m) => banque(m)[i]));
}
