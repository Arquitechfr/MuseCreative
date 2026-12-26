import type { ReactNode } from 'react';

export const PAYANTE = [
  'Interviews à volonté (20 questions par jour)',
  '5 idées par interview',
  'Accès aux trois muses',
  'Toutes tes réponses conservées',
  'Déclinaison des idées dans un autre format ou avec une autre muse',
  'Informations détaillées sur tes livres',
  'Calendrier autour de la sortie',
  'Semaine prête par mail en option',
];

const OFFRES = [
  {
    nom: 'Découverte', titre: 'Fais connaissance avec ta muse', prix: 'Gratuit',
    pour: 'Pour découvrir le concept et obtenir tes premières idées.',
    points: ['1 interview de 3 questions', '3 idées personnalisées', '1 muse au choix', 'Sans compte ni inscription'],
  },
  {
    nom: 'Compte gratuit', titre: 'Fais de Muse ta complice créative', prix: '0 €',
    pour: 'Pour continuer à explorer ton roman et trouver de nouvelles idées.',
    points: ['1 interview par mois', '5 idées par interview', '1 muse par interview', '12 réponses conservées', 'Un espace personnel pour tes livres'],
  },
  {
    nom: 'Premium', titre: "Passe de l'inspiration à la stratégie", prix: '',
    pour: 'Pour approfondir tes idées et organiser toute ta communication.',
    points: PAYANTE,
  },
];

/** Les trois offres côte à côte. Le bas de chaque carte (bouton, lien) dépend de la page. */
export default function Offres({ prix, actions }: { prix?: string; actions: [ReactNode, ReactNode, ReactNode] }) {
  return (
    <div className="offres">
      {OFFRES.map((o, i) => (
        <section key={o.nom} className={i === 2 ? 'offre premium' : 'offre'}>
          <p className="etiquette">0{i + 1} · {o.nom}</p>
          <h3 className="t2">{o.titre}</h3>
          <p className="prix">{o.prix || prix || 'Bientôt'}</p>
          <p className="petit">{o.pour}</p>
          <ul>{o.points.map((p) => <li key={p}>{p}</li>)}</ul>
          <div className="bas">{actions[i]}</div>
        </section>
      ))}
    </div>
  );
}
