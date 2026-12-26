import type { ReactNode } from 'react';
import Page from '../composants/Page';

const contact = <a href="mailto:contact@musecreative.fr">contact@musecreative.fr</a>;

function Texte({ titre, date, children }: { titre: string; date?: string; children: ReactNode }) {
  return (
    <Page>
      <main className="contenu" style={{ maxWidth: 800, paddingBottom: 80 }}>
        <div className="titre-page">
          <h1 className="t1">{titre}</h1>
          {date && <p className="petit">Dernière mise à jour : {date}</p>}
        </div>
        <div className="texte-legal">{children}</div>
      </main>
    </Page>
  );
}

export function Mentions() {
  return (
    <Texte titre="Mentions légales">
      <section>
        <h2 className="t2">Éditeur du site</h2>
        <ul>
          <li>Raison sociale : Moonheaven Lab</li>
          <li>Statut : micro-entreprise</li>
          <li>Numéro SIRET : 51404668900030</li>
          <li>Adresse : Eugène Tenot, 65000 Tarbes</li>
          <li>Email : {contact}</li>
        </ul>
      </section>
      <section><h2 className="t2">Directrice de la publication</h2><p>Jessica Crespo</p></section>
      <section>
        <h2 className="t2">Hébergement</h2>
        <p>Scaleway SAS (RCS Paris 433 115 904), 8 rue de la Ville-l'Évêque, 75008 Paris, France. <a href="https://www.scaleway.com" target="_blank" rel="noopener noreferrer">www.scaleway.com</a></p>
      </section>
      <section>
        <h2 className="t2">Propriété intellectuelle</h2>
        <p>Les textes, la structure et le design de Muse Créative appartiennent à Moonheaven Lab, sauf mention contraire. Ils ne peuvent pas être reproduits sans autorisation.</p>
        <p>Tes réponses et ton livre restent à toi. Les idées trouvées à partir de tes réponses sont à toi aussi : utilise-les comme tu veux, sans nous demander la permission.</p>
      </section>
    </Texte>
  );
}

export function Confidentialite() {
  return (
    <Texte titre="Politique de confidentialité" date="26 décembre 2026">
      <section>
        <h2 className="t2">Qui sommes-nous</h2>
        <p>Muse Créative est édité par Moonheaven Lab. Pour toute question sur tes données, écris à {contact}.</p>
      </section>
      <section>
        <h2 className="t2">Si tu essaies sans compte</h2>
        <ul>
          <li>Tes trois réponses sont envoyées à notre IA pour trouver tes idées de posts. Nous ne les enregistrons pas.</li>
          <li>Tes idées s'affichent à l'écran, sans que tu donnes ton adresse email. Elles restent dans ton onglet avec tes réponses, et disparaissent quand tu le fermes.</li>
          <li>Si tu crées un compte juste après, tes réponses et tes idées y sont ajoutées.</li>
        </ul>
      </section>
      <section>
        <h2 className="t2">Si tu crées un compte</h2>
        <p>Nous enregistrons :</p>
        <ul>
          <li>ton prénom ou ton nom de plume, et ton adresse email ;</li>
          <li>ce que tu dis de ton livre, et le texte de ton synopsis si tu en ajoutes un ;</li>
          <li>tes réponses et tes idées de posts ;</li>
          <li>tes choix d'emails, et l'état de ton offre.</li>
        </ul>
        <p>Ces informations servent à faire fonctionner ton espace et à éviter que ta muse se répète. Tu peux les modifier, et les supprimer avec ton compte.</p>
      </section>
      <section>
        <h2 className="t2">Notre IA</h2>
        <p>C'est un modèle hébergé en France par Scaleway. Il reçoit tes réponses, et ce que tu as dit de ton livre si tu as un compte. Scaleway indique ne pas réutiliser ces contenus.</p>
      </section>
      <section>
        <h2 className="t2">Les services que nous utilisons</h2>
        <p>Nous ne vendons pas tes données. Elles passent par :</p>
        <ul>
          <li>Scaleway, pour l'hébergement du site et l'IA ;</li>
          <li>Google Firebase, pour les comptes et l'enregistrement de ton espace ;</li>
          <li>Brevo, pour l'envoi des emails ;</li>
          <li>Stripe, pour le paiement de l'offre payante. Nous ne voyons jamais ta carte.</li>
        </ul>
      </section>
      <section>
        <h2 className="t2">Combien de temps</h2>
        <p>Ton espace est gardé tant que ton compte existe. Quand tu le supprimes, tes réponses, tes idées et tes livres sont effacés tout de suite. Les factures sont conservées le temps imposé par la loi.</p>
      </section>
      <section>
        <h2 className="t2">Tes droits</h2>
        <p>Tu peux consulter, corriger, récupérer ou faire effacer tes données, et retirer ton accord aux emails. Tu peux le faire depuis ton compte, ou en écrivant à {contact}. Tu peux aussi saisir la CNIL.</p>
      </section>
      <section>
        <h2 className="t2">Cookies</h2>
        <p>Muse garde seulement dans ton navigateur ce qu'il faut pour que tu restes connectée et, si tu essaies sans compte, tes idées jusqu'à la fermeture de l'onglet. Il n'y a ni publicité ni suivi.</p>
      </section>
    </Texte>
  );
}
