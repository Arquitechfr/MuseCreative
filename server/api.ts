import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { FORMATS, CLES, CLES_FORMATS, REPONSES_GRATUIT } from '../src/commun/muses';
import { JOUR, aujourdhui, unMoisApres } from '../src/commun/plan';
import { CLES_GENRES, GENRES } from '../src/commun/questions';
import type { ChoixMuse, CleMuse, Format, Genre, Post, Reponse, ReponseDonnee } from '../src/commun/types';
import {
  Refus, changerCompte, cheminCompte, compteDe, compter, contexte, estTesteuse, etatDe, listerPosts, listerReponses, livreVide, relues, type Compte, type LivreStocke,
} from './comptes';
import type { Depot } from './depot';
import { CONTACT, envoyer } from './emails';
import { declinerPost, ecrirePosts, relancer, iaDisponible, preparerQuestions, type PostEcrit } from './ia';
import { autorise, empreinte, ouvrirJeton, signer } from './limites';
import { arreter, confirmerPaiement, couperMaintenant, creerPaiement, offrePublique, paiementOuvert, portail } from './paiement';
import { lireSynopsis } from './synopsis';

interface Essai { genre?: Genre; format: Format; reponses: ReponseDonnee[]; posts: PostEcrit[] }

const texte = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const emailValide = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;

function lireFormat(v: unknown): Format {
  if (!CLES_FORMATS.includes(v as Format)) throw new Refus(400, 'format', 'Choisis un format.');
  return v as Format;
}

function lireReponses(v: unknown): ReponseDonnee[] {
  const r = (Array.isArray(v) ? v : []).slice(0, 3).map((x) => ({ muse: x?.muse as CleMuse, question: texte(x?.question, 300), texte: texte(x?.texte, 4000) }));
  if (r.length !== 3 || r.some((x) => !CLES.includes(x.muse) || !x.question || !x.texte)) throw new Refus(400, 'reponses', 'Il manque une réponse.');
  return r;
}

type Gestion = (req: express.Request, res: express.Response) => Promise<unknown>;

/** Renvoie le résultat en JSON, et transforme les refus et les pannes en messages lisibles. */
const route = (faire: Gestion): express.RequestHandler => async (req, res) => {
  try {
    const r = await faire(req, res);
    if (!res.headersSent) res.json(r ?? { ok: true });
  } catch (e) {
    if (e instanceof Refus) res.status(e.statut).json({ code: e.code, error: e.message });
    else {
      console.error(`${req.method} ${req.path} :`, (e as Error).message);
      res.status(500).json({ code: 'panne', error: 'Le problème vient de notre côté. Réessaie dans un instant.' });
    }
  }
};

