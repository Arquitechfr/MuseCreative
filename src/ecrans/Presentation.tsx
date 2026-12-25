import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CLES, MUSES } from '../commun/muses';
import type { CleMuse } from '../commun/types';
import { Choix } from '../composants/Champs';
import Page from '../composants/Page';

// Livres inventés. Chaque post ne contient que ce que dit la réponse, comme le fait Muse.
const EXEMPLES: Record<CleMuse, { question: string; reponse: string; angle: string; post: string[] }> = {
  Amie: {
    question: "C'est quoi la pire décision de ton héroïne ?",
    reponse: "Elle a écrit à son ex qu'elle l'aimait encore, et elle n'a jamais posté la lettre. Dix ans plus tard, il l'aide à déménager et il la trouve au fond d'un carton.",
    angle: 'La lettre jamais postée',
    post: ["Elle lui a écrit qu'elle l'aimait encore.", "Elle n'a jamais posté la lettre.", "Dix ans plus tard, il l'aide à déménager.", 'Devine ce qu\'il trouve au fond d\'un carton.'],
  },
  Ennemie: {
    question: 'Ton héroïne aurait dû partir en courant. Pourquoi elle reste ?',
    reponse: 'Ils ont hérité du même restaurant, et le premier qui part perd sa part. Elle ne le supporte pas, mais elle refuse de lui laisser la cuisine de sa grand-mère.',
    angle: 'Le premier qui part a perdu',
    post: ['Ils ont hérité du même restaurant.', 'Le premier qui part perd sa part.', 'Elle ne le supporte pas.', "Mais c'est la cuisine de sa grand-mère."],
  },
  Neutre: {
    question: "Quelle promesse ton personnage s'est-il faite avant le début de l'histoire ?",
    reponse: "Ne plus jamais travailler avec quelqu'un qu'il aime. La dernière fois, il a perdu son équipe et son meilleur ami. Au chapitre 1, on lui présente sa nouvelle associée.",
    angle: 'Sa seule règle',
    post: ["Ne plus jamais travailler avec quelqu'un qu'il aime.", 'La dernière fois, il a perdu son équipe.', 'Et son meilleur ami.', 'On vient de lui présenter sa nouvelle associée.'],
  },
};

const ETAPES = [
  ['Choisis ton format et ta muse', 'Carrousel, reel ou texte. Puis la Bestfriend, l\'ennemie ou la neutre : chacune a sa façon de te questionner.'],
  ['Raconte ton livre', 'Trois questions, une à la fois. Si ta réponse est courte, ta muse te relance. Tu peux aussi passer une question.'],
  ['Découvre tes idées', 'Tes réponses deviennent trois idées de posts, envoyées par email.'],
];

const GENERIQUE = ['Présente ton personnage principal.', 'Partage ta citation préférée.', 'Parle de ton trope préféré.', 'Montre ton inspiration pour ton univers.'];
const DEUX = [
  { livre: 'Deux anciens amoureux se retrouvent', idees: ['La lettre jamais postée', 'Dix ans de silence dans un carton', "Ce qu'il aurait fait s'il l'avait lue à temps"] },
  { livre: 'Deux héritiers se détestent', idees: ['Le premier qui part a perdu', "La cuisine qu'elle ne lui laissera pas", 'Une seule clé pour deux ennemis'] },
];

