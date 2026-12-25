import { BrevoClient } from '@getbrevo/brevo';
import { FORMATS } from '../src/commun/muses';
import type { Format, Post } from '../src/commun/types';
import { enProduction } from './depot';

export const SITE = (process.env.SITE_URL || 'https://musecreative.fr').replace(/\/$/, '');
export const CONTACT = () => process.env.FEEDBACK_EMAIL || 'contact@musecreative.fr';

interface Message { a: string; sujet: string; html: string; texte: string; repondreA?: string }

/** Hors production et sans clé Brevo, les emails sont gardés ici au lieu de partir. */
export const emailsNonEnvoyes: Message[] = [];

export const emailDisponible = () => !!process.env.BREVO_API_KEY || !enProduction;

export async function envoyer(m: Message): Promise<void> {
  if (!process.env.BREVO_API_KEY) {
    if (enProduction) throw new Error('BREVO_API_KEY manquante');
    emailsNonEnvoyes.push(m);
    console.log(`Email simulé : ${m.sujet}`);
    return;
  }
  await new BrevoClient({ apiKey: process.env.BREVO_API_KEY }).transactionalEmails.sendTransacEmail({
    subject: m.sujet,
    sender: { name: process.env.BREVO_SENDER_NAME || 'Muse Créative', email: process.env.BREVO_SENDER_EMAIL || 'contact@musecreative.fr' },
    to: [{ email: m.a }],
    replyTo: m.repondreA ? { email: m.repondreA } : undefined,
    htmlContent: m.html,
    textContent: m.texte,
  });
}

export const echapper = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type BlocPost = Pick<Post, 'titre' | 'format' | 'lignes' | 'plans' | 'angle' | 'pourquoi' | 'accroche'>;

const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
const SANS = "'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif";

function blocPost(p: BlocPost): string {
  const debut = p.accroche ? `<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#7A6035">${echapper(p.angle || '')}</p>` : '';
  const idee = p.accroche ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#5C5449">${echapper(p.pourquoi || '')}</p><p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#7A6035">Une accroche possible</p><p style="margin:0 0 16px;font-family:${SERIF};font-size:23px;line-height:1.25">${echapper(p.accroche)}</p><p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#7A6035">Ce que tu peux raconter</p>` : '';
  const corps = p.format === 'Texte' && !p.accroche
    ? p.lignes.map((l) => `<p style="margin:0 0 10px;font-size:16px;line-height:1.7">${echapper(l)}</p>`).join('')
    : `<ol style="margin:0;padding-left:22px;font-size:16px;line-height:1.75">${p.lignes.map((l, i) => `<li>${echapper(l)}${p.plans[i] ? `<br><span style="font-size:14px;color:#5C5449">À filmer : ${echapper(p.plans[i])}</span>` : ''}</li>`).join('')}</ol>`;
  return `<tr><td style="border-top:1px solid #E3D4BC;padding:22px 0 26px">${debut}<h2 style="margin:0 0 10px;font-family:${SERIF};font-weight:500;font-size:28px;line-height:1.1">${echapper(p.titre)}</h2>${idee}${corps}</td></tr>`;
}

interface Modele { titre: string; intro: string; posts?: BlocPost[]; suite: { titre: string; texte: string; bouton: string; lien: string }; pied: string }