export function creerApi(firebase: { depot: Depot; auth: Auth } | null): express.Router {
  const api = express.Router();
  const lire = express.json({ limit: '64kb' });

  api.get('/offre', route(() => offrePublique()));

  // Parcours découverte, sans compte.
  api.post('/decouverte', lire, route(async (req) => {
    const format = lireFormat(req.body?.format), reponses = lireReponses(req.body?.reponses);
    if (!iaDisponible()) throw new Error('SCALEWAY_API_KEY manquante');
    if (!autorise(`ip:${empreinte(req.ip || '')}`, 6, JOUR) || !autorise('decouverte', Number(process.env.DECOUVERTES_PAR_JOUR) || 300, JOUR)) {
      throw new Refus(429, 'limite', 'Ta muse a beaucoup travaillé aujourd\'hui. Reviens demain, ou crée ton compte gratuit.');
    }
    const genre: Genre | undefined = CLES_GENRES.includes(req.body?.genre) ? req.body.genre : undefined;
    const suivi = {};
    const posts = await ecrirePosts({ nombre: 3, format, reponses, suivi, livre: { genre: genre && genre !== 'autre' ? GENRES[genre] : undefined } });
    return { jeton: signer({ genre, format, reponses, posts } satisfies Essai), posts, suivi };
  }));

  // Après chaque réponse, la muse décide si une précision vaut la peine. Au-delà des limites, l'interview continue sans elle.
  api.post('/relance', lire, route(async (req) => {
    const muse = req.body?.muse as CleMuse, question = texte(req.body?.question, 300), reponse = texte(req.body?.texte, 3000);
    const genre: Genre | undefined = CLES_GENRES.includes(req.body?.genre) ? req.body.genre : undefined;
    const avant = (Array.isArray(req.body?.avant) ? req.body.avant : []).slice(0, 2).map((r: any) => ({ muse, question: texte(r?.question, 300), texte: texte(r?.texte, 1500) }));
    if (!CLES.includes(muse) || !question || !reponse) throw new Refus(400, 'reponse', 'Il manque ta réponse.');
    if (!autorise(`relance:${empreinte(req.ip || '')}`, 40, JOUR) || !autorise('relances', 3000, JOUR)) return { decide: false };
    return relancer({ muse, question, texte: reponse, avant, format: lireFormat(req.body?.format), genre: genre && genre !== 'autre' ? GENRES[genre] : undefined });
  }));

  // Liste d'attente de l'offre payante.
  api.post('/attente', lire, route(async (req) => {
    const email = texte(req.body?.email, 254).toLowerCase();
    if (!emailValide(email)) throw new Refus(400, 'email', 'Cette adresse est incomplète. Exemple : ton@email.fr');
    if (!autorise(`attente:${empreinte(req.ip || '')}`, 5, JOUR)) return { ok: true };
    const liste = parseInt(process.env.BREVO_WAITLIST_LIST_ID || '', 10);
    if (process.env.BREVO_API_KEY && liste > 0) {
      const { BrevoClient } = await import('@getbrevo/brevo');
      await new BrevoClient({ apiKey: process.env.BREVO_API_KEY }).contacts.createContact({ email, listIds: [liste], updateEnabled: true });
    } else {
      await envoyer({ a: CONTACT(), sujet: "Liste d'attente de l'offre payante", html: `<p>${email}</p>`, texte: email, repondreA: email });
    }
    return { ok: true };
  }));

  if (!firebase) {
    console.warn('Comptes indisponibles : FIREBASE_SERVICE_ACCOUNT manque.');
    api.use((_req, res) => void res.status(503).json({ code: 'indisponible', error: 'Les comptes sont en pause quelques instants. Réessaie bientôt.' }));
    return api;
  }

  const { depot, auth } = firebase;
  type Moi = { jeton: DecodedIdToken; uid: string; compte: Compte; payante: boolean };
  /** Route réservée aux abonnées. Par défaut, elle renvoie l'état à jour de l'espace. */
  const abonnee = (faire: (req: express.Request, moi: Moi) => Promise<unknown>) => route(async (req) => {
    let jeton: DecodedIdToken;
    try {
      jeton = await auth.verifyIdToken(String(req.headers.authorization || '').replace(/^Bearer /, ''));
    } catch {
      throw new Refus(401, 'connexion', 'Reconnecte-toi pour continuer.');
    }
    const compte = await compteDe(depot, jeton);
    const moi: Moi = { jeton, uid: jeton.uid, compte, payante: compte.payante || estTesteuse(jeton) };
    const r = await faire(req, moi);
    if (r !== undefined) return r;
    const frais = await compteDe(depot, jeton);
    return etatDe(depot, moi.uid, frais, frais.payante || estTesteuse(jeton));
  });
  const reservePayante = (moi: Moi) => {
    if (!moi.payante) throw new Refus(403, 'offre', "C'est possible avec l'offre payante.");
  };

  async function garderReponses(moi: { uid: string; payante: boolean }, livre: string, donnees: ReponseDonnee[], date: number): Promise<Reponse[]> {
    const chemin = `${cheminCompte(moi.uid)}/reponses`;
    const libres = REPONSES_GRATUIT - (await listerReponses(depot, moi.uid)).filter((r) => r.relue).length;
    const nouvelles = donnees.map((r, i): Reponse => ({ ...r, id: `${date}-${i}`, livre, date, relue: moi.payante || i < libres }));
    await Promise.all(nouvelles.map((r) => depot.ecrire(`${chemin}/${r.id}`, r)));
    return nouvelles;
  }

  async function garderPosts(uid: string, ecrits: PostEcrit[], reponses: Reponse[], commun: { livre: string; format: Format; essai: boolean; date: number }) {
    await Promise.all(ecrits.map((p, i) => {
      const r = reponses[p.reponse] || reponses[0];
      const post: Post = {
        ...commun, id: randomUUID(), interview: String(commun.date), ordre: i, titre: p.titre, angle: p.angle, pourquoi: p.pourquoi, accroche: p.accroche, lignes: p.lignes, realisation: p.realisation, plans: p.plans, moment: p.moment,
        muse: r.muse, reponse: r.id, source: r.texte, publie: false,
      };
      return depot.ecrire(`${cheminCompte(uid)}/posts/${post.id}`, post);
    }));
  }

  api.get('/moi', abonnee(async (req, moi) => {
    const s = req.query.paiement;
    if (typeof s === 'string') await confirmerPaiement(depot, moi.uid, s);
  }));

  api.put('/moi', lire, abonnee(async (req, moi) => {
    const b = req.body || {};
    await changerCompte(depot, moi.uid, (c) => ({
      prenom: texte(b.prenom, 60) || c.prenom,
      prevenir: typeof b.prevenir === 'boolean' ? b.prevenir : c.prevenir,
      semaine: typeof b.semaine === 'boolean' ? b.semaine && moi.payante : c.semaine,
    }));
  }));

  // L'essai rejoint le compte seulement s'il est créé juste après, une seule fois.
  api.post('/moi/essai', lire, abonnee(async (req, moi) => {
    const essai = ouvrirJeton<Essai>(req.body?.jeton, 6 * 3600000);
    if (!essai) return;
    let mien = false;
    await changerCompte(depot, moi.uid, (c) => {
      mien = !c.essaiRecu && !c.derniere;
      const genre = essai.genre && !['romance', 'autre'].includes(essai.genre) ? GENRES[essai.genre] : '';
      return { essaiRecu: true, livres: c.livres.map((l, i) => (i === 0 && !l.genre ? { ...l, genre } : l)) };
    });
    if (!mien) return;
    const livre = moi.compte.livres[0].id;
    const reponses = await garderReponses(moi, livre, essai.reponses, essai.t);
    await garderPosts(moi.uid, essai.posts, reponses, { livre, format: essai.format, essai: true, date: essai.t });
  }));

  api.post('/livres', lire, abonnee(async (_req, moi) => {
    await changerCompte(depot, moi.uid, (c) => {
      if (c.livres.length >= 30) throw new Refus(400, 'livres', 'Tu as déjà 30 livres dans ton espace.');
      return { livres: [...c.livres, livreVide()] };
    });
  }));

  api.put('/livres/:id', lire, abonnee(async (req, moi) => {
    const b = req.body || {};
    await changerCompte(depot, moi.uid, (c) => ({
      livres: c.livres.map((l): LivreStocke => {
        if (l.id !== req.params.id) return l;
        const n = { ...l };
        if (typeof b.titre === 'string') n.titre = texte(b.titre, 200);
        if (typeof b.genre === 'string') n.genre = texte(b.genre, 200);
        if ([0, 1, 2].includes(b.etape)) n.etape = b.etape;
        if (moi.payante) {
          if (typeof b.univers === 'string') n.univers = texte(b.univers, 200);
          if (typeof b.resume === 'string') n.resume = texte(b.resume, 4000);
          if (typeof b.secret === 'string') n.secret = texte(b.secret, 2000);
          if (typeof b.sortie === 'string') n.sortie = /^20\d{2}-\d{2}-\d{2}$/.test(b.sortie) ? b.sortie : '';
        }
        return n;
      }),
    }));
  }));

  api.delete('/livres/:id', abonnee(async (req, moi) => {
    await changerCompte(depot, moi.uid, (c) => {
      if (c.livres.length < 2) throw new Refus(400, 'livres', 'Garde au moins un livre.');
      return { livres: c.livres.filter((l) => l.id !== req.params.id) };
    });
    await depot.supprimer(`${cheminCompte(moi.uid)}/synopsis/${req.params.id}`);
  }));

  const nommerSynopsis = (uid: string, id: string, nom: string) =>
    changerCompte(depot, uid, (c) => ({ livres: c.livres.map((l) => (l.id === id ? { ...l, synopsisNom: nom } : l)) }));

  api.put('/livres/:id/synopsis', express.raw({ type: () => true, limit: '8mb' }), abonnee(async (req, moi) => {
    reservePayante(moi);
    if (!moi.compte.livres.some((l) => l.id === req.params.id)) throw new Refus(404, 'absent', "Ce livre n'existe plus.");
    const nom = texte(req.query.nom, 150);
    const contenu = await lireSynopsis(nom, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0));
    await depot.ecrire(`${cheminCompte(moi.uid)}/synopsis/${req.params.id}`, { texte: contenu });
    await nommerSynopsis(moi.uid, String(req.params.id), nom);
  }));

  api.delete('/livres/:id/synopsis', abonnee(async (req, moi) => {
    await depot.supprimer(`${cheminCompte(moi.uid)}/synopsis/${req.params.id}`);
    await nommerSynopsis(moi.uid, String(req.params.id), '');
  }));

  const interviewPossible = (moi: Moi) => {
    if (!moi.payante && moi.compte.derniere && unMoisApres(moi.compte.derniere) > aujourdhui()) throw new Refus(429, 'mois', 'Ta muse revient bientôt.');
  };
  const livreDe = (moi: Moi, id: unknown) => moi.compte.livres.find((l) => l.id === id) || moi.compte.livres[0];

  api.post('/interview/questions', lire, abonnee(async (req, moi) => {
    const muse = req.body?.muse as ChoixMuse;
    if (muse !== 'Toutes' && !CLES.includes(muse)) throw new Refus(400, 'muse', 'Choisis une muse.');
    if (muse === 'Toutes') reservePayante(moi);
    interviewPossible(moi);
    await compter(depot, moi.uid, moi.payante, 0);
    const livre = livreDe(moi, req.body?.livre), toutes = await listerReponses(depot, moi.uid);
    const questions = await preparerQuestions({ muse, livre: await contexte(depot, moi.uid, moi.compte, livre.id, moi.payante), format: FORMATS[req.body?.format as Format] ? req.body.format : undefined, reponses: relues(toutes, moi.payante, livre.id), dejaPosees: toutes.map((r) => r.question) });
    return { questions };
  }));

  api.post('/interview/posts', lire, abonnee(async (req, moi) => {
    const format = lireFormat(req.body?.format), donnees = lireReponses(req.body?.reponses);
    if (new Set(donnees.map((r) => r.muse)).size > 1) reservePayante(moi);
    if (!iaDisponible()) throw new Error('SCALEWAY_API_KEY manquante');
    const date = Date.now(), livre = livreDe(moi, req.body?.livre);
    await compter(depot, moi.uid, moi.payante, 3);
    // L'interview du mois est réservée avant l'écriture, puis rendue si l'IA échoue.
    let avant = 0;
    if (!moi.payante) await changerCompte(depot, moi.uid, (c) => {
      interviewPossible({ ...moi, compte: c });
      avant = c.derniere;
      return { derniere: date };
    });
    let ecrits: PostEcrit[];
    try {
      const memoire = relues(await listerReponses(depot, moi.uid), moi.payante, livre.id).filter((r) => r.livre === livre.id);
      ecrits = await ecrirePosts({ nombre: 5, format, reponses: donnees, memoire, livre: await contexte(depot, moi.uid, moi.compte, livre.id, moi.payante) });
    } catch (e) {
      await changerCompte(depot, moi.uid, (c) => ({ questions: Math.max(0, c.questions - 3), ...(moi.payante ? {} : { derniere: avant }) }));
      throw e;
    }
    const reponses = await garderReponses(moi, livre.id, donnees, date);
    await garderPosts(moi.uid, ecrits, reponses, { livre: livre.id, format, essai: false, date });
  }));

  api.put('/reponses/:id', lire, abonnee(async (req, moi) => {
    const nouveau = texte(req.body?.texte, 4000), relue = req.body?.relue;
    if (relue === true && !moi.payante && (await listerReponses(depot, moi.uid)).filter((r) => r.relue && r.id !== req.params.id).length >= REPONSES_GRATUIT) {
      throw new Refus(400, 'reponses', `Ta muse relit ${REPONSES_GRATUIT} réponses. Retires-en une d'abord.`);
    }
    await depot.modifier<Reponse>(`${cheminCompte(moi.uid)}/reponses/${req.params.id}`, (r) => r && { ...r, texte: nouveau || r.texte, relue: typeof relue === 'boolean' ? relue : r.relue });
  }));

  api.delete('/reponses/:id', abonnee(async (req, moi) => {
    await depot.supprimer(`${cheminCompte(moi.uid)}/reponses/${req.params.id}`);
  }));

  api.put('/posts/:id', lire, abonnee(async (req, moi) => {
    if (typeof req.body?.publie !== 'boolean') throw new Refus(400, 'post', 'Rien à changer.');
    await depot.modifier<Post>(`${cheminCompte(moi.uid)}/posts/${req.params.id}`, (p) => p && { ...p, publie: req.body.publie });
  }));

  api.post('/posts/:id/decliner', lire, abonnee(async (req, moi) => {
    reservePayante(moi);
    const format = lireFormat(req.body?.format), muse = req.body?.muse as CleMuse;
    if (!CLES.includes(muse)) throw new Refus(400, 'muse', 'Choisis une muse.');
    const posts = await listerPosts(depot, moi.uid), p = posts.find((x) => x.id === req.params.id);
    if (!p) throw new Refus(404, 'absent', "Cette idée n'existe plus.");
    const deja = posts.find((x) => x.interview === p.interview && x.titre === p.titre && x.format === format && x.muse === muse);
    if (deja) return { existe: deja.id };
    if (!iaDisponible()) throw new Error('SCALEWAY_API_KEY manquante');
    const compte = await compter(depot, moi.uid, true, 0).catch((e) => {
      throw e instanceof Refus && e.code === 'limite' ? new Refus(429, 'limite', "Ta muse se repose jusqu'à demain.") : e;
    });
    const r = (await listerReponses(depot, moi.uid)).find((x) => x.id === p.reponse);
    const e = await declinerPost({ titre: p.titre, angle: p.angle, accroche: p.accroche, lignes: p.lignes, source: r?.texte || p.source, question: r?.question || '', format, muse, livre: await contexte(depot, moi.uid, compte, p.livre, true) });
    const nouveau: Post = { ...p, id: randomUUID(), ordre: p.ordre + 0.01 * (1 + posts.filter((x) => x.interview === p.interview && x.titre === p.titre).length), format, muse, angle: p.angle || e.angle, pourquoi: e.pourquoi, accroche: e.accroche, lignes: e.lignes, realisation: e.realisation, plans: e.plans, publie: false };
    await depot.ecrire(`${cheminCompte(moi.uid)}/posts/${nouveau.id}`, nouveau);
    return { cree: nouveau.id };
  }));

  api.post('/paiement', abonnee(async (_req, moi) => {
    if (!paiementOuvert()) throw new Refus(400, 'ferme', "L'offre payante arrive bientôt.");
    if (moi.compte.payante) throw new Refus(400, 'deja', "Tu es déjà à l'offre payante.");
    return { url: await creerPaiement(depot, moi.uid, moi.compte) };
  }));
  api.post('/paiement/gerer', abonnee(async (_req, moi) => {
    if (!moi.compte.stripeClient) throw new Refus(400, 'absent', 'Aucun paiement à gérer.');
    return { url: await portail(moi.compte) };
  }));
  api.post('/paiement/arreter', abonnee(async (_req, moi) => {
    if (!moi.compte.stripeAbonnement) throw new Refus(400, 'absent', 'Aucun abonnement à arrêter.');
    await arreter(depot, moi.compte);
  }));

  api.delete('/moi', lire, abonnee(async (req, moi) => {
    // L'abonnement d'abord : si Stripe refuse, le compte reste là et rien ne continue à être prélevé en silence.
    await couperMaintenant(moi.compte);
    await depot.supprimerTout(cheminCompte(moi.uid));
    await depot.supprimerTout(`users/${moi.uid}`);
    await depot.supprimer(`rappels/${empreinte(moi.compte.email)}`);
    await auth.deleteUser(moi.uid);
    const raison = texte(req.body?.raison, 80), precision = texte(req.body?.precision, 1500);
    if (raison || precision) {
      const t = `Raison : ${raison || 'non précisée'}\n\n${precision}`;
      await envoyer({ a: CONTACT(), sujet: 'Une autrice a quitté Muse', html: `<pre style="font-family:sans-serif;white-space:pre-wrap">${t.replace(/[<>&]/g, ' ')}</pre>`, texte: t }).catch((e) => console.error('Raison de départ non envoyée :', e.message));
    }
    return { ok: true };
  }));

  api.use((_req, res) => void res.status(404).json({ code: 'absent', error: 'Adresse inconnue.' }));
  return api;
}