const QUESTIONS: [string, React.ReactNode][] = [
  ["Est-ce que l'IA écrit à ma place ?", "Elle met en forme ce que tu racontes, avec pour consigne de ne rien inventer sur ton histoire. Tu reçois une base : à toi de la garder, de la reformuler ou d'en tirer autre chose. Ton roman, lui, reste entièrement de ta main."],
  ['Est-ce que je risque de spoiler mon livre ?', "Ta muse ne connaît que ce que tu lui dis pendant l'interview. Garde tes secrets pour toi et parle-lui des émotions, des relations et des scènes que tu peux montrer."],
  ['Est-ce que mon livre doit être terminé ?', "Non. Tu peux commencer pendant l'écriture, avant la sortie, ou une fois ton livre sorti."],
  ["Est-ce que Muse marche pour d'autres genres que la romance ?", "Muse est d'abord pensée pour la romance, et certaines questions parlent d'amour. Tu peux l'essayer avec un autre genre et passer celles qui ne te parlent pas."],
  ["C'est vraiment gratuit ?", "Oui. L'essai se fait sans compte : 3 questions, 3 idées de posts. Avec un compte gratuit, ta muse t'interroge ensuite une fois par mois et t'écrit 5 posts. Une offre payante arrivera plus tard pour celles qui veulent aller plus loin."],
  ['Que deviennent mes réponses ?', <>Sans compte, elles servent à écrire tes posts et ne sont pas enregistrées. Avec un compte, elles sont gardées dans ton espace, où tu peux les modifier ou les supprimer. L'IA est hébergée en France. <Link to="/politique-de-confidentialite">Lire la politique de confidentialité</Link></>],
];

function Images({ post, anime }: { post: string[]; anime?: boolean }) {
  return <div className={anime ? 'images arrivent' : 'images'}>{post.map((l, i) => <div className="image" key={l}><p>{l}</p><span>{i + 1} / {post.length}</span></div>)}</div>;
}

function Apercu() {
  const [muse, setMuse] = useState<CleMuse>('Amie');
  const e = EXEMPLES[muse];
  return (
    <section className="partie-accueil" aria-labelledby="apercu">
      <div className="titre-page">
        <h2 id="apercu" className="t1 section">Une réponse, une idée de post</h2>
        <p className="sous-titre">Choisis une muse et regarde ce qu'elle fait d'une réponse.</p>
      </div>
      <Choix nom="Muse" className="choix centre" valeur={muse} changer={setMuse} options={CLES.map((m) => [m, MUSES[m].nom])} />
      <div className="carte exemple" key={muse} aria-live="polite">
        <div className="echange">
          <div><p className="etiquette">{MUSES[muse].nom} demande</p><p className="t2 demande">{e.question}</p></div>
          <div><p className="etiquette">L'autrice répond</p><p className="courant">{e.reponse}</p></div>
        </div>
        <div className="trouvaille">
          <div><p className="etiquette">L'angle trouvé</p><h3 className="t2 angle">{e.angle}</h3></div>
          <Images post={e.post} />
        </div>
        <p className="petit">Exemple inventé, au format carrousel.</p>
      </div>
    </section>
  );
}

/** Les trois étapes se jouent une fois quand on arrive dessus, puis s'arrêtent. Un clic sur une étape reprend la main. */
function Etapes() {
  const zone = useRef<HTMLDivElement>(null);
  const [etape, setEtape] = useState(0);
  const [joue, setJoue] = useState(false);
  const [lettres, setLettres] = useState(0);
  const e = EXEMPLES.Ennemie;

  useEffect(() => {
    if (!zone.current || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLettres(e.reponse.length);
      return;
    }
    const o = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      setJoue(true);
      o.disconnect();
    }, { threshold: .5 });
    o.observe(zone.current);
    return () => o.disconnect();
  }, [e.reponse.length]);

  useEffect(() => {
    if (!joue) return;
    if (etape === 2) return setJoue(false);
    const t = setTimeout(() => setEtape(etape + 1), etape === 0 ? 3200 : 6000);
    return () => clearTimeout(t);
  }, [joue, etape]);

  useEffect(() => {
    if (etape !== 1 || !joue) return setLettres(e.reponse.length);
    setLettres(0);
    const t = setInterval(() => setLettres((n) => Math.min(n + 2, e.reponse.length)), 45);
    return () => clearInterval(t);
  }, [etape, joue, e.reponse.length]);

  return (
    <section className="partie-accueil" aria-labelledby="etapes">
      <div className="titre-page">
        <h2 id="etapes" className="t1 section">Comment ça marche</h2>
      </div>
      <div className="deroule" ref={zone}>
        <ol className="etapes">
          {ETAPES.map(([titre, texte], i) => (
            <li key={titre}>
              <button aria-pressed={etape === i} onClick={() => { setJoue(false); setEtape(i); }}>
                <span className="numero" aria-hidden="true">{i + 1}</span>
                <span><strong className="t2">{titre}</strong><span className="courant">{texte}</span></span>
              </button>
            </li>
          ))}
        </ol>
        <div className="carte scene" aria-hidden="true">
          {etape === 0 && (
            <div className="plan-scene" key="0">
              <div className="fausses"><span className="prise">Des carrousels</span><span>Des reels</span><span>Du texte</span></div>
              <div className="fausses muses"><span>La Bestfriend</span><span className="prise tard">L'ennemie</span><span>La neutre</span></div>
            </div>
          )}
          {etape === 1 && (
            <div className="plan-scene" key="1">
              <p className="t2 demande au-centre">{e.question}</p>
              <p className="fausse-zone">{e.reponse.slice(0, lettres)}{lettres < e.reponse.length && <span className="curseur" />}</p>
            </div>
          )}
          {etape === 2 && <div className="plan-scene" key="2"><p className="t2 angle au-centre">{e.angle}</p><Images post={e.post} anime /></div>}
        </div>
      </div>
    </section>
  );
}

