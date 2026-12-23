import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { appel, message } from '../api';
import { JOUR, MOIS, aujourdhui, dateSortie, jourMois, planifier, type RendezVous } from '../commun/plan';
import type { Etat } from '../commun/types';
import { Choix } from '../composants/Champs';
import Page from '../composants/Page';
import { useEspace } from '../session';

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

export default function Calendrier() {
  const { etat, setEtat } = useEspace();
  const aller = useNavigate();
  const [choisi, setChoisi] = useState(etat.livres[0].id);
  const livre = etat.livres.find((l) => l.id === choisi) || etat.livres[0];
  const jour = aujourdhui();
  const [decalage, setDecalage] = useState(0);
  const [date, setDate] = useState<string | null>(null);
  const [erreur, setErreur] = useState('');

  const plan = useMemo(() => planifier(etat.posts.filter((p) => p.livre === livre.id), livre.sortie, jour), [etat.posts, livre, jour]);
  const J = new Date(jour);
  const debut = Date.UTC(J.getUTCFullYear(), J.getUTCMonth() + decalage, 1), D = new Date(debut);
  const fin = Date.UTC(D.getUTCFullYear(), D.getUTCMonth() + 1, 0), avant = (D.getUTCDay() + 6) % 7;
  const cases = Array.from({ length: Math.ceil((avant + (fin - debut) / JOUR + 1) / 7) * 7 }, (_, i) => debut + (i - avant) * JOUR);
  const sortie = dateSortie(livre.sortie), reste = Math.round((sortie - jour) / JOUR);

  const enregistrer = async (v: string) => {
    setDate(v);
    // Pendant la frappe d'une année, le navigateur envoie des dates comme 0002-02-12.
    if (v && !/^20\d{2}-/.test(v)) return;
    setErreur('');
    try {
      setEtat(await appel<Etat>('PUT', '/livres/' + livre.id, { sortie: v }));
      setDate(null);
    } catch (e) {
      setErreur(message(e));
    }
  };
  const ouvrir = (r: RendezVous) => aller(r.post ? '/mes-posts?post=' + r.post.id : '/interview?livre=' + livre.id);
  const bouton = (r: RendezVous) => {
    const contenu = <><strong>{r.titre}</strong><span>{r.detail}</span></>;
    return r.genre === 'sortie' ? <div className="rdv sortie">{contenu}</div> : <button className={r.genre === 'vide' ? 'rdv vide' : 'rdv'} onClick={() => ouvrir(r)}>{contenu}</button>;
  };
  const duMois = cases.filter((t) => t >= debut && t <= fin && plan.has(t));

  return (
    <Page onglets>
      <main className="contenu" style={{ gap: 32 }}>
        <div className="titre-page">
          <h1 className="t1">Ton calendrier</h1>
          <p className="sous-titre">{!sortie ? 'Ajoute ta date de sortie pour construire ton plan de lancement.' : reste > 0 ? `Ton livre sort le ${jourMois(sortie)}, dans ${reste}\u00a0jour${reste > 1 ? 's' : ''}.` : reste === 0 ? "Ton livre sort aujourd'hui." : `Ton livre est sorti le ${jourMois(sortie)}.`}</p>
        </div>
        {etat.livres.length > 1 && <Choix nom="Livre" className="choix centre" valeur={livre.id} changer={(v) => { setChoisi(v); setDate(null); }} options={etat.livres.map((l, i) => [l.id, l.titre || `Livre ${i + 1}`])} />}
        <section className="carte mois">
          <div className="mois-tete">
            <div className="mois-nav">
              <button className="lien" onClick={() => setDecalage(decalage - 1)} disabled={decalage <= 0}>Avant</button>
              <h2 className="t2" aria-live="polite">{MOIS[D.getUTCMonth()]} {D.getUTCFullYear()}</h2>
              <button className="lien" onClick={() => setDecalage(decalage + 1)}>Après</button>
            </div>
            <div className="champ" style={{ width: 'auto' }}>
              <label htmlFor="dateSortie">Date de sortie</label>
              <input id="dateSortie" type="date" className="zone" style={{ width: 'auto', minHeight: 48 }} value={date ?? livre.sortie} onChange={(e) => void enregistrer(e.target.value)} />
            </div>
          </div>
          {erreur && <p className="erreur" role="alert">{erreur}</p>}
          <div className="grille">
            {JOURS.map((j) => <span className="jour" key={j}>{j}</span>)}
            {cases.map((t) => {
              const hors = t < debut || t > fin, r = plan.get(t);
              return <div key={t} className={'case-jour' + (hors ? ' hors' : t === jour ? ' ce-jour' : '')}>{!hors && <><span>{new Date(t).getUTCDate()}</span>{r && bouton(r)}</>}</div>;
            })}
          </div>
          <div className="agenda">
            {duMois.map((t) => {
              const r = plan.get(t)!, contenu = <><span className="date">{jourMois(t)}</span><span><strong>{r.titre}</strong>{r.detail}</span></>;
              return r.genre === 'sortie' ? <div key={t}>{contenu}</div> : <button key={t} onClick={() => ouvrir(r)}>{contenu}</button>;
            })}
          </div>
          <p className="petit">{duMois.length ? 'Change la date de sortie et tout se replace autour. Une case « À écrire » ouvre une interview.' : 'Rien de prévu ce mois-ci : ton plan s\'arrête deux semaines après la sortie.'}</p>
        </section>
      </main>
    </Page>
  );
}
