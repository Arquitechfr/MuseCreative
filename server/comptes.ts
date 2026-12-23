import { randomUUID } from 'node:crypto';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { ETAPES, QUESTIONS_PAR_JOUR, REPONSES_GRATUIT } from '../src/commun/muses';
import { aujourdhui, unMoisApres } from '../src/commun/plan';
import type { Etat, Livre, Post, Reponse } from '../src/commun/types';
import type { AvecId, Depot } from './depot';
import type { ContexteLivre } from './ia';

export interface LivreStocke extends Omit<Livre, 'synopsisNom'> {
  synopsisNom: string;
}

export interface Compte {
  prenom: string;
  email: string;
  cree: number;
  payante: boolean;
  livres: LivreStocke[];
  semaine: boolean;
  prevenir: boolean;
  essaiRecu: boolean;
  /** Dernière interview gratuite. */
  derniere: number;
  /** Jour des deux compteurs suivants. */
  jour: number;
  questions: number;
  appels: number;
  stripeClient: string;
  stripeAbonnement: string;
  finLe: number;
  /** Repères pour ne jamais envoyer deux fois le même email. */
  semaineEnvoyee: number;
  retourAnnonce: number;
}

export class Refus extends Error {
  constructor(public statut: number, public code: string, message: string) {
    super(message);
  }
}

export const livreVide = (): LivreStocke => ({ id: randomUUID().slice(0, 8), univers: '', titre: '', genre: '', etape: 0, sortie: '', resume: '', secret: '', synopsisNom: '' });

export const cheminCompte = (uid: string) => `comptes/${uid}`;

export async function compteDe(depot: Depot, jeton: DecodedIdToken): Promise<Compte> {
  const chemin = cheminCompte(jeton.uid);
  const existant = await depot.lire<Compte>(chemin);
  if (existant) return existant;
  const ancien = await depot.lire<{ prenom?: string }>(`users/${jeton.uid}`);
  const email = (jeton.email || '').toLowerCase();
  const c = await depot.modifier<Compte>(chemin, (deja) => deja || {
    prenom: ancien?.prenom || String(jeton.name || '').split(' ')[0] || email.split('@')[0], email, cree: Date.now(), payante: false, livres: [livreVide()],
    semaine: false, prevenir: false, essaiRecu: false, derniere: 0, jour: 0, questions: 0, appels: 0,
    stripeClient: '', stripeAbonnement: '', finLe: 0, semaineEnvoyee: 0, retourAnnonce: 0,
  });
  return c as Compte;
}

export async function changerCompte(depot: Depot, uid: string, changer: (c: Compte) => Partial<Compte>): Promise<Compte> {
  const c = await depot.modifier<Compte>(cheminCompte(uid), (actuel) => {
    if (!actuel) throw new Refus(404, 'absent', "Ce compte n'existe plus.");
    return { ...actuel, ...changer(actuel) };
  });
  return c as Compte;
}

/** Accès offert aux testeuses : leurs adresses sont dans TESTEUSES. L'adresse doit être vérifiée, sinon n'importe qui pourrait s'inscrire avec. */
export const estTesteuse = (jeton: { email?: string; email_verified?: boolean }) =>
  !!jeton.email && !!jeton.email_verified && (process.env.TESTEUSES || '').toLowerCase().split(/[\s,;]+/).includes(jeton.email.toLowerCase());

/** Compte les appels à l'IA, et les questions répondues pour l'offre payante. Le contrôle et l'ajout se font ensemble. */
export async function compter(depot: Depot, uid: string, payante: boolean, questions: number): Promise<Compte> {
  const jour = aujourdhui();
  return changerCompte(depot, uid, (c) => {
    const vus = c.jour === jour ? c : { questions: 0, appels: 0 };
    if (payante && vus.questions >= QUESTIONS_PAR_JOUR) throw new Refus(429, 'limite', "Ta muse se repose jusqu'à demain.");
    if (vus.appels >= (payante ? 60 : 15)) throw new Refus(429, 'limite', "Ta muse se repose jusqu'à demain.");
    return { jour, questions: vus.questions + questions, appels: vus.appels + 1 };
  });
}

export const listerReponses = async (depot: Depot, uid: string) =>
  (await depot.lister<Reponse>(`${cheminCompte(uid)}/reponses`)).sort((a, b) => b.date - a.date || a.id.localeCompare(b.id));

export const listerPosts = async (depot: Depot, uid: string) =>
  (await depot.lister<Post>(`${cheminCompte(uid)}/posts`)).sort((a, b) => b.date - a.date || a.ordre - b.ordre);

/** Les réponses que la muse a le droit de relire. */
export function relues(reponses: AvecId<Reponse>[], payante: boolean, livre: string): Reponse[] {
  const lisibles = payante ? reponses : reponses.filter((r) => r.relue).slice(0, REPONSES_GRATUIT);
  return [...lisibles.filter((r) => r.livre === livre), ...lisibles.filter((r) => r.livre !== livre)];
}

/** Ce que l'IA sait du livre. En payant, les autres tomes du même univers sont joints au résumé. */
export async function contexte(depot: Depot, uid: string, c: Compte, id: string, payante: boolean): Promise<ContexteLivre> {
  const l = c.livres.find((x) => x.id === id) || c.livres[0];
  const base = { titre: l.titre, genre: l.genre, etape: ETAPES[l.etape] };
  if (!payante) return base;
  const freres = l.univers.trim() ? c.livres.filter((x) => x.id !== l.id && x.univers.trim().toLowerCase() === l.univers.trim().toLowerCase()) : [];
  const s = l.synopsisNom ? await depot.lire<{ texte: string }>(`${cheminCompte(uid)}/synopsis/${l.id}`) : null;
  return {
    ...base,
    resume: [l.resume, ...freres.filter((f) => f.titre || f.resume).map((f) => `Autre tome du même univers, ${f.titre || 'sans titre'} : ${f.resume}`)].filter(Boolean).join('\n'),
    synopsis: s?.texte,
    secret: [l.secret, ...freres.map((f) => f.secret)].filter(Boolean).join('\n'),
  };
}

export async function etatDe(depot: Depot, uid: string, c: Compte, payante: boolean): Promise<Etat> {
  const [reponses, posts] = await Promise.all([listerReponses(depot, uid), listerPosts(depot, uid)]);
  const prochaine = c.derniere ? unMoisApres(c.derniere) : 0;
  return {
    prenom: c.prenom, email: c.email, payante, stripe: c.payante, abonnement: !!c.stripeAbonnement, finLe: c.finLe, semaine: c.semaine, prevenir: c.prevenir,
    prochaine: prochaine > aujourdhui() ? prochaine : 0,
    limiteDuJour: payante && c.jour === aujourdhui() && c.questions >= QUESTIONS_PAR_JOUR,
    livres: c.livres, reponses, posts,
  };
}