function composer(o: Modele): { html: string; texte: string } {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${echapper(o.titre)}</title></head>
<body style="margin:0;background:#F3E7CE;color:#1A1715;font-family:${SANS}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3E7CE"><tr><td align="center" style="padding:28px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border-radius:16px"><tr><td style="padding:40px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding-bottom:28px;font-family:Cinzel,Georgia,serif;font-weight:600;font-size:17px;letter-spacing:3px">MUSE CRÉATIVE</td></tr>
<tr><td align="center" style="padding-bottom:28px"><h1 style="margin:0 0 10px;font-family:${SERIF};font-weight:300;font-size:44px;line-height:1">${echapper(o.titre)}</h1><p style="margin:0;font-family:Newsreader,Georgia,serif;font-size:18px;line-height:1.45;color:#5C5449">${echapper(o.intro)}</p></td></tr>
${(o.posts || []).map(blocPost).join('\n')}
<tr><td align="center" style="background:#FBF4E6;border-radius:14px;padding:30px 24px"><h2 style="margin:0 0 12px;font-family:${SERIF};font-weight:400;font-size:32px;line-height:1.05">${echapper(o.suite.titre)}</h2><p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3E372F">${echapper(o.suite.texte)}</p><a href="${o.suite.lien}" style="display:inline-block;padding:16px 28px;border-radius:10px;background:#1A1715;color:#FAF8F5;font-size:15px;font-weight:600;text-decoration:none">${echapper(o.suite.bouton)}</a></td></tr>
</table></td></tr></table>
<p style="max-width:600px;margin:20px auto 0;font-size:13px;line-height:1.6;color:#4F473C">${echapper(o.pied)}</p>
</td></tr></table></body></html>`;
  const posts = (o.posts || []).map((p) => `${p.titre}\n${p.accroche ? `${p.angle}\n${p.pourquoi}\nUne accroche possible : ${p.accroche}\nCe que tu peux raconter :\n` : ''}${p.lignes.map((l, i) => (p.format === 'Texte' && !p.accroche ? l : `${i + 1}. ${l}${p.plans[i] ? `\n   À filmer : ${p.plans[i]}` : ''}`)).join('\n')}`).join('\n\n');
  const texte = [o.titre, o.intro, posts, `${o.suite.titre}\n${o.suite.texte}\n${o.suite.lien}`, o.pied].filter(Boolean).join('\n\n');
  return { html, texte };
}

const EXPLICATION: Record<Format, string> = {
  Carrousel: 'Chaque numéro correspond à une image, que tu racontes avec tes mots.',
  Reel: 'Chaque numéro correspond à un plan, que tu racontes avec tes mots.',
  Texte: 'Chaque numéro correspond à une partie de ton texte, que tu écris avec tes mots.',
};

export function emailDecouverte(format: Format, posts: BlocPost[], rappel: boolean) {
  const nom = FORMATS[format].pluriel;
  return {
    sujet: `Tes 3 ${nom} sont là`,
    ...composer({
      titre: `Voilà tes 3 ${nom}`, intro: EXPLICATION[format], posts,
      suite: { titre: 'Continue avec un compte gratuit', texte: "Ta muse t'interroge chaque mois et te trouve 5 nouvelles idées.", bouton: 'Créer mon compte gratuit', lien: `${SITE}/inscription` },
      pied: `Tu reçois cet email parce que tu as demandé tes idées sur musecreative.fr. ${rappel ? "Ton adresse sera effacée au bout d'une semaine, après un seul rappel." : "Muse n'a pas gardé ton adresse."}`,
    }),
  };
}

export function emailRappel() {
  return {
    sujet: 'Ta muse a encore des questions',
    ...composer({
      titre: 'Ta muse a encore des questions', intro: 'Tu avais demandé un rappel, le voici. Il n\'y en aura pas d\'autre.',
      suite: { titre: 'Continue avec un compte gratuit', texte: "Ta muse t'interroge chaque mois et te trouve 5 nouvelles idées.", bouton: 'Créer mon compte gratuit', lien: `${SITE}/inscription` },
      pied: "Tu reçois cet email parce que tu as accepté un rappel sur musecreative.fr. Ton adresse vient d'être effacée.",
    }),
  };
}

export function emailQuestions() {
  return {
    sujet: 'Ta muse a 3 questions pour toi',
    ...composer({
      titre: 'Ta muse est revenue', intro: 'Elle a relu tes réponses et part de là.',
      suite: { titre: 'Elle a 3 questions pour toi', texte: 'Réponds quand tu veux. Tu repars avec 5 idées de posts.', bouton: "Commencer l'interview", lien: `${SITE}/mon-espace` },
      pied: "Tu reçois cet email parce que tu as demandé à être prévenue. Tu peux l'arrêter dans ton compte.",
    }),
  };
}

export function emailSemaine(periode: string, posts: BlocPost[]) {
  return {
    sujet: posts.length > 1 ? `Tes ${posts.length} idées de la semaine` : 'Ton idée de la semaine',
    ...composer({
      titre: 'Ta semaine est prête', intro: `${periode} À toi de les raconter avec ta voix.`, posts,
      suite: { titre: "Envie d'une autre idée ?", texte: 'Ouvre ton calendrier pour la remplacer ou la décliner autrement.', bouton: 'Ouvrir mon calendrier', lien: `${SITE}/calendrier` },
      pied: 'Tu reçois cet email parce que tu as activé la semaine prête. Tu peux la couper dans ton compte.',
    }),
  };
}
