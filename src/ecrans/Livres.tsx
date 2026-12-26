import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { appel, message } from '../api';
import { ETAPES } from '../commun/muses';
import type { Etat, Livre } from '../commun/types';
import { Champ, Choix, Zone } from '../composants/Champs';
import Page from '../composants/Page';
import { useEspace } from '../session';

/** Une copie du livre à modifier, envoyée seulement quand on enregistre. */
export function useFiche(livre: Livre) {
  const { setEtat } = useEspace();
  const [l, setL] = useState(livre);
  const [garde, setGarde] = useState(false);
  const [erreur, setErreur] = useState('');
  const changer = (o: Partial<Livre>) => {
    setL({ ...l, ...o });
    setGarde(false);
  };
  const enregistrer = async () => {
    setErreur('');
    try {
      const { id, synopsisNom: _, ...reste } = l;
      setEtat(await appel<Etat>('PUT', '/livres/' + id, reste));
      setGarde(true);
      return true;
    } catch (e) {
      setErreur(message(e));
      return false;
    }
  };
  return { l, changer, enregistrer, garde, erreur };
}

type Fiche = ReturnType<typeof useFiche>;

export function Bases({ f, cote }: { f: Fiche; cote?: boolean }) {
  const champs = (
    <>
      <Champ id="titre" label="Son titre, même provisoire" value={f.l.titre} changer={(titre) => f.changer({ titre })} placeholder="Le titre de ton livre" autoComplete="off" maxLength={200} />
      <Champ id="genre" label="Son genre" value={f.l.genre} changer={(genre) => f.changer({ genre })} placeholder="Dark romance" autoComplete="off" maxLength={200} />
    </>
  );
  return (
    <>
      {cote ? <div className="deux">{champs}</div> : champs}
      <div className="champ" style={{ gap: 10 }}>
        <p className="intitule">Où en est-il ?</p>
        <Choix nom="Où en est-il" valeur={f.l.etape} changer={(etape) => f.changer({ etape })} options={ETAPES.map((e, i): [number, string] => [i, e])} />
      </div>
    </>
  );
}

function Synopsis({ id }: { id: string }) {
  const { etat, setEtat } = useEspace();
  const choix = useRef<HTMLInputElement>(null);
  const [info, setInfo] = useState('');
  const nom = etat.livres.find((l) => l.id === id)?.synopsisNom;
  const faire = async (f: () => Promise<Etat>) => {
    setInfo('Ta muse le lit.');
    try {
      setEtat(await f());
      setInfo('');
    } catch (e) {
      setInfo(message(e));
    }
  };
  return (
    <div className="champ">
      <p className="intitule">Son synopsis détaillé, si tu en as un</p>
      <p className="aide">Indique les spoilers dans ton fichier : ta muse les connaîtra, mais n'en parlera pas. Word, PDF ou texte.</p>
      <input ref={choix} type="file" hidden accept=".docx,.pdf,.txt,.md" onChange={(e) => {
        const fichier = e.target.files?.[0];
        e.target.value = '';
        if (!fichier) return;
        if (fichier.size > 8000000) return setInfo('Ce fichier est trop lourd (8 Mo maximum).');
        void faire(() => appel<Etat>('PUT', `/livres/${id}/synopsis?nom=${encodeURIComponent(fichier.name)}`, fichier));
      }} />
      <div className="actions" style={{ marginTop: 4 }}>
        <button type="button" className="btn2" onClick={() => choix.current?.click()}>{nom ? 'Remplacer mon synopsis' : 'Ajouter mon synopsis'}</button>
        {nom && <button type="button" className="lien" onClick={() => void faire(() => appel<Etat>('DELETE', `/livres/${id}/synopsis`))}>Le retirer</button>}
      </div>
      <p className="petit" aria-live="polite">{info || (nom && `Ajouté : ${nom}`)}</p>
    </div>
  );
}

function Complete({ f }: { f: Fiche }) {
  return (
    <>
      <Bases f={f} cote />
      <Champ id="sortie" label="Sa date de sortie, même approximative" type="date" court value={f.l.sortie} changer={(sortie) => f.changer({ sortie })} />
      <Zone id="resume" label="Son résumé" aide="Celui de ta quatrième de couverture, par exemple." placeholder="Colle ton résumé ici." max={4000} value={f.l.resume} changer={(resume) => f.changer({ resume })} />
      <Synopsis id={f.l.id} />
      <Zone id="secret" label="Ce qu'il ne faut jamais révéler" aide="Ta muse évitera ces sujets dans toutes tes idées." placeholder="La mort du frère, la fin du tome 1." max={2000} value={f.l.secret} changer={(secret) => f.changer({ secret })} />
    </>
  );
}

