import { PLANS } from '../commun/muses';
import type { Format } from '../commun/types';

export interface ContenuIdee {
  pourquoi: string;
  accroche: string;
  lignes: string[];
  plans?: string[];
}

/** L'idée en texte simple, pour la copie. Les tout premiers posts, rédigés en entier, n'ont pas d'accroche. */
export const enTexte = (p: { titre: string; format: Format; pourquoi?: string; accroche?: string; lignes: string[]; plans: string[] }) => (p.accroche
  ? [p.titre, p.pourquoi, `Accroche possible : ${p.accroche}`, ...p.lignes.map((l, i) => `${i + 1}. ${l}${p.format === 'Reel' ? ` (à filmer : ${p.plans[i] || PLANS[i]})` : ''}`)].join('\n')
  : p.lignes.join('\n'));

const PARTIE: Record<Format, string> = { Carrousel: 'Image', Reel: 'Plan', Texte: 'Partie' };

/** Une idée à développer : pourquoi elle touche, une accroche possible, et ce que l'autrice peut raconter. */
export default function Idee({ idee, format }: { idee: ContenuIdee; format: Format }) {
  return (
    <div className="idee">
      <p className="courant">{idee.pourquoi}</p>
      <div className="accroche-idee"><p className="etiquette">Une accroche possible</p><p className="t2">{idee.accroche}</p></div>
      <div className="a-raconter">
        <p className="etiquette">Ce que tu peux raconter</p>
        <ol>
          {idee.lignes.map((l, i) => (
            <li key={i}>
              <span className="numero-piste">{PARTIE[format]} {i + 1}</span>
              <span>{l}{format === 'Reel' && <span className="a-filmer">À filmer : {idee.plans?.[i] || PLANS[i]}</span>}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
