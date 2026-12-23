import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const compteurs = new Map<string, { n: number; fin: number }>();

/** Compte les appels par clé sur une durée. Renvoie false une fois le maximum atteint. */
export function autorise(cle: string, max: number, dureeMs: number): boolean {
  const t = Date.now();
  if (compteurs.size > 5000) for (const [c, v] of compteurs) if (v.fin < t) compteurs.delete(c);
  const v = compteurs.get(cle);
  if (!v || v.fin < t) {
    compteurs.set(cle, { n: 1, fin: t + dureeMs });
    return true;
  }
  v.n += 1;
  return v.n <= max;
}

/** Empreinte d'une adresse, pour compter sans garder l'adresse. */
export const empreinte = (t: string) => createHash('sha256').update(t).digest('base64url').slice(0, 22);

const base = process.env.SCALEWAY_API_KEY || process.env.BREVO_API_KEY || randomBytes(32).toString('hex');
const secret = createHash('sha256').update('muse:jeton:' + base).digest();

const signature = (corps: string) => createHmac('sha256', secret).update(corps).digest();

/** Un jeton signé garde l'essai chez l'autrice : le serveur ne stocke rien et sait que le contenu vient bien de lui. */
export function signer(donnees: object): string {
  const corps = Buffer.from(JSON.stringify({ ...donnees, t: Date.now() })).toString('base64url');
  return `${corps}.${signature(corps).toString('base64url')}`;
}

export function ouvrirJeton<T>(jeton: unknown, dureeMs: number): (T & { t: number }) | null {
  if (typeof jeton !== 'string') return null;
  const [corps, sig] = jeton.split('.');
  if (!corps || !sig) return null;
  const attendue = signature(corps);
  const recue = Buffer.from(sig, 'base64url');
  if (recue.length !== attendue.length || !timingSafeEqual(recue, attendue)) return null;
  const d = JSON.parse(Buffer.from(corps, 'base64url').toString('utf8'));
  return Date.now() - d.t <= dureeMs ? d : null;
}