export default function Presentation({ commencer }: { commencer: () => void }) {
  const bouton = <button className="btn moyen appel" onClick={commencer}>Trouver mes prochaines idées de posts</button>;
  return (
    <Page poussiere>
      <main className="presentation">
        <section className="bienvenue">
          <p className="accroche">Ton prochain post se cache peut-être déjà dans ton roman.</p>
          <h1 className="t1 accueil">Invoque ta muse</h1>
          <p className="promesse">Réponds à quelques questions sur ton livre et découvre des idées de contenus personnalisées pour parler de ton histoire sur les réseaux sociaux.</p>
          {bouton}
          <p className="petit">Gratuit et sans inscription.</p>
        </section>

        <Apercu />
        <Etapes />

        <section className="partie-accueil" aria-labelledby="pourquoi">
          <div className="titre-page">
            <h2 id="pourquoi" className="t1 section">Ton histoire mérite mieux que des idées toutes faites</h2>
            <p className="sous-titre">Tu n'as pas écrit un roman comme les autres. Alors pourquoi ta communication devrait-elle ressembler à celle de tout le monde ?</p>
          </div>
          <div className="carte comparer">
            <p className="courant">Imagine deux autrices de romance contemporaine.</p>
            <div className="generique">
              <h3 className="t2">Un générateur classique leur propose la même chose</h3>
              <ul>{GENERIQUE.map((g) => <li key={g}>{g}</li>)}</ul>
            </div>
            <div className="avec-muse">
              <h3 className="t2">Avec Muse, chacune repart avec les siennes</h3>
              <div className="deux">
                {DEUX.map((d) => <div className="livre-exemple" key={d.livre}><p className="etiquette">{d.livre}</p><ul>{d.idees.map((i) => <li key={i}>{i}</li>)}</ul></div>)}
              </div>
            </div>
          </div>
          <div className="principes">
            <div><h3 className="t2">Pas de contenu générique</h3><p className="courant">Les propositions s'appuient sur les particularités de ton histoire, pas sur une simple liste de prompts pour auteurs.</p></div>
            <div><h3 className="t2">Ta voix reste la tienne</h3><p className="courant">Muse t'aide à trouver quoi raconter. C'est toujours toi qui choisis comment le raconter.</p></div>
            <div><h3 className="t2">Pas besoin de spoiler</h3><p className="courant">Explore les émotions, les thèmes et les relations de ton roman sans dévoiler les secrets de ton intrigue.</p></div>
          </div>
        </section>

        <section className="partie-accueil etroite" aria-labelledby="faq">
          <h2 id="faq" className="t1 section au-centre">Tes questions</h2>
          <div className="faq">
            {QUESTIONS.map(([q, r]) => <details key={q}><summary className="t2">{q}</summary><p className="courant">{r}</p></details>)}
          </div>
        </section>

        <section className="partie-accueil final">
          <h2 className="t1 section">Et si on trouvait ensemble tes prochaines idées de contenus ?</h2>
          {bouton}
          <p className="petit">Gratuit et sans inscription.</p>
        </section>
      </main>
    </Page>
  );
}
