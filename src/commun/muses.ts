import { COMMUNES, PAR_GENRE } from './questions';
import type { Angle, CleMuse, Format, Genre, QuestionPosee } from './types';

export const CLES: CleMuse[] = ['Amie', 'Ennemie', 'Neutre'];

export const MUSES: Record<CleMuse, { nom: string; seul: string; role: string; action: string }> = {
  Amie: { nom: 'La Bestfriend', seul: 'Bestfriend', role: 'La muse complice et drôle', action: 'Lui répondre' },
  Ennemie: { nom: "L'ennemie", seul: 'Ennemie', role: 'La muse piquante, parfaite pour te challenger', action: 'Lui tenir tête' },
  Neutre: { nom: 'La neutre', seul: 'Neutre', role: 'La muse plus posée', action: 'Se confier' },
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

const melanger = <T,>(l: T[]): T[] => l.map((x) => ({ x, r: Math.random() })).sort((a, b) => a.r - b.r).map((y) => y.x);

/**
 * Questions toutes prêtes, tirées au hasard, en gardant pour la fin celles déjà posées.
 * Les 3 premières sont posées : deux propres au genre et une valable pour tous les livres. Les autres servent de réserve.
 */
export function questionsPretes(muse: CleMuse | 'Toutes', genre: Genre, dejaPosees: string[] = []): QuestionPosee[] {
  const vues = new Set(dejaPosees);
  const tirage = (m: CleMuse) => {
    const pile = (l: [string, string][] = []) => {
      const q = melanger(l).map(([question, relance]) => ({ muse: m, question, relance }));
      return [...q.filter((x) => !vues.has(x.question)), ...q.filter((x) => vues.has(x.question))];
    };
    const propres = pile(PAR_GENRE[genre]?.[m]), communes = pile(COMMUNES[m]);
    const tout = [...melanger([...propres.slice(0, 2), ...communes.slice(0, 1)]), ...propres.slice(2), ...communes.slice(1)];
    return [...tout.filter((x) => !vues.has(x.question)), ...tout.filter((x) => vues.has(x.question))];
  };
  if (muse !== 'Toutes') return tirage(muse);
  const piles = CLES.map(tirage);
  return [0, 1].flatMap((i) => piles.map((p) => p[i]));
}
