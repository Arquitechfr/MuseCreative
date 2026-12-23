import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';
import { Refus } from './comptes';

/** Texte d'un synopsis Word, PDF ou texte. Le fichier lui-même n'est pas gardé. */
export async function lireSynopsis(nom: string, contenu: Buffer): Promise<string> {
  const type = nom.toLowerCase().split('.').pop();
  let texte = '';
  try {
    if (type === 'docx') texte = (await mammoth.extractRawText({ buffer: contenu })).value;
    else if (type === 'pdf') texte = (await extractText(await getDocumentProxy(new Uint8Array(contenu)), { mergePages: true })).text;
    else if (type === 'txt' || type === 'md') texte = contenu.toString('utf8');
    else throw new Refus(400, 'fichier', 'Ajoute un fichier Word (.docx), PDF ou texte.');
  } catch (e) {
    if (e instanceof Refus) throw e;
    throw new Refus(400, 'fichier', "Ce fichier n'a pas pu être lu. Essaie avec un fichier Word (.docx).");
  }
  texte = texte.replace(/\u0000/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if (texte.length < 30) throw new Refus(400, 'fichier', "Aucun texte trouvé dans ce fichier. S'il est scanné, essaie avec un fichier Word (.docx).");
  return texte.slice(0, 30000);
}
