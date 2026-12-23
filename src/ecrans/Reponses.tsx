import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { appel, message } from '../api';
import { MUSES, REPONSES_GRATUIT } from '../commun/muses';
import { aujourdhui, jourMois } from '../commun/plan';
import type { Etat, Reponse } from '../commun/types';
import Page from '../composants/Page';
import { useEspace } from '../session';

function Fiche({ r, choisir }: { r: Reponse; choisir: boolean }) {
  const { setEtat } = useEspace();
  const [edite, setEdite] = useState(false);
  const [texte, setTexte] = useState(r.texte);
  const [erreur, setErreur] = useState('');
  const faire = async (methode: 'PUT' | 'DELETE', corps?: object) => {
    setErreur('');
    try {
      setEtat(await appel<Etat>(methode, '/reponses/' + r.id, corps));
      setEdite(false);
    } catch (e) {
      setErreur(message(e));
    }
  };
  return (
    <section>
      <h2 className="t2">{r.question}</h2>
      <p className="petit" style={{ fontSize: 13 }}>{MUSES[r.muse].nom}, le {jourMois(aujourdhui(r.date))}{choisir && (r.relue ? ', relue par ta muse' : ', mise de côté')}</p>
      {edite ? (
        <>
          <textarea className="zone precision" aria-label={r.question} rows={5} maxLength={4000} value={texte} onChange={(e) => setTexte(e.target.value)} />
          <div className="actions">
            <button className="btn" onClick={() => (texte.trim() ? void faire('PUT', { texte }) : setErreur('Écris au moins une phrase, ou supprime cette réponse.'))}>Enregistrer</button>
            <button className="lien rouge" onClick={() => void faire('DELETE')}>Supprimer cette réponse</button>
          </div>
        </>
      ) : (
        <>
          <p className="courant">{r.texte}</p>
          <div className="actions">
            <button className="lien" aria-label={`Modifier la réponse à : ${r.question}`} onClick={() => { setTexte(r.texte); setEdite(true); }}>Modifier</button>
            {choisir && <button className="lien" onClick={() => void faire('PUT', { relue: !r.relue })}>{r.relue ? 'Mettre de côté' : 'La faire relire'}</button>}
          </div>
        </>
      )}
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </section>
  );
}

export default function Reponses() {
  const { etat } = useEspace();
  const aller = useNavigate();
  const n = etat.reponses.length, relues = etat.reponses.filter((r) => r.relue).length;
  const choisir = !etat.payante && n > REPONSES_GRATUIT;
  if (!n) {
    return (
      <Page onglets>
        <main className="contenu message">
          <h1 className="t1">Ta muse n'a encore rien noté</h1>
          <p className="sous-titre">Tes réponses seront gardées ici après ta première interview.</p>
          {(!etat.prochaine || etat.payante) && <button className="btn moyen" onClick={() => aller('/interview')}>Commencer l'interview</button>}
        </main>
      </Page>
    );
  }
  return (
    <Page onglets>
      <main className="contenu" style={{ maxWidth: 1000, paddingBottom: 80 }}>
        <div className="titre-page">
          <h1 className="t1">Tes réponses</h1>
          <p className="sous-titre">Ta muse les relit avant chaque interview. Étoffe-les quand une idée te vient.</p>
        </div>
        <div className="carnet">{etat.reponses.map((r) => <Fiche key={r.id} r={r} choisir={choisir} />)}</div>
        {etat.payante ? <p className="petit au-centre">{n} réponse{n > 1 ? 's gardées' : ' gardée'}. Avec ton offre, il n'y a pas de limite.</p> : (
          <div className="encart">
            <p style={{ fontSize: 15, fontWeight: 600 }}>{choisir ? `Ta muse relit ${relues} réponses sur ${REPONSES_GRATUIT}` : `${n} réponse${n > 1 ? 's gardées' : ' gardée'} sur ${REPONSES_GRATUIT}`}</p>
            <p className="courant" style={{ fontSize: 15 }}>{choisir ? "Tu choisis lesquelles. Celles que tu mets de côté restent ici, rien n'est effacé." : "Une fois à 12, tu choisis celles à remplacer. Rien n'est effacé sans ton accord."}</p>
            <Link className="lien" to="/offre">Garder plus de réponses</Link>
          </div>
        )}
      </main>
    </Page>
  );
}
