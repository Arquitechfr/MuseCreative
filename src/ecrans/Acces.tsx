import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Erreur } from '../api';
import { Champ } from '../composants/Champs';
import Page from '../composants/Page';
import { essaiGarde, useSession } from '../session';

function expliquer(e: any): string {
  if (e instanceof Erreur) return e.message;
  switch (e?.code) {
    case 'auth/email-already-in-use': return 'Cette adresse a déjà un compte. Connecte-toi.';
    case 'auth/invalid-email': return 'Cette adresse est incomplète. Exemple : ton@email.fr';
    case 'auth/weak-password': return 'Ton mot de passe doit faire au moins 8 caractères.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential': return "L'adresse ou le mot de passe ne correspond pas.";
    case 'auth/too-many-requests': return 'Trop d\'essais. Attends quelques minutes, puis réessaie.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request': return '';
    case 'auth/popup-blocked': return 'Ton navigateur a bloqué la fenêtre Google. Autorise-la, puis réessaie.';
    case 'auth/network-request-failed': return 'Pas de connexion. Vérifie ton internet, puis réessaie.';
    default: return "La connexion n'a pas marché. Réessaie dans un instant.";
  }
}

function useSaisie() {
  const [erreur, setErreur] = useState('');
  const [attente, setAttente] = useState(false);
  const tenter = async (faire: () => Promise<void>) => {
    setErreur('');
    setAttente(true);
    try {
      await faire();
    } catch (e) {
      setErreur(expliquer(e));
    }
    setAttente(false);
  };
  return { erreur, setErreur, attente, tenter };
}

/** Un compte neuf présente son livre, les autres retrouvent leur espace. */
function Suite() {
  const { etat } = useSession();
  const neuf = etat && !etat.livres[0]?.titre && !etat.livres[0]?.genre && etat.prochaine === 0 && etat.posts.every((p) => p.essai);
  return <Navigate to={neuf ? '/mon-livre' : '/mon-espace'} replace />;
}

export function Inscription() {
  const { etat, inscrire, google } = useSession();
  const [prenom, setPrenom] = useState('');
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const { erreur, setErreur, attente, tenter } = useSaisie();
  if (etat) return <Suite />;
  const essai = !!essaiGarde.lire();
  const creer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prenom.trim()) return setErreur('Écris ton prénom ou ton nom de plume.');
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return setErreur('Cette adresse est incomplète. Exemple : ton@email.fr');
    if (mdp.length < 8) return setErreur('Ton mot de passe doit faire au moins 8 caractères.');
    void tenter(() => inscrire(prenom.trim(), email.trim(), mdp));
  };
  return (
    <Page doree>
      <main className="contenu formulaire">
        <form className="carte saisie" onSubmit={creer} noValidate>
          <h1 className="t1 carte-titre">Crée ton compte gratuit</h1>
          <p className="sous-titre">{essai ? "Tes 3 posts et tes réponses t'y attendent." : "Ta muse t'interroge chaque mois et t'écrit 5 posts."}</p>
          <button type="button" className="btn2 plein" disabled={attente} onClick={() => void tenter(google)}>Continuer avec Google</button>
          <p className="petit">ou avec ton adresse email</p>
          <Champ id="prenom" label="Ton prénom ou ton nom de plume" value={prenom} changer={setPrenom} autoComplete="given-name" placeholder="Jesy" maxLength={60} />
          <Champ id="mail" label="Ton adresse email" type="email" value={email} changer={setEmail} autoComplete="email" placeholder="ton@email.fr" />
          <Champ id="mdp" label="Ton mot de passe" type="password" value={mdp} changer={setMdp} autoComplete="new-password" placeholder="8 caractères minimum" />
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          <button className="btn plein" disabled={attente}>{attente ? 'Un instant' : 'Créer mon compte'}</button>
          <p className="note">Avec un compte, Muse garde tes réponses pour que ta muse ne se répète pas. Tu peux les modifier ou les supprimer quand tu veux. <Link to="/politique-de-confidentialite">Politique de confidentialité</Link></p>
          <Link className="lien" to="/connexion">J'ai déjà un compte</Link>
        </form>
      </main>
    </Page>
  );
}

export function Connexion() {
  const { etat, connecter, google, oublie } = useSession();
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [envoye, setEnvoye] = useState(false);
  const { erreur, setErreur, attente, tenter } = useSaisie();
  if (etat) return <Suite />;
  const adresse = /^\S+@\S+\.\S{2,}$/.test(email.trim());
  return (
    <Page doree sansCompte>
      <main className="contenu formulaire">
        <form className="carte saisie" noValidate onSubmit={(e) => { e.preventDefault(); if (!adresse || !mdp) return setErreur('Écris ton adresse et ton mot de passe.'); void tenter(() => connecter(email.trim(), mdp)); }}>
          <h1 className="t1 carte-titre">Retrouve ta muse</h1>
          <p className="sous-titre">Tes posts et tes réponses sont dans ton espace.</p>
          <button type="button" className="btn2 plein" disabled={attente} onClick={() => void tenter(google)}>Continuer avec Google</button>
          <p className="petit">ou avec ton adresse email</p>
          <Champ id="mail" label="Ton adresse email" type="email" value={email} changer={(v) => { setEmail(v); setEnvoye(false); }} autoComplete="email" placeholder="ton@email.fr" />
          <Champ id="mdp" label="Ton mot de passe" type="password" value={mdp} changer={setMdp} autoComplete="current-password" />
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          {envoye && <p className="petit" role="status">Si un compte existe avec cette adresse, un lien vient de partir. Regarde aussi dans tes indésirables.</p>}
          <button className="btn plein" disabled={attente}>{attente ? 'Un instant' : 'Me connecter'}</button>
          <div className="actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="lien" disabled={attente} onClick={() => (adresse ? void tenter(async () => { await oublie(email.trim()).catch((e) => { if (e?.code !== 'auth/user-not-found') throw e; }); setEnvoye(true); }) : setErreur("Écris d'abord ton adresse email, puis clique de nouveau."))}>Mot de passe oublié</button>
            <Link className="lien" to="/inscription">Créer un compte</Link>
          </div>
        </form>
      </main>
    </Page>
  );
}
