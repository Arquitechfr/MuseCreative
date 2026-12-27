import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Choix } from '../composants/Champs';
import Offres from '../composants/Offres';
import Page from '../composants/Page';

// Livres inventés. Chaque idée ne s'appuie que sur la réponse affichée, comme le fait Muse.
const EXEMPLE = {
  question: "C'est quoi la pire décision prise dans ton livre ?",
  reponse: "Elle a écrit à son ex qu'elle l'aimait encore, et elle n'a jamais posté la lettre. Dix ans plus tard, il l'aide à déménager et il la trouve au fond d'un carton.",
  titre: 'La lettre jamais postée',
  accroche: "Elle lui a écrit qu'elle l'aimait encore, et il ne l'a jamais su.",
  pistes: ["Raconte la lettre et ce qu'elle osait enfin lui avouer.", 'Montre le moment où elle décide de ne pas la poster.', "Emmène tes lectrices dix ans plus tard, devant le carton qu'il ouvre."],
  realisation: "Ouvre sur l'enveloppe fermée et arrête-toi juste avant qu'il lise, pour laisser tes lectrices imaginer la suite.",
};

const QUESTION_SCENE = "Ils se plaisent et ils sont adultes. Qu'est-ce qui les empêche d'être ensemble ?";
const REPONSE_SCENE = 'Ils ont hérité du même restaurant, et le premier qui part perd sa part. Elle ne le supporte pas, mais elle refuse de lui laisser la cuisine de sa grand-mère.';
const IDEES_SCENE = ['Le premier qui part a perdu', 'La cuisine de sa grand-mère, et pourquoi elle y tient', 'Tu partagerais ta cuisine avec ton pire ennemi ?'];

const ETAPES: [string, React.ReactNode][] = [
  ['Choisis ton format et ton genre', 'Carrousel, reel ou texte, puis le genre de ton livre, pour que les questions lui correspondent.'],
  ['Choisis ta muse', <><b>La Bestfriend</b> plaisante et s'emballe pour tes personnages. <b>L'ennemie</b> ne te croit pas sur parole et te pousse à préciser. <b>La neutre</b> reste posée et va chercher le fond de ton histoire.</>],
  ['Raconte ton livre', "Trois questions, une à la fois. Si un détail mérite d'être creusé, ta muse te relance. Tu peux aussi passer une question."],
  ['Découvre tes idées', 'Tes réponses deviennent trois idées de posts, prêtes à être développées avec ta propre voix.'],
];

const GENERIQUE = ['Présente ton personnage principal.', 'Partage ta citation préférée.', 'Parle de ton trope préféré.'];
const DEUX = [
  {
    livre: 'Une romance au bureau',
    dit: "Il s'est juré de ne plus jamais travailler avec quelqu'un qu'il aime. Au chapitre 1, on lui présente sa nouvelle associée.",
    idees: ['Le jour où sa règle entre dans son bureau', 'Tomber amoureuse au travail, tu oserais ?', 'Il la repousse pour la protéger, ou pour se protéger ?'],
  },
  {
    livre: 'Une romance de village',
    dit: "Elle revient vendre la maison de sa mère. Le seul notaire du coin est l'homme qu'elle a planté devant l'autel.",
    idees: ['Signer la vente devant son ex-fiancé', 'Qui tu ne voudrais surtout pas recroiser ?', 'Partir le jour du mariage, ça se pardonne ?'],
  },
];

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Vrai dès que l'élément est arrivé à l'écran, et le reste ensuite. */
function useVu<T extends HTMLElement>(part = .4) {
  const ref = useRef<T>(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const o = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      setVu(true);
      o.disconnect();
    }, { threshold: part, rootMargin: '99999px 0px 0px 0px' });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [part]);
  return [ref, vu] as const;
}

