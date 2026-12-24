import { useState } from 'react';
import { Link } from 'react-router-dom';
import { appel, message } from '../api';
import { FORMATS, questionsPretes } from '../commun/muses';
import type { Format } from '../commun/types';
import Interview from '../composants/Interview';
import Page from '../composants/Page';
import { essaiGarde } from '../session';

/** Une interview, trois posts, sans compte. Rien n'est affiché avant l'email. */
export default function Decouverte() {
  const [commence, setCommence] = useState(false);
  const [essai, setEssai] = useState<{ jeton: string; format: Format } | null>(null);
  const [envoye, setEnvoye] = useState(false);
  const [email, setEmail] = useState('');
  const [rappel, setRappel] = useState(false);
  const [erreur, setErreur] = useState('');
  const [attente, setAttente] = useState(false);

  if (!commence) {
    return (
      <Page poussiere>
        <main className="contenu bienvenue">
          <h1 className="t1 accueil">Invoque ta muse</h1>
          <p className="promesse">Muse Créative t'interviewe sur ton livre et transforme tes réponses en posts pour tes réseaux.</p>
          <button className="btn moyen" style={{ maxWidth: 340 }} onClick={() => { setCommence(true); window.scrollTo(0, 0); }}>Commencer mon interview</button>
          <p className="petit">3 questions, 3 posts. Gratuit et sans inscription.</p>
        </main>
      </Page>
    );
  }

  if (!essai) {
    return (
      <Interview
        nombre={3}
        sortir={() => setCommence(false)}
        noteIA="L'IA ne lit que ce que tu écris ici."
        questions={(m) => questionsPretes(m)}
        terminer={async (format, reponses) => {
          const { jeton } = await appel<{ jeton: string }>('POST', '/decouverte', { format, reponses });
          setEssai({ jeton, format });
          window.scrollTo(0, 0);
        }}
        autourDuFormat={(bloc) => (
          <main className="contenu format" style={{ paddingTop: 72, gap: 36 }}>
            <h1 className="t1 grand au-centre">Tu veux publier quoi ?</h1>
            {bloc}
            <p className="courant au-centre" style={{ maxWidth: '52ch' }}><strong style={{ fontWeight: 600 }}>Le conseil de la fondatrice :</strong> un reel se transforme facilement en carrousel, et vice versa.</p>
            <p className="petit au-centre" style={{ maxWidth: '58ch' }}>C'est notre IA qui rédige tes posts, uniquement à partir de ce que tu écris. Elle ne stocke rien. <Link to="/politique-de-confidentialite">Politique de confidentialité</Link></p>
          </main>
        )}
      />
    );
  }

  const nom = FORMATS[essai.format].pluriel;
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return setErreur('Cette adresse est incomplète. Exemple : ton@email.fr');
    setErreur('');
    setAttente(true);
    try {
      await appel('POST', '/decouverte/email', { jeton: essai.jeton, email: email.trim(), rappel });
      essaiGarde.ecrire(essai.jeton);
      setEnvoye(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setErreur(message(err));
    }
    setAttente(false);
  };

  if (!envoye) {
    return (
      <Page>
        <main className="contenu centre" style={{ paddingTop: 64 }}>
          <h1 className="t1 au-centre">Tes 3 {nom} sont prêts</h1>
          <form className="carte email" onSubmit={envoyer} noValidate>
            <label htmlFor="email" className="t2 au-centre" style={{ fontSize: 'clamp(32px, 4vw, 44px)' }}>Où est-ce que je te les envoie ?</label>
            <input id="email" className="zone" type="email" autoComplete="email" placeholder="ton@email.fr" value={email} onChange={(e) => { setEmail(e.target.value); setErreur(''); }} />
            <label className="case"><input type="checkbox" checked={rappel} onChange={(e) => setRappel(e.target.checked)} /><span>J'accepte de recevoir un rappel dans une semaine pour créer mon compte gratuit.</span></label>
            {erreur && <p className="erreur" role="alert">{erreur}</p>}
            <button className="btn" disabled={attente}>{attente ? 'Envoi en cours' : `Recevoir mes 3 ${nom}`}</button>
            <p className="note">On efface ton adresse au bout d'une semaine. <Link to="/politique-de-confidentialite">Politique de confidentialité</Link></p>
          </form>
        </main>
      </Page>
    );
  }

  return (
    <Page>
      <main className="contenu centre" style={{ paddingTop: 64 }}>
        <div className="titre-page">
          <h1 className="t1">Tes {nom} sont envoyés</h1>
          <p className="sous-titre">Regarde ta boîte mail, et tes indésirables si tu ne vois rien arriver.</p>
        </div>
        <section className="carte suite">
          <h2 className="t2 geant" style={{ fontSize: 'clamp(34px, 5vw, 60px)' }}>Continue avec un compte gratuit</h2>
          <p className="courant" style={{ maxWidth: '44ch' }}>Crée-le maintenant et tu gardes tes 3 posts et tes réponses. Ta muse t'interroge ensuite chaque mois, sans se répéter.</p>
          <Link to="/inscription" className="btn plein" style={{ maxWidth: 380, marginTop: 8 }}>Créer mon compte gratuit</Link>
          <button className="lien" onClick={() => { setEssai(null); setCommence(false); setEnvoye(false); setEmail(''); }}>Plus tard</button>
        </section>
      </main>
    </Page>
  );
}
