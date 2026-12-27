import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSession } from '../session';
import { startGoldDust, stopGoldDust } from './poussiere';

interface Props {
  children: ReactNode;
  /** Poussière d'or animée en fond. */
  poussiere?: boolean;
  onglets?: boolean;
  /** Sans bouton Connexion ni Compte, pendant une saisie. */
  sansCompte?: boolean;
  nomFond?: string;
  retour?: () => void;
}

function Poussiere() {
  const toile = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!toile.current) return;
    startGoldDust(toile.current);
    return stopGoldDust;
  }, []);
  return <canvas ref={toile} className="poussiere" aria-hidden="true" />;
}

export default function Page({ children, poussiere, onglets, sansCompte, nomFond, retour }: Props) {
  const { etat } = useSession();
  const { pathname } = useLocation();
  const liens = [['Accueil', '/mon-espace'], ['Mes idées', '/mes-posts'], ['Mes réponses', '/mes-reponses'], ...(etat?.payante ? [['Calendrier', '/calendrier']] : []), ['Mes livres', '/mes-livres']];
  return (
    <div className="page">
      {poussiere && <Poussiere />}
      {nomFond && <div className="nom-fond" aria-hidden="true">{nomFond}</div>}
      <header className="entete">
        <span>{retour && <button className="retour" onClick={retour}>Retour</button>}</span>
        <Link to="/" className="logo">Muse Créative</Link>
        {!sansCompte && etat !== undefined && (etat ? <Link to="/compte" className="pilule">Compte</Link> : <Link to="/connexion" className="pilule">Connexion</Link>)}
      </header>
      {onglets && (
        <nav className="onglets" aria-label="Mon espace">
          {liens.map(([nom, vers]) => <Link key={vers} to={vers} aria-current={pathname === vers ? 'page' : undefined}>{nom}</Link>)}
        </nav>
      )}
      {children}
      <footer className="pied">
        <div>
          <span>© {new Date().getFullYear()} Muse Créative</span>
          <nav aria-label="Liens légaux">
            <Link to="/mentions-legales">Mentions légales</Link>
            <Link to="/politique-de-confidentialite">Confidentialité</Link>
            <span>Un site <a href="https://fullmoonbook.fr/" target="_blank" rel="noopener">Full Moon Book</a></span>
          </nav>
        </div>
      </footer>
    </div>
  );
}