const QUESTIONS: [string, React.ReactNode][] = [
  ["Est-ce que l'IA écrit à ma place ?", "Non. Elle ne rédige pas tes publications. Elle lit tes réponses, repère ce qui mérite d'être raconté et te propose un angle, une accroche possible et des points à développer. C'est toi qui écris, avec ta voix."],
  ['Les idées sont-elles vraiment personnalisées à mon roman ?', "Oui. Chaque idée part d'une de tes réponses, jamais d'une liste toute faite. Plus tu donnes de détails sur tes scènes et tes personnages, plus tes idées sont précises."],
  ['Puis-je utiliser les idées pour Instagram, TikTok ou Facebook ?', "Oui. Tu choisis ton format avant l'interview : un carrousel, un reel ou un texte. Tu publies ensuite où tu veux, y compris sur Threads. Muse ne publie rien à ta place."],
  ['Est-ce que je risque de spoiler mon livre ?', "Ta muse ne connaît que ce que tu lui dis pendant l'interview. Si tu lui confies un secret, écris simplement que tu ne veux pas le révéler : elle l'écarte de tes idées. Relis-les quand même avant de publier."],
  ['Est-ce que mon livre doit être terminé ?', "Non. Tu peux commencer pendant l'écriture, avant la sortie, ou une fois ton livre sorti."],
  ["Est-ce que Muse marche pour d'autres genres que la romance ?", "Oui, tu indiques ton genre avant l'interview. Muse est d'abord pensée pour la romance, avec des questions propres à la dark romance, à la romantasy, à l'historique ou au suspense. Elle en a aussi pour la fantasy, le thriller et le cosy mystery. Pour un autre genre, elle te pose des questions qui conviennent à tous les romans."],
  ["C'est vraiment gratuit ?", "Oui. L'essai se fait sans compte : 3 questions, et tes 3 idées s'affichent juste après. Avec un compte gratuit, ta muse t'interroge ensuite une fois par mois et te trouve 5 idées. L'offre Premium arrivera plus tard pour celles qui veulent organiser toute leur communication."],
  ['Que deviennent mes réponses ?', <>Sans compte, elles servent à trouver tes idées et ne sont pas enregistrées. Avec un compte, elles sont gardées dans ton espace, où tu peux les modifier ou les supprimer. L'IA est hébergée en France. <Link to="/politique-de-confidentialite">Lire la politique de confidentialité</Link></>],
];

/** La question, la réponse, puis l'idée : les vrais écrans de l'outil, l'un sous l'autre. */
function Apercu() {
  const [ref, vu] = useVu<HTMLDivElement>(.25);
  return (
    <section className="partie-accueil moyenne" aria-labelledby="apercu">
      <div className="titre-page">
        <p className="accroche">C'est quoi Muse Créative ?</p>
        <h2 id="apercu" className="t1 section">Une réponse = une idée de post</h2>
      </div>
      <div className="demonstration">
        <div className="carte interview">
          <div className="nom-fond" aria-hidden="true">La Muse</div>
          <div className="qui"><span className="nom">Bestfriend</span></div>
          <p className="question">{EXEMPLE.question}</p>
          <div className="fausse-zone"><span className="etiquette">L'autrice répond :</span>{EXEMPLE.reponse}</div>
        </div>
        <div className={vu ? 'passage vu' : 'passage'} ref={ref}><p>Ta muse cherche ton idée dans ta réponse</p></div>
        <div className={vu ? 'carte trouve vu' : 'carte trouve'}>
          <p className="etiquette">Ton idée de carrousel</p>
          <h3 className="t2 angle">{EXEMPLE.titre}</h3>
          <div className="accroche-idee"><p className="etiquette">Une accroche possible</p><p className="t2">{EXEMPLE.accroche}</p></div>
          <p className="etiquette">Ce que tu peux raconter</p>
          <ul className="vignettes">{EXEMPLE.pistes.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="etiquette">Une piste pour ton carrousel</p>
          <p className="courant">{EXEMPLE.realisation}</p>
        </div>
        <p className="petit au-centre">Ce livre est inventé pour l'exemple.</p>
      </div>
    </section>
  );
}

function Capture({ nom }: { nom: string }) {
  return (
    <picture>
      <source media="(max-width: 860px)" srcSet={`/captures/${nom}-telephone.webp`} width={780} height={1240} />
      <img src={`/captures/${nom}.webp`} width={1840} height={1400} alt="" loading="lazy" />
    </picture>
  );
}

/** Les étapes se jouent une fois quand on arrive dessus, puis s'arrêtent. Un clic sur une étape reprend la main. */
function Etapes() {
  const [zone, vu] = useVu<HTMLDivElement>(.5);
  const [etape, setEtape] = useState(0);
  const [joue, setJoue] = useState(false);
  const [lettres, setLettres] = useState(REPONSE_SCENE.length);

  useEffect(() => { if (vu && !calme()) setJoue(true); }, [vu]);
  useEffect(() => {
    if (!joue) return;
    if (etape === ETAPES.length - 1) return setJoue(false);
    const t = setTimeout(() => setEtape(etape + 1), [3500, 6500, 6000][etape]);
    return () => clearTimeout(t);
  }, [joue, etape]);
  useEffect(() => {
    if (etape !== 2 || !joue) return setLettres(REPONSE_SCENE.length);
    setLettres(0);
    const t = setInterval(() => setLettres((n) => Math.min(n + 2, REPONSE_SCENE.length)), 45);
    return () => clearInterval(t);
  }, [etape, joue]);

  return (
    <section className="partie-accueil" aria-labelledby="etapes">
      <h2 id="etapes" className="t1 section au-centre">Comment ça marche</h2>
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
        <div className={etape < 2 ? 'carte scene ecran' : 'carte scene'} aria-hidden="true">
          {etape < 2 && <div className="plan-scene" key={etape}><Capture nom={etape === 0 ? 'format' : 'muse'} /></div>}
          {etape === 2 && (
            <div className="plan-scene" key="2">
              <p className="t2 demande au-centre">{QUESTION_SCENE}</p>
              <p className="fausse-zone">{REPONSE_SCENE.slice(0, lettres)}{lettres < REPONSE_SCENE.length && <span className="curseur" />}</p>
            </div>
          )}
          {etape === 3 && <div className="plan-scene arrivent" key="3">{IDEES_SCENE.map((t) => <div className="trouvee" key={t}><span className="t2">{t}</span></div>)}</div>}
        </div>
      </div>
    </section>
  );
}

/** Les deux mêmes autrices, avec un générateur classique puis avec Muse. La bascule se fait seule une fois. */
function Comparaison() {
  const [ref, vu] = useVu<HTMLDivElement>(.6);
  const [avec, setAvec] = useState(0);
  const touche = useRef(false);
  useEffect(() => {
    if (!vu) return;
    const t = setTimeout(() => { if (!touche.current) setAvec(1); }, calme() ? 0 : 2800);
    return () => clearTimeout(t);
  }, [vu]);
  return (
    <div className="comparaison-livres" ref={ref}>
      <Choix nom="Comparer" className="choix centre" valeur={avec} changer={(v) => { touche.current = true; setAvec(v); }} options={[[0, 'Un générateur classique'], [1, 'Muse Créative']]} />
      <p className="courant au-centre" aria-live="polite">{avec ? 'Avec Muse Créative, elles racontent leur livre et plus rien ne se ressemble.' : 'Deux autrices indiquent leur genre, la romance contemporaine, et reçoivent la même liste.'}</p>
      <div className="deux">
        {DEUX.map((d) => (
          <div className={avec ? 'livre-exemple avec' : 'livre-exemple'} key={d.livre}>
            <h3 className="t2">{d.livre}</h3>
            <p className="petit">{avec ? d.dit : 'Genre : romance contemporaine'}</p>
            <ul key={avec}>{(avec ? d.idees : GENERIQUE).map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  );
}

const PRINCIPES = [
  ['Pas de contenu générique', "Les propositions s'appuient sur les particularités de ton histoire, pas sur une simple liste de prompts pour auteurs."],
  ['Ta voix reste la tienne', "Muse t'aide à trouver quoi raconter, et c'est toujours toi qui choisis comment le raconter."],
  ['Pas besoin de spoiler', 'Explore les émotions, les thèmes et les relations de ton roman sans dévoiler les secrets de ton intrigue.'],
];

/** L'écran se fige et les trois principes se succèdent au défilement. */
function Principes() {
  const ref = useRef<HTMLElement>(null);
  const [actif, setActif] = useState(0);
  useEffect(() => {
    let image = 0;
    const suivre = () => {
      cancelAnimationFrame(image);
      image = requestAnimationFrame(() => {
        const r = ref.current?.getBoundingClientRect();
        if (r) setActif(Math.min(PRINCIPES.length - 1, Math.max(0, Math.floor((-r.top / (r.height - innerHeight)) * PRINCIPES.length))));
      });
    };
    suivre();
    addEventListener('scroll', suivre, { passive: true });
    addEventListener('resize', suivre);
    return () => {
      cancelAnimationFrame(image);
      removeEventListener('scroll', suivre);
      removeEventListener('resize', suivre);
    };
  }, []);
  return (
    <section className="principes" ref={ref} aria-label="Ce que Muse Créative te promet">
      <div className="fige">
        {PRINCIPES.map(([titre, texte], i) => (
          <div key={titre} className={i === actif ? 'principe actif' : i < actif ? 'principe passe' : 'principe'}>
            <h3 className="t1">{titre}</h3>
            <p className="sous-titre">{texte}</p>
          </div>
        ))}
        <div className="avancee" aria-hidden="true">{PRINCIPES.map(([t], i) => <span key={t} className={i <= actif ? 'fait' : ''} />)}</div>
      </div>
    </section>
  );
}

export default function Presentation({ commencer }: { commencer: () => void }) {
  const bouton = <button className="btn moyen appel" onClick={commencer}>Invoque ta muse</button>;
  return (
    <Page poussiere>
      <main className="presentation">
        <section className="bienvenue">
          <p className="accroche">Ton prochain post se cache déjà dans ton roman.</p>
          <h1 className="t1 accueil" data-texte="Invoque ta muse">Invoque ta muse</h1>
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
          <Comparaison />
        </section>

        <Principes />

        <section className="partie-accueil" aria-labelledby="offres">
          <h2 id="offres" className="t1 section au-centre">Choisis comment avancer avec ta muse</h2>
          <Offres actions={[
            <button key="d" className="btn plein" onClick={commencer}>Invoque ta muse</button>,
            <Link key="g" className="btn2 plein" to="/inscription">Créer mon compte gratuit</Link>,
            <Link key="p" className="btn2 plein" to="/offre">Me prévenir de l'ouverture</Link>,
          ]} />
        </section>

        <section className="partie-accueil etroite" aria-labelledby="faq">
          <h2 id="faq" className="t1 section au-centre">Foire aux questions</h2>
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
