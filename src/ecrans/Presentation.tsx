import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ANGLES, MUSES } from '../commun/muses';
import type { Angle } from '../commun/types';
import { Choix } from '../composants/Champs';
import Idee, { type ContenuIdee } from '../composants/Idee';
import Page from '../composants/Page';

// Livres inventés. Chaque idée ne s'appuie que sur la réponse affichée, comme le fait Muse.
const REPONSE = "Elle a écrit à son ex qu'elle l'aimait encore, et elle n'a jamais posté la lettre. Dix ans plus tard, il l'aide à déménager et il la trouve au fond d'un carton.";
const IDEES: Record<Angle, ContenuIdee & { titre: string }> = {
  Storytelling: {
    titre: 'La lettre jamais postée',
    pourquoi: "On sait ce qu'il ignore. Tes lectrices attendront le moment où il l'apprend.",
    accroche: "Elle lui a écrit qu'elle l'aimait encore. Il ne l'a jamais su.",
    lignes: ["La lettre, et ce qu'elle osait lui avouer.", 'Le moment où elle décide de ne pas la poster.', "Dix ans plus tard, le jour où il vient l'aider à déménager.", "Le carton. Arrête-toi juste avant qu'il lise."],
  },
  Conversation: {
    titre: "Tu l'aurais postée, toi ?",
    pourquoi: "Beaucoup ont un message qu'elles n'ont jamais envoyé. Elles auront quelque chose à te répondre.",
    accroche: 'Ton ex tombe sur la lettre que tu ne lui as jamais envoyée. Tu fais quoi ?',
    lignes: ["Pose la situation : une lettre d'amour cachée pendant dix ans.", 'Raconte ce que ton héroïne a choisi.', 'Dis ce que tu aurais fait à sa place.', 'Demande à tes lectrices : la poster, la brûler ou la garder ?'],
  },
  Polémique: {
    titre: 'Dix ans de silence, lâcheté ou courage ?',
    pourquoi: 'Tes lectrices vont prendre parti pour lui ou pour elle, et le défendre en commentaire.',
    accroche: "Elle lui a caché la vérité pendant dix ans. Je la défends quand même.",
    lignes: ["Ce qu'on peut lui reprocher : elle l'aimait et n'a rien dit.", 'Ce qui l\'excuse, selon toi.', "La scène du carton : il découvre seul ce qu'elle aurait dû lui dire.", 'Laisse tes lectrices trancher.'],
  },
};

const QUESTION_SCENE = 'Ton héroïne aurait dû partir en courant. Pourquoi elle reste ?';
const REPONSE_SCENE = 'Ils ont hérité du même restaurant, et le premier qui part perd sa part. Elle ne le supporte pas, mais elle refuse de lui laisser la cuisine de sa grand-mère.';
const IDEES_SCENE: [Angle, string][] = [['Storytelling', 'Le premier qui part a perdu'], ['Conversation', 'Tu partagerais ta cuisine avec ton pire ennemi ?'], ['Polémique', "Elle reste par orgueil, et elle a raison"]];

const ETAPES = [
  ['Choisis ton format et ta muse', "Carrousel, reel ou texte. Puis la Bestfriend, l'ennemie ou la neutre : chacune a sa façon de te questionner."],
  ['Raconte ton livre', 'Trois questions, une à la fois. Si ta réponse est courte, ta muse te relance. Tu peux aussi passer une question.'],
  ['Découvre tes idées', 'Tes réponses deviennent trois idées de posts, prêtes à être développées avec ta propre voix.'],
];

const GENERIQUE = ['Présente ton personnage principal.', 'Partage ta citation préférée.', 'Parle de ton trope préféré.', 'Montre ton inspiration pour ton univers.'];
const DEUX: { livre: string; dit: string; idees: [Angle, string][] }[] = [
  {
    livre: 'Une romance au bureau',
    dit: "Il s'est juré de ne plus jamais travailler avec quelqu'un qu'il aime. Au chapitre 1, on lui présente sa nouvelle associée.",
    idees: [['Storytelling', 'Le jour où sa règle entre dans son bureau'], ['Conversation', 'Tomber amoureuse au travail, tu oserais ?'], ['Polémique', "Il la repousse pour la protéger, ou pour se protéger ?"]],
  },
  {
    livre: 'Une romance de village',
    dit: "Elle revient vendre la maison de sa mère. Le seul notaire du coin est l'homme qu'elle a planté devant l'autel.",
    idees: [['Storytelling', 'Signer la vente devant son ex-fiancé'], ['Conversation', "Qui tu ne voudrais surtout pas recroiser dans ton village ?"], ['Polémique', "Partir le jour du mariage, ça se pardonne ?"]],
  },
];

