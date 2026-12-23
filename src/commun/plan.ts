import { FORMATS } from './muses';
import type { Post } from './types';

export const JOUR = 86400000;
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

export interface RendezVous {
  genre: 'post' | 'vide' | 'sortie';
  titre: string;
  detail: string;
  post?: Post;
}

/** Minuit UTC du jour qu'il est à Paris : toutes les dates du calendrier utilisent ce repère. */
export function aujourdhui(maintenant = Date.now()): number {
  const [a, m, j] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(maintenant).split('-').map(Number);
  return Date.UTC(a, m - 1, j);
}

export function dateSortie(sortie: string): number {
  return /^\d{4}-\d{2}-\d{2}$/.test(sortie) ? Date.parse(sortie + 'T00:00:00Z') || 0 : 0;
}

export function jourMois(t: number): string {
  const d = new Date(t);
  return (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + '\u00a0' + MOIS[d.getUTCMonth()];
}

/** La même date le mois suivant, ramenée au dernier jour si le mois est plus court. */
export function unMoisApres(t: number): number {
  const d = new Date(aujourdhui(t));
  const fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 0)).getUTCDate();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, Math.min(d.getUTCDate(), fin));
}

/** Les différentes versions d'un même post passent après tous les autres titres, pour ne pas se suivre. */
function sansDoublonsProches(posts: Post[]): Post[] {
  const vus = new Map<string, number>();
  return posts
    .map((p) => {
      const rang = vus.get(p.titre) || 0;
      vus.set(p.titre, rang + 1);
      return { p, rang };
    })
    .sort((a, b) => a.rang - b.rang)
    .map((x) => x.p);
}

/** Deux posts par semaine, le mardi et le vendredi, placés autour de la date de sortie. */
export function planifier(posts: Post[], sortie: string, jour = aujourdhui()): Map<number, RendezVous> {
  const jSortie = dateSortie(sortie);
  const prets = posts.filter((p) => !p.publie);
  const avant = [0, 1].flatMap((m) => sansDoublonsProches(prets.filter((p) => p.moment === m)));
  const apres = sansDoublonsProches(prets.filter((p) => p.moment === 2));
  if (!jSortie) avant.push(...apres.splice(0));
  if (jSortie && jSortie < jour) apres.push(...avant.splice(0));
  const fin = Math.max(jSortie, jour + 28 * JOUR) + 14 * JOUR;
  const plan = new Map<number, RendezVous>();
  for (let t = jour; t <= fin; t += JOUR) {
    if (t === jSortie) {
      plan.set(t, { genre: 'sortie', titre: 'Jour de sortie', detail: 'Ton livre est là' });
      continue;
    }
    const d = new Date(t).getUTCDay();
    if (d !== 2 && d !== 5) continue;
    const reste = jSortie ? (jSortie - t) / JOUR : 99;
    const phase = reste < 0 ? 'Faire lire' : reste <= 14 ? 'Compte à rebours' : reste <= 30 ? 'Teasing' : 'Ton univers';
    const post = reste < 0 ? apres.shift() : avant.shift();
    plan.set(t, post
      ? { genre: 'post', titre: post.titre, detail: FORMATS[post.format].un + ', ' + phase.toLowerCase(), post }
      : { genre: 'vide', titre: 'À écrire', detail: phase });
  }
  return plan;
}
