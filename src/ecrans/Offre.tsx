import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { appel, message } from '../api';
import type { OffrePublique } from '../commun/types';
import Page from '../composants/Page';
import { useEspace, useSession } from '../session';

const COMPARAISON = [
  ['Interviews', 'Une par mois', 'Quand tu veux'],
  ['Muses', 'Une par interview', 'Les trois'],
  ['Réponses gardées', '12', 'Toutes'],
  ['Le même post, autrement', 'Non', 'Dans un autre format ou avec une autre muse'],
  ['Ton livre', 'Titre et genre', "Avec ton résumé, ton synopsis et ce qu'il ne faut jamais révéler"],
  ['Plan de lancement', 'Non', 'Un calendrier construit autour de ta date de sortie'],
  ['Semaine prête', 'Non', 'Tes posts par email chaque lundi'],
];
const AVANTAGES = [
  'Des interviews quand tu veux, avec une muse ou les trois ensemble.',
  'Toutes tes réponses gardées, sans limite.',
  'Chaque post décliné dans un autre format ou avec une autre muse.',
  'Un calendrier construit autour de ta date de sortie.',
  "Une muse qui connaît ton résumé, ton synopsis et ce qu'il ne faut jamais révéler.",
  'Tes posts de la semaine par email chaque lundi.',
];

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
    <Page doree retour={() => aller(maison)}>
      <main className="contenu centre" style={{ paddingTop: 64 }}>
        <div className="titre-page">
          <h1 className="t1">Ta muse, quand tu veux</h1>
          <p className="sous-titre">Ce qui change quand tu passes à l'offre payante.</p>
        </div>
        <section className="carte tableau">
          <table className="comparaison">
            <thead><tr><td /><th scope="col">Gratuit</th><th scope="col">Payant</th></tr></thead>
            <tbody>{COMPARAISON.map(([quoi, gratuit, payant]) => <tr key={quoi}><th scope="row">{quoi}</th><td>{gratuit}</td><td>{payant}</td></tr>)}</tbody>
          </table>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, minHeight: 190 }}>
            {etat?.payante ? <><p className="prix">C'est ton offre</p><button className="btn plein" style={{ maxWidth: 380 }} onClick={() => aller('/mon-espace')}>Retourner dans mon espace</button></>
              : offre?.ouverte ? (
                <>
                  <p className="prix" style={{ fontSize: 34 }}>{offre.prix}</p>
                  <button className="btn plein" style={{ maxWidth: 380 }} onClick={() => aller(etat ? '/paiement' : '/inscription')}>Passer à l'offre payante</button>
                  <button className="lien" onClick={() => aller(maison)}>Rester en gratuit</button>
                </>
              ) : offre && (
                <>
                  <p className="prix" style={{ fontSize: 34 }}>Elle ouvre bientôt</p>
                  <Prevenir />
                  <button className="lien" onClick={() => aller(maison)}>Rester en gratuit</button>
                </>
              )}
          </div>
        </section>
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
    <Page doree retour={() => aller('/offre')}>
      <main className="contenu centre" style={{ paddingTop: 56, gap: 36 }}>
        <div className="titre-page">
          <h1 className="t1">Ta muse, quand tu veux</h1>
          <p className="sous-titre">Tout ce que tu as déjà écrit est gardé.</p>
        </div>
        <section className="carte livre">
          <ul className="avantages">{AVANTAGES.map((a) => <li key={a}>{a}</li>)}</ul>
          <p className="prix">{offre?.prix}</p>
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          <button className="btn moyen" disabled={attente || !offre} onClick={() => void payer()}>{attente ? 'Un instant' : 'Continuer vers le paiement'}</button>
          <p className="petit au-centre">Le paiement se fait chez Stripe. Muse ne voit jamais ta carte.</p>
        </section>
      </main>
    </Page>
  );
}
