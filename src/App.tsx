import { useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Page from './composants/Page';
import { Connexion, Inscription } from './ecrans/Acces';
import Calendrier from './ecrans/Calendrier';
import { AuRevoir, Compte, Depart } from './ecrans/Compte';
import Decouverte from './ecrans/Decouverte';
import { Accueil, MonInterview } from './ecrans/Espace';
import { Confidentialite, Mentions } from './ecrans/Legal';
import { MesLivres, PresenterLivre } from './ecrans/Livres';
import { Offre, Paiement } from './ecrans/Offre';
import Posts from './ecrans/Posts';
import Reponses from './ecrans/Reponses';
import { useSession } from './session';

function Patience() {
  const { erreur, recharger, sortir } = useSession();
  return (
    <Page doree sansCompte>
      <main className="contenu message" aria-live="polite">
        {erreur ? (
          <>
            <h1 className="t1">Ton espace ne s'ouvre pas</h1>
            <p className="sous-titre">{erreur}</p>
            <button className="btn moyen" onClick={() => void recharger()}>Réessayer</button>
            <button className="lien" onClick={() => void sortir()}>Me déconnecter</button>
          </>
        ) : <p className="sous-titre">Ton espace s'ouvre.</p>}
      </main>
    </Page>
  );
}

function Prive({ children, payante }: { children: ReactNode; payante?: boolean }) {
  const { etat } = useSession();
  if (etat === undefined) return <Patience />;
  if (!etat) return <Navigate to="/connexion" replace />;
  if (payante && !etat.payante) return <Navigate to="/offre" replace />;
  return children;
}

function Racine() {
  const { etat } = useSession();
  return etat ? <Navigate to="/mon-espace" replace /> : <Decouverte />;
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <Routes>
      <Route path="/" element={<Racine />} />
      <Route path="/inscription" element={<Inscription />} />
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/mon-livre" element={<Prive><PresenterLivre /></Prive>} />
      <Route path="/mon-espace" element={<Prive><Accueil /></Prive>} />
      <Route path="/interview" element={<Prive><MonInterview /></Prive>} />
      <Route path="/mes-posts" element={<Prive><Posts /></Prive>} />
      <Route path="/mes-reponses" element={<Prive><Reponses /></Prive>} />
      <Route path="/calendrier" element={<Prive payante><Calendrier /></Prive>} />
      <Route path="/mes-livres" element={<Prive payante><MesLivres /></Prive>} />
      <Route path="/offre" element={<Offre />} />
      <Route path="/paiement" element={<Prive><Paiement /></Prive>} />
      <Route path="/compte" element={<Prive><Compte /></Prive>} />
      <Route path="/partir" element={<Prive><Depart /></Prive>} />
      <Route path="/au-revoir" element={<AuRevoir />} />
      <Route path="/mentions-legales" element={<Mentions />} />
      <Route path="/politique-de-confidentialite" element={<Confidentialite />} />
      <Route path="/parametres" element={<Navigate to="/compte" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
