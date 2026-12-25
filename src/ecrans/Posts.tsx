import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { appel, message } from '../api';
import { CLES, CLES_FORMATS, FORMATS, MOMENTS, MUSES, PLANS } from '../commun/muses';
import { aujourdhui, jourMois } from '../commun/plan';
import type { CleMuse, Etat, Format, Post } from '../commun/types';
import { Choix } from '../composants/Champs';
import Idee from '../composants/Idee';
import Page from '../composants/Page';
import { useEspace } from '../session';

function Contenu({ post }: { post: Post }) {
  if (post.accroche) return <Idee format={post.format} idee={{ pourquoi: post.pourquoi || '', accroche: post.accroche, lignes: post.lignes, plans: post.plans }} />;
  // Les tout premiers posts, rédigés en entier.
  if (post.format === 'Carrousel') {
    return <div className="images">{post.lignes.map((l, i) => <div className="image" key={i}><p>{l}</p><span>{i + 1} / {post.lignes.length}</span></div>)}</div>;
  }
  if (post.format === 'Reel') {
    return <div className="plans">{post.lignes.map((l, i) => <div className="plan" key={i}><p className="filme"><strong>Plan {i + 1}</strong>{post.plans[i] || PLANS[i]}</p><p className="dit">{l}</p></div>)}</div>;
  }
  return <div className="post-texte">{post.lignes.map((l, i) => <p key={i}>{l}</p>)}</div>;
}

const enTexte = (p: Post) => (p.accroche
  ? [p.titre, p.pourquoi, `Accroche possible : ${p.accroche}`, ...p.lignes.map((l, i) => `${i + 1}. ${l}${p.format === 'Reel' ? ` (à filmer : ${p.plans[i] || PLANS[i]})` : ''}`)].join('\n')
  : p.lignes.join('\n'));

function Autrement({ post, ouvrir }: { post: Post; ouvrir: (id: string) => void }) {
  const { recharger } = useEspace();
  const [format, setFormat] = useState<Format>(post.format === 'Reel' ? 'Carrousel' : 'Reel');
  const [muse, setMuse] = useState<CleMuse>(post.muse);
  const [info, setInfo] = useState('');
  const [attente, setAttente] = useState(false);
  const creer = async () => {
    setAttente(true);
    setInfo(`${MUSES[muse].nom} prépare cette version.`);
    try {
      const r = await appel<{ existe?: string; cree?: string }>('POST', `/posts/${post.id}/decliner`, { format, muse });
      if (r.cree) await recharger();
      ouvrir((r.existe || r.cree)!);
    } catch (e) {
      setInfo(message(e));
      setAttente(false);
    }
  };
  return (
    <section className="carte autrement">
      <h3 className="t2" style={{ fontSize: 30 }}>La même idée, autrement</h3>
      <div className="champ"><p className="intitule">Le format</p><Choix nom="Format" valeur={format} changer={setFormat} options={CLES_FORMATS.map((f) => [f, FORMATS[f].un])} /></div>
      <div className="champ"><p className="intitule">La muse</p><Choix nom="Muse" valeur={muse} changer={setMuse} options={CLES.map((m) => [m, MUSES[m].nom])} /></div>
      <div className="actions"><button className="btn" disabled={attente} onClick={() => void creer()}>Créer cette version</button><p className="petit" aria-live="polite">{info}</p></div>
    </section>
  );
}

