import {
  createUserWithEmailAndPassword, getAdditionalUserInfo, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile,
} from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { appel, message } from './api';
import type { Etat, EssaiDecouverte } from './commun/types';
import { auth, googleProvider } from './firebase';

const CLE_ESSAI = 'muse-essai', CLE_IDEES = 'muse-idees';
/** L'essai découverte reste dans l'onglet, le temps de créer un compte. */
export const essaiGarde = {
  lire: () => { try { return sessionStorage.getItem(CLE_ESSAI); } catch { return null; } },
  contenu: (): EssaiDecouverte | null => { try { return JSON.parse(sessionStorage.getItem(CLE_IDEES) || 'null'); } catch { return null; } },
  ecrire: (jeton: string, essai: EssaiDecouverte) => { try { sessionStorage.setItem(CLE_ESSAI, jeton); sessionStorage.setItem(CLE_IDEES, JSON.stringify(essai)); } catch { /* navigation privée : l'essai ne suivra pas */ } },
  effacer: () => { try { sessionStorage.removeItem(CLE_ESSAI); sessionStorage.removeItem(CLE_IDEES); } catch { /* rien à effacer */ } },
};

interface Session {
  /** undefined : on ne sait pas encore, null : pas connectée */
  etat: Etat | null | undefined;
  erreur: string;
  setEtat: (e: Etat) => void;
  recharger: () => Promise<void>;
  inscrire: (prenom: string, email: string, mdp: string) => Promise<void>;
  connecter: (email: string, mdp: string) => Promise<void>;
  google: () => Promise<void>;
  oublie: (email: string) => Promise<void>;
  sortir: () => Promise<void>;
}

const Contexte = createContext<Session | null>(null);

export function FournisseurSession({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<Etat | null | undefined>(undefined);
  const [erreur, setErreur] = useState('');
  const enCours = useRef(false);

  const recharger = useCallback(async () => {
    setErreur('');
    try {
      const paiement = new URLSearchParams(location.search).get('bienvenue');
      setEtat(await appel<Etat>('GET', '/moi' + (paiement ? '?paiement=' + encodeURIComponent(paiement) : '')));
    } catch (e) {
      setErreur(message(e));
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, (u) => {
    if (!u) setEtat(null);
    else if (!enCours.current) void recharger();
  }), [recharger]);

  /** Crée ou ouvre le compte, y range l'essai s'il y en a un, puis affiche l'espace. */
  const entrer = async (ouvrir: () => Promise<{ prenom: string; nouveau: boolean }>) => {
    enCours.current = true;
    try {
      const { prenom, nouveau } = await ouvrir();
      let e = prenom ? await appel<Etat>('PUT', '/moi', { prenom }) : await appel<Etat>('GET', '/moi');
      const essai = nouveau && essaiGarde.lire();
      if (essai) e = await appel<Etat>('POST', '/moi/essai', { jeton: essai });
      essaiGarde.effacer();
      setErreur('');
      setEtat(e);
    } finally {
      enCours.current = false;
    }
  };

  const valeur: Session = {
    etat, erreur, setEtat, recharger,
    inscrire: (prenom, email, mdp) => entrer(async () => {
      const c = await createUserWithEmailAndPassword(auth, email, mdp);
      if (prenom) await updateProfile(c.user, { displayName: prenom });
      return { prenom, nouveau: true };
    }),
    connecter: (email, mdp) => entrer(async () => {
      await signInWithEmailAndPassword(auth, email, mdp);
      return { prenom: '', nouveau: false };
    }),
    google: () => entrer(async () => {
      const c = await signInWithPopup(auth, googleProvider);
      return { prenom: '', nouveau: !!getAdditionalUserInfo(c)?.isNewUser };
    }),
    oublie: (email) => sendPasswordResetEmail(auth, email),
    sortir: () => signOut(auth),
  };
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useSession(): Session {
  const s = useContext(Contexte);
  if (!s) throw new Error('useSession hors de FournisseurSession');
  return s;
}

/** Dans l'espace, l'état est toujours chargé : la route protégée s'en assure. */
export function useEspace() {
  const s = useSession();
  return { ...s, etat: s.etat as Etat };
}
