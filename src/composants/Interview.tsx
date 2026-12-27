import { useEffect, useState, type PointerEvent } from 'react';
import { Erreur, appel } from '../api';
import { CLES, CLES_FORMATS, FORMATS, MUSES } from '../commun/muses';
import { CLES_GENRES, GENRES } from '../commun/questions';
import type { ChoixMuse, Format, Genre, QuestionPosee, ReponseDonnee } from '../commun/types';
import Page from './Page';
import { emitGoldDust } from './poussiere';

type Ecran = 'format' | 'genre' | 'muse' | 'preparation' | 'question' | 'relance' | 'attente' | 'panne' | 'limite';

interface Props {
  nombre: number;
  trio?: boolean;
  noteIA: string;
  /** Sans compte, le genre du livre est demandé avant la muse. */
  avecGenre?: boolean;
  questions: (muse: ChoixMuse, genre: Genre, format: Format) => QuestionPosee[] | Promise<QuestionPosee[]>;
  terminer: (format: Format, reponses: ReponseDonnee[], genre: Genre) => Promise<void>;
  sortir?: () => void;
  versPosts?: () => void;
}

const VIDE = ['', '', ''];

/** La lueur dorée de l'arche suit la souris. */
const suivre = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};
const COURTE = 90;

export default function Interview(p: Props) {
  const [ecran, setEcran] = useState<Ecran>('format');
  const [format, setFormat] = useState<Format | null>(null);
  const [genre, setGenre] = useState<Genre | ''>('');
  const [muse, setMuse] = useState<ChoixMuse | null>(null);
  const [liste, setListe] = useState<QuestionPosee[]>([]);
  const [ordre, setOrdre] = useState([0, 1, 2]);
  const [passees, setPassees] = useState<number[]>([]);
  const [n, setN] = useState(0);
  const [reponses, setReponses] = useState(VIDE);
  const [precisions, setPrecisions] = useState(VIDE);
  const [erreur, setErreur] = useState('');
  /** Ce que la muse a décidé pour chaque réponse : une relance, ou rien à ajouter. */
  const [relances, setRelances] = useState(VIDE);
  const [lecture, setLecture] = useState(false);

  const aller = (e: Ecran, rang = n) => {
    setErreur('');
    setN(rang);
    setEcran(e);
  };
  useEffect(() => { window.scrollTo(0, 0); }, [ecran, n]);

  // Une réponse déjà écrite ne doit pas disparaître sur une fermeture involontaire.
  const enCours = reponses.some(Boolean);
  useEffect(() => {
    if (!enCours) return;
    const garder = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', garder);
    return () => window.removeEventListener('beforeunload', garder);
  }, [enCours]);

  const remplacer = (l: string[], t: string) => l.map((x, i) => (i === n ? t : x));
  const pluriel = FORMATS[format || 'Carrousel'].pluriel;
  const q = liste[ordre[n]];
  const nom = q ? MUSES[q.muse].seul : '';
  /** En trio, la question de remplacement vient de la même muse. */
  const suivanteLibre = liste.findIndex((x, i) => !ordre.includes(i) && !passees.includes(i) && (muse !== 'Toutes' || x.muse === q?.muse));

  const choisir = async (m: ChoixMuse) => {
    if (m === muse && liste.length) return aller('question', 0);
    setMuse(m);
    aller('preparation');
    try {
      const l = await p.questions(m, genre || 'romance', format || 'Carrousel');
      setListe(l);
      setOrdre([0, 1, 2]);
      setPassees([]);
      setReponses(VIDE);
      setPrecisions(VIDE);
      setRelances(VIDE);
      aller('question', 0);
    } catch (e) {
      setMuse(null);
      if (e instanceof Erreur && e.code === 'limite') return aller('limite');
      aller('muse');
      setErreur(e instanceof Erreur ? e.message : 'Ta muse ne répond pas. Réessaie dans un instant.');
    }
  };

  const ecrire = async (r = reponses, pr = precisions) => {
    aller('attente');
    try {
      await p.terminer(format || 'Carrousel', ordre.map((o, i) => ({ muse: liste[o].muse, question: liste[o].question, texte: `${r[i].trim()} ${pr[i].trim()}`.trim() })), genre || 'romance');
    } catch (e) {
      if (e instanceof Erreur && e.code === 'limite' && p.versPosts) return aller('limite');
      aller('panne');
      if (e instanceof Erreur && e.code !== 'panne') setErreur(e.message);
    }
  };
  const continuer = (pr = precisions) => (n < 2 ? aller('question', n + 1) : void ecrire(reponses, pr));

  const valider = async () => {
    if (lecture) return;
    const t = reponses[n].trim();
    if (!t) return setErreur(suivanteLibre >= 0 ? 'Écris au moins une phrase, ou passe cette question.' : 'Écris au moins une phrase.');
    setErreur('');
    setLecture(true);
    let relance = t.length < COURTE ? q.relance : '';
    // Une seule relance sur une réponse déjà développée : au-delà, l'interview deviendrait pesante.
    const dejaRelancee = t.length >= COURTE && relances.some((x, i) => i !== n && x);
    if (!dejaRelancee) try {
      const avant = ordre.slice(0, n).map((o, i) => ({ question: liste[o].question, texte: `${reponses[i]} ${precisions[i]}`.trim() }));
      const d = await appel<{ decide: boolean; relance?: string }>('POST', '/relance', { muse: q.muse, question: q.question, texte: t, avant, format, genre: genre || undefined });
      if (d.decide) relance = d.relance || '';
    } catch { /* La muse garde sa relance toute prête. */ }
    setLecture(false);
    if (relance) {
      setRelances(remplacer(relances, relance));
      return aller('relance');
    }
    setRelances(remplacer(relances, ''));
    const pr = remplacer(precisions, '');
    setPrecisions(pr);
    continuer(pr);
  };
  const passer = () => {
    setPassees([...passees, ordre[n]]);
    setOrdre(ordre.map((o, i) => (i === n ? suivanteLibre : o)));
    setReponses(remplacer(reponses, ''));
    setPrecisions(remplacer(precisions, ''));
    setErreur('');
  };

  const retour = () => {
    if (ecran === 'format') p.sortir?.();
    else if (ecran === 'genre') aller('format');
    else if (ecran === 'muse') aller(p.avecGenre ? 'genre' : 'format');
    else if (ecran === 'relance') aller('question');
    else if (ecran === 'question') n > 0 ? aller('question', n - 1) : aller('muse');
  };

  const etapes = p.avecGenre ? 3 : 2;
  /** La question suivante arrive dès qu'on a répondu, comme dans une conversation. */
  const choisirFormat = (f: Format) => {
    setFormat(f);
    setTimeout(() => aller(p.avecGenre ? 'genre' : 'muse'), 260);
  };
  const choisirGenre = (g: Genre) => {
    // Un autre genre demande d'autres questions.
    if (g !== genre) { setMuse(null); setListe([]); }
    setGenre(g);
    setTimeout(() => aller('muse'), 320);
  };

  if (ecran === 'format') {
    return (
      <Page poussiere retour={p.sortir && retour}>
        <main className="contenu reglage" key="format">
          <p className="etiquette">Étape 1 sur {etapes}</p>
          <h1 className="t2">Quel format veux‑tu publier ?</h1>
          <p className="petit"><strong>Le conseil de la fondatrice :</strong> un reel se transforme facilement en carrousel, et vice versa.</p>
          <div className="options">
            {CLES_FORMATS.map((f) => (
              <button key={f} aria-pressed={f === format} onClick={() => choisirFormat(f)}>
                <span className="t2">{FORMATS[f].nom}</span>
                <span className="petit">{FORMATS[f].detail}</span>
              </button>
            ))}
          </div>
        </main>
      </Page>
    );
  }

  if (ecran === 'genre') {
    return (
      <Page poussiere retour={retour}>
        <main className="contenu reglage" key="genre">
          <p className="etiquette">Étape 2 sur {etapes}</p>
          <h1 className="t2"><label htmlFor="genre">Quel est le genre de ton livre ?</label></h1>
          <p className="petit">Ta muse ne pose pas les mêmes questions à une dark romance et à une romantasy.</p>
          <select id="genre" className="zone" value={genre} onChange={(e) => choisirGenre(e.target.value as Genre)}>
            <option value="" disabled>Choisis dans la liste</option>
            {CLES_GENRES.map((g) => <option key={g} value={g}>{GENRES[g]}</option>)}
          </select>
          {genre && <button className="btn" onClick={() => aller('muse')}>Continuer</button>}
        </main>
      </Page>
    );
  }

  if (ecran === 'muse') {
    return (
      <Page poussiere retour={retour}>
        <main className="contenu centre choix-muse" key="muse">
          <div className="titre-page">
            <p className="etiquette">Étape {etapes} sur {etapes}</p>
            <h1 className="t2">Choisis ta muse</h1>
            <p className="petit">Elle te posera 3 questions et te trouvera {p.nombre} {pluriel}.</p>
          </div>
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          <div className="arches">
            {CLES.map((m) => (
              <button key={m} className="arche" onPointerMove={suivre} onClick={(e) => { emitGoldDust(e.clientX, e.clientY, 60, 3); void choisir(m); }}>
                <span className="nom">{MUSES[m].nom}</span>
                <span className="role">{MUSES[m].role}</span>
                <span className="btn">{MUSES[m].action}</span>
              </button>
            ))}
          </div>
          {p.trio && (
            <div className="trio">
              <div>
                <h2 className="t2">Les trois ensemble</h2>
                <p className="petit">Chaque muse te pose une question, avec son caractère.</p>
              </div>
              <button className="btn" onClick={() => void choisir('Toutes')}>Répondre aux trois</button>
            </div>
          )}
        </main>
      </Page>
    );
  }

  if (ecran === 'preparation' || ecran === 'attente') {
    const ecrit = ecran === 'attente';
    const qui = muse && muse !== 'Toutes' ? MUSES[muse].seul : '';
    return (
      <Page poussiere nomFond="La Muse">
        <main className="contenu message" aria-live="polite">
          <h1 className="t1 grand reflet">
            {ecrit ? (qui ? `${qui} cherche tes ${pluriel}` : `Tes trois muses cherchent tes ${pluriel}`) : qui ? `${qui} relit tes réponses` : 'Tes trois muses relisent tes réponses'}
          </h1>
          <p className="sous-titre">Encore quelques secondes.</p>
        </main>
      </Page>
    );
  }

  if (ecran === 'limite') {
    return (
      <Page>
        <main className="contenu message">
          <h1 className="t1">Ta muse se repose jusqu'à demain</h1>
          <p className="sous-titre">Vous avez beaucoup parlé aujourd'hui. Tout ce que tu as déjà gardé est dans ton espace.</p>
          {p.versPosts && <button className="btn moyen" onClick={p.versPosts}>Voir mes idées</button>}
          {reponses.some(Boolean) && <button className="lien" onClick={() => aller('question', 0)}>Relire mes réponses</button>}
        </main>
      </Page>
    );
  }

  if (ecran === 'panne') {
    return (
      <Page>
        <main className="contenu message" role="alert">
          <h1 className="t1">Tes {pluriel} n'ont pas pu être préparées</h1>
          <p className="sous-titre">{erreur || 'Le problème vient de notre côté.'} Tes réponses sont toujours là, tu n'as rien à réécrire.</p>
          <button className="btn moyen" onClick={() => void ecrire()}>Réessayer</button>
          <button className="lien" onClick={() => aller('question', 0)}>Relire mes réponses</button>
        </main>
      </Page>
    );
  }

  return (
    <Page retour={retour}>
      <main className="contenu" style={{ paddingTop: 36, paddingBottom: 56, maxWidth: 1232 }}>
        <section className="carte interview">
          <div className="nom-fond" aria-hidden="true">La Muse</div>
          <div className="qui">
            <span className="nom">{nom}</span>
            <span className="etiquette">Question {n + 1} sur 3</span>
            <span className="traits" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className={i <= n ? 'fait' : ''} />)}</span>
          </div>
          {ecran === 'question' ? (
            <>
              <h1 className="question">{q.question}</h1>
              <p className="sous-titre" style={{ fontSize: 17 }}>Plus ta réponse est détaillée, plus tes idées seront personnelles.</p>
              <textarea key={`q${n}`} className="zone reponse" aria-label="Ta réponse" readOnly={lecture} rows={5} maxLength={3000} placeholder="Écris comme tu parlerais à une amie." value={reponses[n]} onChange={(e) => { setReponses(remplacer(reponses, e.target.value)); setErreur(''); }} />
              {erreur && <p className="erreur" role="alert">{erreur}</p>}
              <button className="btn plein" onClick={() => void valider()} aria-busy={lecture}>{lecture ? 'Ta muse te lit' : n < 2 ? 'Question suivante' : 'Terminer'}</button>
              {suivanteLibre >= 0 && !lecture && <button className="lien" onClick={passer}>Passer cette question</button>}
            </>
          ) : (
            <>
              <div className="ta-reponse"><span className="etiquette">Ta réponse</span>{reponses[n]}</div>
              <h1 className="question">{relances[n]}</h1>
              <textarea key={`r${n}`} className="zone precision" aria-label="Ta précision" rows={4} maxLength={900} placeholder="Complète ta réponse, ou passe à la suite." value={precisions[n]} onChange={(e) => { setPrecisions(remplacer(precisions, e.target.value)); setErreur(''); }} />
              {erreur && <p className="erreur" role="alert">{erreur}</p>}
              <div className="rangee">
                <button className="btn2" onClick={() => { const pr = remplacer(precisions, ''); setPrecisions(pr); continuer(pr); }}>Continuer sans compléter</button>
                <button className="btn double" onClick={() => (precisions[n].trim() ? continuer() : setErreur('Écris ta précision, ou continue sans compléter.'))}>Compléter ma réponse</button>
              </div>
            </>
          )}
          <p className="note">{p.noteIA}</p>
        </section>
      </main>
    </Page>
  );
}
