// Types partagés entre le site et le serveur.
export type CleMuse = 'Amie' | 'Ennemie' | 'Neutre';
export type ChoixMuse = CleMuse | 'Toutes';
export type Format = 'Carrousel' | 'Reel' | 'Texte';

export type Genre = 'contemporaine' | 'dark' | 'romantasy' | 'historique' | 'suspense' | 'romance' | 'fantasy' | 'thriller' | 'cosy' | 'autre';
export type Angle = 'Storytelling' | 'Conversation' | 'Polémique';

export interface QuestionPosee {
  muse: CleMuse;
  question: string;
  relance: string;
}

export interface ReponseDonnee {
  muse: CleMuse;
  question: string;
  texte: string;
}

export interface Livre {
  id: string;
  univers: string;
  titre: string;
  genre: string;
  /** 0 : en écriture, 1 : sort bientôt, 2 : sorti */
  etape: number;
  /** AAAA-MM-JJ, ou vide */
  sortie: string;
  resume: string;
  secret: string;
  /** Nom du fichier ajouté. Le texte du synopsis reste sur le serveur. */
  synopsisNom: string;
}

export interface Reponse extends ReponseDonnee {
  id: string;
  livre: string;
  date: number;
  /** En gratuit, la muse relit 12 réponses au maximum. */
  relue: boolean;
}

export interface Post {
  id: string;
  livre: string;
  interview: string;
  essai: boolean;
  date: number;
  ordre: number;
  titre: string;
  /** Absents des tout premiers posts, qui étaient rédigés en entier. */
  angle?: Angle;
  pourquoi?: string;
  accroche?: string;
  /** Ce que l'autrice peut raconter : 2 ou 3 pistes, 4 dans les idées d'avant le 27/12/2026. */
  lignes: string[];
  /** Une piste de mise en forme pour le format choisi. Absente des idées d'avant le 27/12/2026. */
  realisation?: string;
  /** Ce qu'il faut filmer, pour un reel. */
  plans: string[];
  /** 0 : en écriture, 1 : avant la sortie, 2 : après la sortie */
  moment: number;
  format: Format;
  muse: CleMuse;
  reponse: string;
  source: string;
  publie: boolean;
}

export interface Etat {
  prenom: string;
  email: string;
  payante: boolean;
  /** Vrai si l'offre vient d'un paiement Stripe (et non d'un accès testeuse). */
  stripe: boolean;
  abonnement: boolean;
  /** Date de fin si l'abonnement est arrêté, sinon 0. */
  finLe: number;
  semaine: boolean;
  prevenir: boolean;
  /** Date de la prochaine interview gratuite, 0 si elle est disponible. */
  prochaine: number;
  limiteDuJour: boolean;
  livres: Livre[];
  reponses: Reponse[];
  posts: Post[];
}

export interface OffrePublique {
  ouverte: boolean;
  prix: string;
}

/** L'essai sans compte, tel qu'il est affiché et gardé dans l'onglet. */
export interface EssaiDecouverte {
  format: Format;
  reponses: ReponseDonnee[];
  posts: { titre: string; angle: Angle; pourquoi: string; accroche: string; lignes: string[]; realisation?: string; plans: string[]; moment: number; reponse: number }[];
}