const QUESTIONS: [string, React.ReactNode][] = [
  ["Est-ce que l'IA écrit à ma place ?", "Non. Elle ne rédige pas tes publications. Elle lit tes réponses, repère ce qui mérite d'être raconté et te propose un angle, une accroche possible et des points à développer. C'est toi qui écris, avec ta voix."],
  ['Les idées sont-elles vraiment personnalisées à mon roman ?', "Oui. Chaque idée part d'une de tes réponses, jamais d'une liste toute faite. Plus tu donnes de détails sur tes scènes et tes personnages, plus tes idées sont précises."],
  ['Puis-je utiliser les idées pour Instagram, TikTok ou Facebook ?', "Oui. Tu choisis ton format avant l'interview : un carrousel, un reel ou un texte. Tu publies ensuite où tu veux, y compris sur Threads. Muse ne publie rien à ta place."],
  ['Est-ce que je risque de spoiler mon livre ?', "Ta muse ne connaît que ce que tu lui dis pendant l'interview. Garde tes secrets pour toi et parle-lui des émotions, des relations et des scènes que tu peux montrer."],
  ['Est-ce que mon livre doit être terminé ?', "Non. Tu peux commencer pendant l'écriture, avant la sortie, ou une fois ton livre sorti."],
  ["Est-ce que Muse marche pour d'autres genres que la romance ?", "Muse est d'abord pensée pour la romance, et certaines questions parlent d'amour. Tu peux l'essayer avec un autre genre et passer celles qui ne te parlent pas."],
  ["C'est vraiment gratuit ?", "Oui. L'essai se fait sans compte : 3 questions, 3 idées de posts. Avec un compte gratuit, ta muse t'interroge ensuite une fois par mois et te trouve 5 idées. Une offre payante arrivera plus tard pour celles qui veulent aller plus loin."],
  ['Que deviennent mes réponses ?', <>Sans compte, elles servent à trouver tes idées et ne sont pas enregistrées. Avec un compte, elles sont gardées dans ton espace, où tu peux les modifier ou les supprimer. L'IA est hébergée en France. <Link to="/politique-de-confidentialite">Lire la politique de confidentialité</Link></>],
];

function Apercu() {
  const [angle, setAngle] = useState<Angle>('Storytelling');
  const idee = IDEES[angle];
  return (
    <section className="partie-accueil" aria-labelledby="apercu">
      <div className="titre-page">
        <h2 id="apercu" className="t1 section">Une réponse, une idée de post</h2>
        <p className="sous-titre">Une même réponse. Trois façons de raconter ton histoire.</p>
      </div>
      <div className="carte exemple">
        <div className="echange">
          <div><p className="etiquette">{MUSES.Amie.nom} demande</p><p className="t2 demande">C'est quoi la pire décision de ton héroïne ?</p></div>
          <div><p className="etiquette">L'autrice répond</p><p className="courant">{REPONSE}</p></div>
        </div>
        <div className="trouvaille">
          <Choix nom="Angle" className="choix centre" valeur={angle} changer={setAngle} options={ANGLES.map((a) => [a, a])} />
          <div className="resultat" key={angle} aria-live="polite">
            <h3 className="t2 angle">{idee.titre}</h3>
            <Idee format="Carrousel" idee={idee} />
          </div>
        </div>
        <p className="petit">Exemple inventé, pour un carrousel.</p>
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

  useEffect(() => {
    if (!zone.current || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLettres(REPONSE_SCENE.length);
      return;
    }
    const o = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      setJoue(true);
      o.disconnect();
    }, { threshold: .5 });
    o.observe(zone.current);
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    if (!joue) return;
    if (etape === 2) return setJoue(false);
    const t = setTimeout(() => setEtape(etape + 1), etape === 0 ? 3200 : 6000);
    return () => clearTimeout(t);
  }, [joue, etape]);

  useEffect(() => {
    if (etape !== 1 || !joue) return setLettres(REPONSE_SCENE.length);
    setLettres(0);
    const t = setInterval(() => setLettres((n) => Math.min(n + 2, REPONSE_SCENE.length)), 45);
    return () => clearInterval(t);
  }, [etape, joue]);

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
              <p className="t2 demande au-centre">{QUESTION_SCENE}</p>
              <p className="fausse-zone">{REPONSE_SCENE.slice(0, lettres)}{lettres < REPONSE_SCENE.length && <span className="curseur" />}</p>
            </div>
          )}
          {etape === 2 && <div className="plan-scene arrivent" key="2">{IDEES_SCENE.map(([a, t]) => <div className="trouvee" key={t}><span className="etiquette">{a}</span><span className="t2">{t}</span></div>)}</div>}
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
          <p className="promesse">Réponds à quelques questions sur ton roman et découvre des idées de publications personnalisées pour tes réseaux sociaux.</p>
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
            <div className="generique">
              <h3 className="t2">Deux autrices de romance contemporaine demandent des idées à un générateur classique</h3>
              <p className="courant">Il ne connaît que leur genre. Elles reçoivent toutes les deux la même liste.</p>
              <ul>{GENERIQUE.map((g) => <li key={g}>{g}</li>)}</ul>
            </div>
            <div className="avec-muse">
              <h3 className="t2">Avec Muse, elles racontent leur livre. Plus rien ne se ressemble.</h3>
              <div className="deux">
                {DEUX.map((d) => (
                  <div className="livre-exemple" key={d.livre}>
                    <h4 className="t2">{d.livre}</h4>
                    <div><p className="etiquette">Ce qu'elle a répondu</p><p className="courant">{d.dit}</p></div>
                    <ul aria-label="Ses idées">{d.idees.map(([a, t]) => <li key={t}><span className="etiquette">{a}</span>{t}</li>)}</ul>
                  </div>
                ))}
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
