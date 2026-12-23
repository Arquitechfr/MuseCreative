import { JOUR, MOIS, aujourdhui, planifier, unMoisApres } from '../src/commun/plan';
import type { Auth } from 'firebase-admin/auth';
import { cheminCompte, estTesteuse, listerPosts, type Compte } from './comptes';
import type { Depot } from './depot';
import { emailQuestions, emailRappel, emailSemaine, envoyer } from './emails';

const heureParis = (t: number) => Number(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' }).format(t).replace(/\D/g, ''));

/**
 * Chaque envoi est réservé en base avant de partir. Pendant une mise en ligne, deux serveurs tournent
 * quelques secondes : un seul obtient la réservation, donc personne ne reçoit deux fois le même email.
 */
export async function passerEnRevue(depot: Depot, auth: Auth, maintenant = Date.now()) {
  // Rappel unique, une semaine après l'essai. L'adresse est effacée avant l'envoi.
  for (const r of await depot.chercher<{ email: string; quand: number }>('rappels', 'quand', '<=', maintenant)) {
    let mien = false;
    await depot.modifier<any>(`rappels/${r.id}`, (a) => {
      mien = !!a && !a.pris;
      return mien ? { ...a, pris: true } : null;
    });
    if (!mien) continue;
    await depot.supprimer(`rappels/${r.id}`);
    await envoyer({ a: r.email, ...emailRappel() }).catch((e) => console.error('Rappel non envoyé :', e.message));
  }

  const jour = aujourdhui(maintenant);
  if (heureParis(maintenant) < 8) return;

  // « Ma muse a de nouvelles questions », une fois par mois.
  for (const c of await depot.chercher<Compte>('comptes', 'prevenir', '==', true)) {
    if (c.payante || !c.derniere || unMoisApres(c.derniere) > jour || c.retourAnnonce === c.derniere) continue;
    let mien = false;
    await depot.modifier<Compte>(cheminCompte(c.id), (a) => {
      mien = !!a && a.prevenir && a.retourAnnonce !== a.derniere;
      return mien ? { ...a!, retourAnnonce: a!.derniere } : null;
    });
    if (mien) await envoyer({ a: c.email, ...emailQuestions() }).catch((e) => console.error('Annonce non envoyée :', e.message));
  }

  // La semaine prête, le lundi matin.
  if (new Date(jour).getUTCDay() !== 1) return;
  for (const c of await depot.chercher<Compte>('comptes', 'semaine', '==', true)) {
    if (c.semaineEnvoyee === jour) continue;
    if (!c.payante) {
      const u = await auth.getUser(c.id).catch(() => null);
      if (!u || !estTesteuse({ email: u.email, email_verified: u.emailVerified })) continue;
    }
    let mien = false;
    await depot.modifier<Compte>(cheminCompte(c.id), (a) => {
      mien = !!a && a.semaine && a.semaineEnvoyee !== jour;
      return mien ? { ...a!, semaineEnvoyee: jour } : null;
    });
    if (!mien) continue;
    const posts = await listerPosts(depot, c.id);
    const jours = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const prevus = c.livres.flatMap((l) => [...planifier(posts.filter((p) => p.livre === l.id), l.sortie, jour)])
      .filter(([t, r]) => t < jour + 7 * JOUR && r.post)
      .sort((a, b) => a[0] - b[0])
      .map(([t, r]) => ({ ...r.post!, titre: `${jours[new Date(t).getUTCDay()]} ${new Date(t).getUTCDate()} : ${r.titre}` }));
    if (!prevus.length) continue;
    const d = new Date(jour), f = new Date(jour + 6 * JOUR);
    const debut = d.getUTCMonth() === f.getUTCMonth() ? `${d.getUTCDate()}` : `${d.getUTCDate()} ${MOIS[d.getUTCMonth()]}`;
    await envoyer({ a: c.email, ...emailSemaine(`Du ${debut} au ${f.getUTCDate()} ${MOIS[f.getUTCMonth()]}.`, prevus) }).catch((e) => console.error('Semaine non envoyée :', e.message));
  }
}
