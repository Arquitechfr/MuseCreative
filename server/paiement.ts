import type express from 'express';
import Stripe from 'stripe';
import type { OffrePublique } from '../src/commun/types';
import { changerCompte, cheminCompte, type Compte } from './comptes';
import type { Depot } from './depot';
import { SITE } from './emails';

/** Le paiement reste fermé tant que PAIEMENT_OUVERT ne vaut pas « oui » et que les trois réglages Stripe ne sont pas là. */
export const paiementOuvert = () =>
  process.env.PAIEMENT_OUVERT === 'oui' && !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_PRICE_ID && !!process.env.STRIPE_WEBHOOK_SECRET;

let client: Stripe | undefined;
const stripe = () => (client ||= new Stripe(process.env.STRIPE_SECRET_KEY || ''));

let prixLu: { prix: Stripe.Price; t: number } | undefined;
async function prix(): Promise<Stripe.Price> {
  if (!prixLu || Date.now() - prixLu.t > 600000) prixLu = { prix: await stripe().prices.retrieve(process.env.STRIPE_PRICE_ID || ''), t: Date.now() };
  return prixLu.prix;
}

export async function offrePublique(): Promise<OffrePublique> {
  if (!paiementOuvert()) return { ouverte: false, prix: '' };
  try {
    const p = await prix();
    const montant = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: p.currency }).format((p.unit_amount || 0) / 100);
    const n = p.recurring?.interval_count || 1;
    const duree = p.recurring ? ({ day: 'jour', week: 'semaine', month: 'mois', year: 'an' } as Record<string, string>)[p.recurring.interval] : '';
    return { ouverte: true, prix: !duree ? `${montant}, une seule fois` : n === 1 ? `${montant} par ${duree}` : `${montant} tous les ${n} ${duree}${duree === 'mois' ? '' : 's'}` };
  } catch (e) {
    console.error('Prix Stripe illisible :', (e as Error).message);
    return { ouverte: false, prix: '' };
  }
}

export async function creerPaiement(depot: Depot, uid: string, c: Compte): Promise<string> {
  const p = await prix();
  let clientId = c.stripeClient;
  if (!clientId) {
    clientId = (await stripe().customers.create({ email: c.email, metadata: { uid } }, { idempotencyKey: `client-${uid}` })).id;
    await changerCompte(depot, uid, () => ({ stripeClient: clientId }));
  }
  const s = await stripe().checkout.sessions.create({
    mode: p.recurring ? 'subscription' : 'payment',
    customer: clientId,
    client_reference_id: uid,
    line_items: [{ price: p.id, quantity: 1 }],
    locale: 'fr',
    metadata: { uid },
    ...(p.recurring ? { subscription_data: { metadata: { uid } } } : { payment_intent_data: { metadata: { uid } } }),
    success_url: `${SITE}/mes-livres?bienvenue={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE}/offre`,
  });
  if (!s.url) throw new Error('Stripe sans adresse de paiement');
  return s.url;
}

async function appliquerAbonnement(depot: Depot, a: Stripe.Subscription) {
  const uid = a.metadata?.uid;
  if (!uid || !(await depot.lire(cheminCompte(uid)))) return;
  const actif = ['active', 'trialing', 'past_due'].includes(a.status);
  await changerCompte(depot, uid, (c) => {
    // Un ancien abonnement terminé ne doit pas couper le nouveau.
    if (!actif && c.stripeAbonnement && c.stripeAbonnement !== a.id) return {};
    const fin = a.cancel_at || (a.cancel_at_period_end ? a.items.data[0]?.current_period_end : 0) || 0;
    return { payante: actif, stripeAbonnement: actif ? a.id : '', finLe: actif ? fin * 1000 : 0 };
  });
}

async function appliquerSession(depot: Depot, s: Stripe.Checkout.Session) {
  const uid = s.metadata?.uid;
  if (!uid || s.status !== 'complete') return;
  if (s.mode === 'subscription' && s.subscription) {
    return appliquerAbonnement(depot, await stripe().subscriptions.retrieve(typeof s.subscription === 'string' ? s.subscription : s.subscription.id));
  }
  if (s.payment_status === 'paid' && (await depot.lire(cheminCompte(uid)))) await changerCompte(depot, uid, () => ({ payante: true, stripeAbonnement: '', finLe: 0 }));
}

/** Au retour de Stripe, l'offre s'ouvre tout de suite, sans attendre la notification. */
export async function confirmerPaiement(depot: Depot, uid: string, session: string) {
  if (!paiementOuvert() || !/^cs_[A-Za-z0-9_]+$/.test(session)) return;
  const s = await stripe().checkout.sessions.retrieve(session);
  if (s.metadata?.uid === uid) await appliquerSession(depot, s);
}

export async function portail(c: Compte): Promise<string> {
  return (await stripe().billingPortal.sessions.create({ customer: c.stripeClient, return_url: `${SITE}/compte` })).url;
}

export async function arreter(depot: Depot, c: Compte) {
  await appliquerAbonnement(depot, await stripe().subscriptions.update(c.stripeAbonnement, { cancel_at_period_end: true }));
}

export async function couperMaintenant(c: Compte) {
  if (c.stripeAbonnement && process.env.STRIPE_SECRET_KEY) await stripe().subscriptions.cancel(c.stripeAbonnement);
}

export function notifications(depot: Depot): express.RequestHandler {
  return async (req, res) => {
    let e: Stripe.Event;
    try {
      e = stripe().webhooks.constructEvent(req.body, String(req.headers['stripe-signature'] || ''), process.env.STRIPE_WEBHOOK_SECRET || '');
    } catch {
      res.status(400).json({ error: 'Signature refusée.' });
      return;
    }
    try {
      if (e.type === 'checkout.session.completed' || e.type === 'checkout.session.async_payment_succeeded') await appliquerSession(depot, e.data.object);
      // L'ordre des notifications n'est pas garanti : on relit l'abonnement chez Stripe.
      if (e.type === 'customer.subscription.updated' || e.type === 'customer.subscription.deleted') await appliquerAbonnement(depot, await stripe().subscriptions.retrieve(e.data.object.id));
      if (e.type === 'charge.refunded' && e.data.object.refunded) {
        const uid = e.data.object.metadata?.uid;
        if (uid && (await depot.lire(cheminCompte(uid)))) await changerCompte(depot, uid, (c) => (c.stripeAbonnement ? {} : { payante: false }));
      }
      res.json({ recu: true });
    } catch (err) {
      console.error('Notification Stripe :', (err as Error).message);
      res.status(500).json({ error: 'À renvoyer.' });
    }
  };
}