export default function Posts() {
  const { etat, setEtat } = useEspace();
  const aller = useNavigate();
  const [params, setParams] = useSearchParams();
  const [filtre, setFiltre] = useState(-1);
  const [livre, setLivre] = useState('');
  const [copie, setCopie] = useState('');
  const [erreur, setErreur] = useState('');
  const haut = useRef<HTMLElement>(null);

  const visibles = etat.posts.filter((p) => (filtre < 0 || p.moment === filtre) && (!livre || p.livre === livre));
  const post = visibles.find((p) => p.id === params.get('post')) || visibles[0];
  const neuf = params.get('neuf') as Format | null;
  useEffect(() => { setErreur(''); }, [post?.id]);

  const ouvrir = (id: string) => {
    const demande = etat.posts.find((p) => p.id === id);
    if (!demande || (filtre >= 0 && demande.moment !== filtre)) setFiltre(-1);
    setParams({ post: id }, { replace: true });
    if (window.innerWidth < 760) haut.current?.scrollIntoView({ block: 'start' });
  };
  const copier = async (p: Post) => {
    try {
      await navigator.clipboard.writeText(enTexte(p));
      setCopie(p.id);
    } catch {
      setErreur("Ton navigateur bloque la copie. Sélectionne le texte à la main.");
    }
  };
  const publier = async (p: Post) => {
    try {
      setEtat(await appel<Etat>('PUT', '/posts/' + p.id, { publie: !p.publie }));
    } catch (e) {
      setErreur(message(e));
    }
  };

  if (!etat.posts.length) {
    return (
      <Page onglets>
        <main className="contenu message">
          <h1 className="t1">Tes idées arrivent après ta première interview</h1>
          <p className="sous-titre">3 questions, 5 idées de posts.</p>
          <button className="btn moyen" onClick={() => aller('/interview')}>Commencer l'interview</button>
        </main>
      </Page>
    );
  }

  const groupes = [...new Set(etat.posts.map((p) => p.interview))].map((i) => ({ i, posts: etat.posts.filter((p) => p.interview === i) }));
  const ligne = (p: Post) => (
    <button key={p.id} className={etat.payante ? 'ligne-post haute' : 'ligne-post'} aria-pressed={p.id === post?.id} onClick={() => ouvrir(p.id)}>
      <span className="titre">{p.titre}</span>
      <span className="detail">{etat.payante ? `${FORMATS[p.format].un}, ${MUSES[p.muse].nom}${p.publie ? ', publiée' : ''}` : p.publie ? 'Publiée' : 'À publier'}</span>
    </button>
  );
  const source = post && (etat.reponses.find((r) => r.id === post.reponse)?.texte || post.source);

  return (
    <Page onglets>
      <main className="contenu" ref={haut}>
        <h1 className="t1 au-centre">{neuf && FORMATS[neuf] ? `Tes 5 ${FORMATS[neuf].pluriel} sont prêtes` : 'Tes idées'}</h1>
        {etat.payante && (
          <>
            {etat.livres.length > 1 && <Choix nom="Livre" className="choix centre" valeur={livre} changer={setLivre} options={[['', 'Tous mes livres'], ...etat.livres.map((l, i): [string, string] => [l.id, l.titre || `Livre ${i + 1}`])]} />}
            <Choix nom="Moment" className="choix centre" valeur={filtre} changer={setFiltre} options={[[-1, 'Toutes'], ...MOMENTS.map((m, i): [number, string] => [i, m])]} />
          </>
        )}
        {!post ? <p className="sous-titre">Aucune idée ici pour l'instant.</p> : (
          <div className="deux-colonnes">
            <div className="liste">
              {etat.payante ? <section className="groupe"><div>{visibles.map(ligne)}</div></section> : groupes.map((g) => (
                <section className="groupe" key={g.i}>
                  <h2>{g.posts[0].essai ? 'Ton essai du' : 'Interview du'} {jourMois(aujourdhui(g.posts[0].date))}</h2>
                  <div>{g.posts.map(ligne)}</div>
                </section>
              ))}
            </div>
            <article className="article">
              <div className="article-tete">
                <div>{post.angle && <p className="etiquette">{post.angle}</p>}<h2 className="t2" style={{ fontSize: 38 }}>{post.titre}</h2></div>
                <span className="petit">{FORMATS[post.format].complet}{etat.payante && `, ${MOMENTS[post.moment].toLowerCase()}`}</span>
              </div>
              <Contenu post={post} />
              <div className="rangee">
                <button className="btn" onClick={() => void copier(post)}>{copie === post.id ? 'Idée copiée' : "Copier l'idée"}</button>
                <button className="btn2" aria-pressed={post.publie} onClick={() => void publier(post)}>{post.publie ? 'Remettre à publier' : 'Marquer comme publiée'}</button>
              </div>
              {erreur && <p className="erreur" role="alert">{erreur}</p>}
              {etat.payante && <Autrement key={post.id} post={post} ouvrir={ouvrir} />}
              <div className="encart" style={{ padding: '20px 24px' }}>
                <h3 className="etiquette">Trouvée dans ta réponse</h3>
                <p className="courant" style={{ fontSize: 15, overflowWrap: 'anywhere' }}>{source}</p>
                <Link className="lien" to="/mes-reponses">Modifier mes réponses</Link>
              </div>
              {!etat.payante && <p className="petit">Envie de la même idée dans un autre format, ou avec une autre muse ? C'est possible avec l'offre payante. <Link to="/offre">Voir l'offre</Link></p>}
            </article>
          </div>
        )}
      </main>
    </Page>
  );
}
