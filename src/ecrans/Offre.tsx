import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { appel, message } from '../api';
import type { OffrePublique } from '../commun/types';
import Offres, { PAYANTE } from '../composants/Offres';
import Page from '../composants/Page';
import { useEspace, useSession } from '../session';

function useOffre() {
  const [offre, setOffre] = useState<OffrePublique | null>(null);
  useEffect(() => void appel<OffrePublique>('GET', '/offre').then(setOffre, () => setOffre({ ouverte: false, prix: '' })), []);
  return offre;
}

function Prevenir() {
  const { etat } = useSession();
  const [email, setEmail] = useState(etat?.email || '');
  const [fait, setFait] = useState(false);
  const [erreur, setErreur] = useState('');
  if (fait) return <p className="courant au-centre" role="status">C'est noté. Tu recevras un email à l'ouverture.</p>;
  return (
    <form noValidate style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={async (e) => {
      e.preventDefault();
      setErreur('');
      try {
        await appel('POST', '/attente', { email });
        setFait(true);
      } catch (err) {
        setErreur(message(err));
      }
    }}>
      <input className="zone" type="email" aria-label="Ton adresse email" autoComplete="email" placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <button className="btn">Me prévenir à l'ouverture</button>
    </form>
  );
}

export function Offre() {
  const { etat } = useSession();
  const aller = useNavigate();
  const offre = useOffre();
  const maison = etat ? '/mon-espace' : '/';
  return (
    <Page retour={() => aller(maison)}>
      <main className="contenu centre" style={{ paddingTop: 64 }}>
        <div className="titre-page">
          <h1 className="t1">Choisis comment avancer avec ta muse</h1>
          <p className="sous-titre">Tu peux commencer gratuitement et changer quand tu veux.</p>
        </div>
        <Offres prix={offre?.prix} actions={[
          !etat && <button className="btn2 plein" onClick={() => aller('/')}>Faire mon interview</button>,
          !etat ? <button className="btn2 plein" onClick={() => aller('/inscription')}>Créer mon compte gratuit</button> : !etat.payante && <p className="etiquette">Ton offre actuelle</p>,
          etat?.payante ? <p className="etiquette">Ton offre actuelle</p>
            : offre?.ouverte ? <button className="btn plein" onClick={() => aller(etat ? '/paiement' : '/inscription')}>Passer à Premium</button>
              : offre && <Prevenir />,
        ]} />
        {etat && <button className="lien" onClick={() => aller(maison)}>Retourner dans mon espace</button>}
      </main>
    </Page>
  );
}

export function Paiement() {
  const { etat } = useEspace();
  const aller = useNavigate();
  const offre = useOffre();
  const [erreur, setErreur] = useState('');
  const [attente, setAttente] = useState(false);
  if (etat.payante || offre?.ouverte === false) return <Navigate to="/offre" replace />;
  const payer = async () => {
    setAttente(true);
    setErreur('');
    try {
      location.href = (await appel<{ url: string }>('POST', '/paiement')).url;
    } catch (e) {
      setErreur(message(e));
      setAttente(false);
    }
  };
  return (
    <Page retour={() => aller('/offre')}>
      <main className="contenu centre" style={{ paddingTop: 56, gap: 36 }}>
        <div className="titre-page">
          <h1 className="t1">Passe de l'inspiration à la stratégie</h1>
          <p className="sous-titre">Tout ce que tu as déjà écrit est gardé.</p>
        </div>
        <section className="carte livre">
          <ul className="avantages">{PAYANTE.map((a) => <li key={a}>{a}</li>)}</ul>
          <p className="prix">{offre?.prix}</p>
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          <button className="btn moyen" disabled={attente || !offre} onClick={() => void payer()}>{attente ? 'Un instant' : 'Continuer vers le paiement'}</button>
          <p className="petit au-centre">Le paiement se fait chez Stripe. Muse ne voit jamais ta carte.</p>
        </section>
      </main>
    </Page>
  );
}
