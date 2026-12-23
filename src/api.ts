import { auth } from './firebase';

export class Erreur extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export async function appel<T>(methode: 'GET' | 'POST' | 'PUT' | 'DELETE', chemin: string, corps?: unknown): Promise<T> {
  const fichier = corps instanceof Blob;
  const jeton = await auth.currentUser?.getIdToken();
  let r: Response;
  try {
    r = await fetch('/api' + chemin, {
      method: methode,
      headers: { ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}), ...(corps === undefined ? {} : { 'Content-Type': fichier ? 'application/octet-stream' : 'application/json' }) },
      body: corps === undefined ? undefined : fichier ? corps : JSON.stringify(corps),
    });
  } catch {
    throw new Erreur('reseau', 'Pas de connexion. Vérifie ton internet, puis réessaie.');
  }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Erreur(d.code || 'panne', d.error || 'Le problème vient de notre côté. Réessaie dans un instant.');
  return d as T;
}

export const message = (e: unknown) => (e instanceof Erreur ? e.message : 'Le problème vient de notre côté. Réessaie dans un instant.');
