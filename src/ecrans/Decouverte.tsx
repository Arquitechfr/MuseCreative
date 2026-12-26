import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { appel } from '../api';
import { FORMATS, questionsPretes } from '../commun/muses';
import type { EssaiDecouverte } from '../commun/types';
import Idee, { enTexte } from '../composants/Idee';
import Interview from '../composants/Interview';
import Page from '../composants/Page';
import { essaiGarde } from '../session';
import Presentation from './Presentation';

function MesIdees({ essai, sortir }: { essai: EssaiDecouverte; sortir: () => void }) {
  const [choisie, setChoisie] = useState(0);
  const [copie, setCopie] = useState(-1);
  const [erreur, setErreur] = useState('');
  const { format, posts, reponses } = essai;
  const post = posts[choisie];
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(enTexte({ ...post, format }));
      setCopie(choisie);
      setErreur('');
    } catch {
      setErreur('Ton navigateur bloque la copie. Sélectionne le texte à la main.');
    }
  };
  return (
    <Page poussiere>
      <main className="contenu">
        <div className="titre-page">
          <h1 className="t1">Tes 3 {FORMATS[format].pluriel} sont prêtes</h1>
          <p className="sous-titre">Elles viennent de tes réponses, à toi de les raconter avec ta voix.</p>
        </div>
        <div className="deux-colonnes essai">
          <div className="liste"><section className="groupe"><div>
            {posts.map((p, i) => <button key={i} className="ligne-post" aria-pressed={i === choisie} onClick={() => setChoisie(i)}><span className="titre">{p.titre}</span></button>)}
          </div></section></div>
          <article className="article" aria-live="polite">
            <div className="article-tete">
              <div><p className="etiquette">{post.angle}</p><h2 className="t2" style={{ fontSize: 38 }}>{post.titre}</h2></div>
              <span className="petit">{FORMATS[format].complet}</span>
            </div>
            <Idee format={format} idee={post} />
            <button className="btn" onClick={() => void copier()}>{copie === choisie ? 'Idée copiée' : "Copier l'idée"}</button>
            {erreur && <p className="erreur" role="alert">{erreur}</p>}
            <div className="encart" style={{ padding: '20px 24px' }}>
              <h3 className="etiquette">Trouvée dans ta réponse</h3>
              <p className="courant" style={{ fontSize: 15, overflowWrap: 'anywhere' }}>{(reponses[post.reponse] || reponses[0]).texte}</p>
            </div>
          </article>
        </div>
        <section className="carte suite">
          <h2 className="t2 geant" style={{ fontSize: 'clamp(34px, 5vw, 60px)' }}>Garde tes idées avec un compte gratuit</h2>
          <p className="courant" style={{ maxWidth: '46ch' }}>Elles disparaissent quand tu fermes cet onglet. Avec un compte, tu les retrouves avec tes réponses, et ta muse revient chaque mois t'en trouver 5 nouvelles.</p>
          <Link to="/inscription" className="btn plein" style={{ maxWidth: 380, marginTop: 8 }}>Créer mon compte gratuit</Link>
          <button className="lien" onClick={sortir}>Revenir à l'accueil</button>
        </section>
      </main>
    </Page>
  );
}

/** Une interview, trois idées affichées tout de suite, sans compte ni email. */
export default function Decouverte() {
  const [commence, setCommence] = useState(false);
  // L'essai vit dans l'onglet : on le retrouve après un rechargement ou un retour depuis l'inscription.
  const [essai, setEssai] = useState(essaiGarde.contenu);
  useEffect(() => { window.scrollTo(0, 0); }, [commence, essai]);

  if (essai) return <MesIdees essai={essai} sortir={() => { setEssai(null); setCommence(false); }} />;
  if (!commence) return <Presentation commencer={() => setCommence(true)} />;
  return (
    <Interview
      nombre={3}
      sortir={() => setCommence(false)}
      avecGenre
      noteIA="L'IA ne lit que ce que tu écris ici."
      questions={(m, genre) => questionsPretes(m, genre)}
      terminer={async (format, reponses, genre) => {
        const { jeton, posts } = await appel<{ jeton: string; posts: EssaiDecouverte['posts'] }>('POST', '/decouverte', { genre, format, reponses });
        const e = { format, posts, reponses };
        essaiGarde.ecrire(jeton, e);
        setEssai(e);
      }}
    />
  );
}