export function PresenterLivre() {
  const { etat } = useEspace();
  const aller = useNavigate();
  const f = useFiche(etat.livres[0]);
  return (
    <Page sansCompte>
      <main className="contenu formulaire">
        <form className="carte saisie" onSubmit={async (e) => { e.preventDefault(); if (await f.enregistrer()) aller('/mon-espace'); }}>
          <h1 className="t1 carte-titre">Présente ton livre à ta muse</h1>
          <p className="sous-titre">Elle s'en servira pour choisir ses questions.</p>
          <Bases f={f} />
          {f.erreur && <p className="erreur" role="alert">{f.erreur}</p>}
          <button className="btn plein" style={{ marginTop: 6 }}>Entrer dans mon espace</button>
          <button type="button" className="lien" onClick={() => aller('/mon-espace')}>Je le ferai plus tard</button>
        </form>
      </main>
    </Page>
  );
}

function CarteLivre({ livre }: { livre: Livre }) {
  const { etat, setEtat } = useEspace();
  const f = useFiche(livre);
  const [erreur, setErreur] = useState('');
  const [sur, setSur] = useState(false);
  const retirer = async () => {
    try {
      setEtat(await appel<Etat>('DELETE', '/livres/' + livre.id));
    } catch (e) {
      setErreur(message(e));
    }
  };
  return (
    <form className="carte livre" onSubmit={(e) => { e.preventDefault(); void f.enregistrer(); }}>
      {etat.payante ? (
        <>
          <Champ id="univers" label="Son univers" value={f.l.univers} changer={(univers) => f.changer({ univers })} placeholder="Laisse vide si ton livre est un tome unique" autoComplete="off" maxLength={200} />
          <Complete f={f} />
        </>
      ) : <Bases f={f} cote />}
      {(f.erreur || erreur) && <p className="erreur" role="alert">{f.erreur || erreur}</p>}
      <button className="btn plein">{f.garde ? 'Enregistré' : 'Enregistrer'}</button>
      {etat.livres.length > 1 && (sur
        ? <div className="actions"><p className="petit">Ses idées et ses réponses resteront dans ton espace.</p><button type="button" className="lien rouge" onClick={() => void retirer()}>Retirer pour de bon</button><button type="button" className="lien" onClick={() => setSur(false)}>Le garder</button></div>
        : <button type="button" className="lien rouge" onClick={() => setSur(true)}>Retirer ce livre</button>)}
    </form>
  );
}

export function MesLivres() {
  const { etat, setEtat } = useEspace();
  const aller = useNavigate();
  const [params] = useSearchParams();
  const [choisi, setChoisi] = useState(etat.livres[0].id);
  const [erreur, setErreur] = useState('');
  const livre = etat.livres.find((l) => l.id === choisi) || etat.livres[0];
  const f = useFiche(etat.livres[0]);

  if (params.has('bienvenue') && etat.payante) {
    return (
      <Page sansCompte>
        <main className="contenu centre" style={{ paddingTop: 36 }}>
          <form className="carte livre" onSubmit={async (e) => { e.preventDefault(); if (await f.enregistrer()) aller('/mon-espace'); }}>
            <h1 className="t1 carte-titre">Raconte ton livre à ta muse</h1>
            <p className="sous-titre">Plus elle en sait, plus tes idées sont précises. Rien n'est obligatoire.</p>
            <Complete f={f} />
            {f.erreur && <p className="erreur" role="alert">{f.erreur}</p>}
            <button className="btn plein" style={{ marginTop: 6 }}>Entrer dans mon espace</button>
            <button type="button" className="lien" onClick={() => aller('/mon-espace')}>Je le ferai plus tard</button>
          </form>
        </main>
      </Page>
    );
  }

  const ajouter = async () => {
    setErreur('');
    try {
      const e = await appel<Etat>('POST', '/livres', {});
      setEtat(e);
      setChoisi(e.livres[e.livres.length - 1].id);
    } catch (e) {
      setErreur(message(e));
    }
  };
  return (
    <Page onglets>
      <main className="contenu" style={{ maxWidth: 1112, gap: 32 }}>
        <div className="titre-page">
          <h1 className="t1">Tes livres</h1>
          <p className="sous-titre">{etat.payante ? "Range les tomes d'une même histoire dans un univers : ta muse fera le lien entre eux." : "Ajoute tes livres, puis choisis celui dont tu veux parler à chaque interview."}</p>
        </div>
        <div className="actions" style={{ justifyContent: 'center' }}>
          <Choix nom="Livre" className="choix centre" valeur={livre.id} changer={setChoisi} options={etat.livres.map((l, i) => [l.id, l.titre || `Livre ${i + 1}`])} />
          <button className="lien" onClick={() => void ajouter()}>Ajouter un livre</button>
        </div>
        {erreur && <p className="erreur au-centre" role="alert">{erreur}</p>}
        <CarteLivre key={livre.id} livre={livre} />
      </main>
    </Page>
  );
}
