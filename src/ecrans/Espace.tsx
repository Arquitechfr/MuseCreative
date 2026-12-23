import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { appel } from '../api';
import { JOUR, aujourdhui, dateSortie, jourMois } from '../commun/plan';
import type { Etat, QuestionPosee } from '../commun/types';
import { Choix } from '../composants/Champs';
import Interview from '../composants/Interview';
import Page from '../composants/Page';
import { useEspace } from '../session';

export function Accueil() {
  const { etat } = useEspace();
  const aller = useNavigate();
  const [livre, setLivre] = useState(etat.livres[0].id);
  const actuel = etat.livres.find((l) => l.id === livre) || etat.livres[0];
  const jours = Math.round((dateSortie(actuel.sortie) - aujourdhui()) / JOUR);
  const phrase = etat.payante
    ? jours > 0 ? `Ton livre sort dans ${jours}\u00a0jour${jours > 1 ? 's' : ''}.` : 'Une idée, une scène, cinq minutes\u00a0: elle est là quand tu veux.'
    : etat.prochaine ? 'Tes 5 nouveaux posts sont dans «\u00a0Mes posts\u00a0».'
      : etat.posts.some((p) => p.essai) && etat.posts.every((p) => p.essai) ? 'Tes 3 premiers posts sont dans «\u00a0Mes posts\u00a0».'
        : etat.posts.length ? 'Tes posts sont dans «\u00a0Mes posts\u00a0».' : "Ta première interview t'attend.";
  return (
    <Page doree onglets>
      <main className="contenu">
        <div className="titre-page">
          <h1 className="t1 grand">Bonjour {etat.prenom}</h1>
          <p className="sous-titre">{phrase}</p>
        </div>
        {etat.prochaine && !etat.payante ? (
          <section className="carte invitation">
            <h2 className="t2 geant">Ta muse revient le {jourMois(etat.prochaine)}</h2>
            <p className="courant" style={{ fontSize: 18, maxWidth: '44ch' }}>En attendant, étoffe tes réponses : elle les relira avant de te poser ses prochaines questions.</p>
            <button className="btn moyen" onClick={() => aller('/mes-reponses')}>Étoffer mes réponses</button>
            <button className="lien" onClick={() => aller('/offre')}>Continuer sans attendre</button>
          </section>
        ) : (
          <section className="carte invitation">
            <h2 className="t2 geant">Ta muse a 3{'\u00a0'}questions pour toi</h2>
            {etat.payante && etat.livres.length > 1 ? (
              <>
                <p className="courant" style={{ fontSize: 18 }}>On parle de quel livre ?</p>
                <Choix nom="Livre" className="choix centre" valeur={actuel.id} changer={setLivre} options={etat.livres.map((l, i) => [l.id, l.titre || `Livre ${i + 1}`])} />
              </>
            ) : (
              <p className="courant" style={{ fontSize: 18 }}>{etat.reponses.length ? 'Elle a relu tes réponses et part de là. ' : 'Réponds-lui comme tu parlerais à une amie. '}Tu repars avec 5{'\u00a0'}posts.</p>
            )}
            <button className="btn moyen" onClick={() => aller('/interview?livre=' + actuel.id)}>Commencer l'interview</button>
            {!etat.payante && <p className="petit">Une interview par mois avec le compte gratuit.</p>}
          </section>
        )}
      </main>
    </Page>
  );
}

export function MonInterview() {
  const { etat, setEtat } = useEspace();
  const aller = useNavigate();
  const livre = useSearchParams()[0].get('livre') || etat.livres[0].id;
  const [ouverte] = useState(!etat.prochaine || etat.payante);
  if (!ouverte) return <Navigate to="/mon-espace" replace />;
  if (etat.limiteDuJour) {
    return (
      <Page doree>
        <main className="contenu message">
          <h1 className="t1">Ta muse se repose jusqu'à demain</h1>
          <p className="sous-titre">Tu as déjà répondu à 20 questions aujourd'hui. Tout est gardé.</p>
          <button className="btn moyen" onClick={() => aller('/mes-posts')}>Voir mes posts</button>
        </main>
      </Page>
    );
  }
  return (
    <Interview
      nombre={5}
      trio={etat.payante}
      noteIA={etat.payante ? "L'IA ne lit que tes réponses et ce que tu as dit de ton livre." : "L'IA ne lit que tes réponses, celle-ci et les précédentes."}
      questions={async (muse) => (await appel<{ questions: QuestionPosee[] }>('POST', '/interview/questions', { muse, livre })).questions}
      terminer={async (format, reponses) => {
        const e = await appel<Etat>('POST', '/interview/posts', { format, reponses, livre });
        aller('/mes-posts?neuf=' + format, { replace: true });
        setEtat(e);
      }}
      sortir={() => aller('/mon-espace')}
      versPosts={() => aller('/mes-posts')}
      autourDuFormat={(bloc) => (
        <main className="contenu format" style={{ paddingTop: 72, gap: 34 }}>
          <h1 className="t1 grand au-centre">Tu veux publier quoi ?</h1>
          {bloc}
        </main>
      )}
    />
  );
}
