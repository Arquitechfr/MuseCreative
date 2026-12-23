import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

type Donnees = Record<string, any>;
export type AvecId<T> = T & { id: string };

/** Accès aux données. Seul le serveur lit et écrit : les limites et l'offre ne peuvent pas être modifiées depuis un navigateur. */
export interface Depot {
  lire<T = Donnees>(chemin: string): Promise<T | null>;
  ecrire(chemin: string, donnees: Donnees): Promise<void>;
  supprimer(chemin: string): Promise<void>;
  /** Supprime un document et tout ce qu'il contient. */
  supprimerTout(chemin: string): Promise<void>;
  lister<T = Donnees>(collection: string): Promise<AvecId<T>[]>;
  chercher<T = Donnees>(collection: string, champ: string, op: '==' | '<=', valeur: unknown): Promise<AvecId<T>[]>;
  /** Lecture puis écriture en une seule opération. Si `changer` renvoie null, rien n'est écrit. */
  modifier<T = Donnees>(chemin: string, changer: (actuel: T | null) => T | null): Promise<T | null>;
}

class DepotFirestore implements Depot {
  constructor(private db: Firestore) {}
  async lire<T>(chemin: string) {
    const d = await this.db.doc(chemin).get();
    return d.exists ? (d.data() as T) : null;
  }
  async ecrire(chemin: string, donnees: Donnees) {
    await this.db.doc(chemin).set(donnees);
  }
  async supprimer(chemin: string) {
    await this.db.doc(chemin).delete();
  }
  async supprimerTout(chemin: string) {
    await this.db.recursiveDelete(this.db.doc(chemin));
  }
  async lister<T>(collection: string) {
    const r = await this.db.collection(collection).get();
    return r.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
  }
  async chercher<T>(collection: string, champ: string, op: '==' | '<=', valeur: unknown) {
    const r = await this.db.collection(collection).where(champ, op, valeur).get();
    return r.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
  }
  async modifier<T>(chemin: string, changer: (actuel: T | null) => T | null) {
    const ref = this.db.doc(chemin);
    return this.db.runTransaction(async (tr) => {
      const d = await tr.get(ref);
      const nouveau = changer(d.exists ? (d.data() as T) : null);
      if (nouveau) tr.set(ref, nouveau as Donnees);
      return nouveau;
    });
  }
}

/** Pour le développement et les tests, sans Firebase. Tout s'efface à l'arrêt du serveur. */
export class DepotMemoire implements Depot {
  private docs = new Map<string, string>();
  async lire<T>(chemin: string) {
    const d = this.docs.get(chemin);
    return d ? (JSON.parse(d) as T) : null;
  }
  async ecrire(chemin: string, donnees: Donnees) {
    this.docs.set(chemin, JSON.stringify(donnees));
  }
  async supprimer(chemin: string) {
    this.docs.delete(chemin);
  }
  async supprimerTout(chemin: string) {
    for (const c of [...this.docs.keys()]) if (c === chemin || c.startsWith(chemin + '/')) this.docs.delete(c);
  }
  async lister<T>(collection: string) {
    const debut = collection + '/';
    return [...this.docs]
      .filter(([c]) => c.startsWith(debut) && !c.slice(debut.length).includes('/'))
      .map(([c, d]) => ({ ...(JSON.parse(d) as T), id: c.slice(debut.length) }));
  }
  async chercher<T>(collection: string, champ: string, op: '==' | '<=', valeur: any) {
    const tous = await this.lister<Donnees>(collection);
    return tous.filter((d) => (op === '==' ? d[champ] === valeur : d[champ] <= valeur)) as AvecId<T>[];
  }
  async modifier<T>(chemin: string, changer: (actuel: T | null) => T | null) {
    const d = this.docs.get(chemin);
    const nouveau = changer(d ? (JSON.parse(d) as T) : null);
    if (nouveau) this.docs.set(chemin, JSON.stringify(nouveau));
    return nouveau;
  }
}

export const enProduction = process.env.NODE_ENV === 'production';

/** Renvoie null si le compte de service Firebase manque en production : les comptes sont alors indisponibles, pas le reste du site. */
export function ouvrirFirebase(): { depot: Depot; auth: Auth } | null {
  const brut = process.env.FIREBASE_SERVICE_ACCOUNT || '';
  if (brut) {
    try {
      const compte = JSON.parse(brut.trim().startsWith('{') ? brut : Buffer.from(brut, 'base64').toString('utf8'));
      const app = getApps()[0] || initializeApp({ credential: cert(compte), projectId: compte.project_id });
      return { depot: new DepotFirestore(getFirestore(app)), auth: getAuth(app) };
    } catch (e) {
      console.error('FIREBASE_SERVICE_ACCOUNT illisible :', (e as Error).message);
      return null;
    }
  }
  if (enProduction) return null;
  const app = getApps()[0] || initializeApp({ projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'demo-muse' });
  return { depot: new DepotMemoire(), auth: getAuth(app) };
}
