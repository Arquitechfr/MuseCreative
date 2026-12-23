import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { appel, message } from '../api';
import { jourMois } from '../commun/plan';
import type { Etat } from '../commun/types';
import Page from '../composants/Page';
import { useEspace } from '../session';
import { Bases, useFiche } from './Livres';

const RAISONS = ["J'ai eu ce qu'il me fallait", 'Les posts ne me ressemblent pas', "Je n'ai pas le temps", 'Autre chose'];

function MonLivre() {
  const { etat } = useEspace();
  const f = useFiche(etat.livres[0]);
  return (
    <form className="partie" onSubmit={(e) => { e.preventDefault(); void f.enregistrer(); }}>
      <h2 className="t2">Ton livre</h2>
      <Bases f={f} />
      {f.erreur && <p className="erreur" role="alert">{f.erreur}</p>}
      <button className="btn plein">{f.garde ? 'Enregistré' : 'Enregistrer'}</button>
    </form>
  );
}

export function Compte() {
  const { etat, setEtat, sortir } = useEspace();
  const aller = useNavigate();
  const [erreur, setErreur] = useState('');
  const [arret, setArret] = useState(false);
  const tenter = async (faire: () => Promise<void>) => {
    setErreur('');
    try {
      await faire();
    } catch (e) {
      setErreur(message(e));
    }
  };
  /** La case change tout de suite, et revient en arrière si l'enregistrement échoue. */
  const regler = (o: Partial<Etat>) => {
    setEtat({ ...etat, ...o });
    void tenter(async () => {
      try {
        setEtat(await appel<Etat>('PUT', '/moi', o));
      } catch (e) {
        setEtat(etat);
        throw e;
      }
    });
  };
  return (
    <Page onglets>
      <main className="contenu" style={{ maxWidth: 800, paddingBottom: 80 }}>
        <div className="titre-page">
          <h1 className="t1">Ton compte</h1>
          <p className="petit">{etat.email}</p>
        </div>
        {erreur && <p className="erreur au-centre" role="alert">{erreur}</p>}
        {!etat.payante && <MonLivre />}
        <section className="partie">
          <h2 className="t2">Tes emails</h2>
          {etat.payante
            ? <label className="case"><input type="checkbox" checked={etat.semaine} onChange={(e) => regler({ semaine: e.target.checked })} /><span><strong style={{ fontWeight: 600 }}>La semaine prête.</strong> Chaque lundi, reçois les posts prévus dans ton calendrier pour la semaine.</span></label>
            : <label className="case"><input type="checkbox" checked={etat.prevenir} onChange={(e) => regler({ prevenir: e.target.checked })} /><span>Préviens-moi quand ma muse a de nouvelles questions, une fois par mois.</span></label>}
        </section>
        <section className="partie" style={{ gap: 10 }}>
          <h2 className="t2">Ton offre</h2>
          {!etat.payante ? <><p className="courant">Tu as un compte gratuit : une interview et 5 posts par mois.</p><Link className="lien" to="/offre">Voir l'offre payante</Link></>
            : !etat.stripe ? <p className="courant">Tu testes l'offre payante, sans rien payer.</p> : (
              <>
                <p className="courant">{etat.finLe ? `Ton offre s'arrête le ${jourMois(etat.finLe)}. D'ici là, rien ne change.` : "Tu es à l'offre payante. Tes factures et ta carte sont chez Stripe."}</p>
                <button className="lien" onClick={() => void tenter(async () => { location.href = (await appel<{ url: string }>('POST', '/paiement/gerer')).url; })}>Gérer mon paiement</button>
              </>
            )}
        </section>
        <section className="partie" style={{ gap: 10 }}>
          <h2 className="t2">Partir</h2>
          {etat.abonnement && !etat.finLe && (
            <>
              <p className="courant">Si tu reviens au gratuit, tes posts et tes réponses restent là. Ta muse ne relira plus que 12 réponses, celles que tu choisis.</p>
              {arret ? (
                <div className="actions">
                  <p className="courant">Tu gardes l'offre payante jusqu'à la fin de la période déjà payée.</p>
                  <button className="btn2" onClick={() => void tenter(async () => { setEtat(await appel<Etat>('POST', '/paiement/arreter')); setArret(false); })}>Confirmer le retour au gratuit</button>
                  <button className="lien" onClick={() => setArret(false)}>Annuler</button>
                </div>
              ) : <button className="lien" onClick={() => setArret(true)}>Revenir au gratuit</button>}
            </>
          )}
          <button className="lien" onClick={() => void sortir().then(() => aller('/'))}>Me déconnecter</button>
          <p className="courant">Si tu supprimes ton compte, tes posts et tes réponses sont supprimés pour de bon.</p>
          <Link className="lien rouge" to="/partir">Supprimer mon compte</Link>
        </section>
      </main>
    </Page>
  );
}

export function Depart() {
  const { etat, sortir } = useEspace();
  const aller = useNavigate();
  const [raison, setRaison] = useState('');
  const [precision, setPrecision] = useState('');
  const [erreur, setErreur] = useState('');
  const [attente, setAttente] = useState(false);
  const partir = async () => {
    setAttente(true);
    setErreur('');
    try {
      await appel('DELETE', '/moi', { raison, precision });
      aller('/au-revoir', { replace: true });
      await sortir();
    } catch (e) {
      setErreur(message(e));
      setAttente(false);
    }
  };
  return (
    <Page doree sansCompte retour={() => aller('/compte')}>
      <main className="contenu formulaire">
        <section className="carte saisie">
          <h1 className="t1 carte-titre">Pourquoi tu pars ?</h1>
          <p className="sous-titre">Ta réponse nous aide à améliorer Muse. Tu peux aussi partir sans répondre.</p>
          <fieldset className="raisons" aria-label="Pourquoi tu pars">
            {RAISONS.map((r) => <label key={r}><input type="radio" name="raison" checked={raison === r} onChange={() => setRaison(r)} />{r}</label>)}
          </fieldset>
          <textarea className="zone" aria-label="Tu veux préciser" placeholder="Tu veux préciser ?" rows={3} maxLength={1500} value={precision} onChange={(e) => setPrecision(e.target.value)} />
          <p className="courant au-centre">Tes {etat.posts.length} posts et tes {etat.reponses.length} réponses seront effacés tout de suite{etat.abonnement ? ', et ton abonnement sera arrêté' : ''}. On ne pourra pas les récupérer.</p>
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          <div className="rangee">
            <button className="btn2" onClick={() => aller('/mon-espace')}>Rester</button>
            <button className="btn rouge double" disabled={attente} onClick={() => void partir()}>Supprimer mon compte</button>
          </div>
        </section>
      </main>
    </Page>
  );
}

export function AuRevoir() {
  return (
    <Page doree sansCompte>
      <main className="contenu message">
        <h1 className="t1">Ton compte est supprimé</h1>
        <p className="sous-titre">Tes posts et tes réponses aussi. Bonne route à ton livre.</p>
        <Link className="lien" to="/">Revenir à l'accueil</Link>
      </main>
    </Page>
  );
}
