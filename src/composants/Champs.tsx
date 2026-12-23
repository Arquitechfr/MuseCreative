import type { InputHTMLAttributes, ReactNode } from 'react';

interface PropsChamp extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  id: string;
  label: string;
  value: string;
  changer: (v: string) => void;
  court?: boolean;
}

export function Champ({ id, label, changer, court, ...reste }: PropsChamp) {
  return (
    <div className={court ? 'champ court' : 'champ'}>
      <label htmlFor={id}>{label}</label>
      <input id={id} className="zone" onChange={(e) => changer(e.target.value)} {...reste} />
    </div>
  );
}

export function Zone({ id, label, aide, value, changer, placeholder, max }: { id: string; label: string; aide: string; value: string; changer: (v: string) => void; placeholder: string; max: number }) {
  return (
    <div className="champ">
      <label htmlFor={id}>{label}</label>
      <p className="aide" id={id + '-aide'}>{aide}</p>
      <textarea id={id} className="zone" rows={3} maxLength={max} aria-describedby={id + '-aide'} value={value} placeholder={placeholder} onChange={(e) => changer(e.target.value)} />
    </div>
  );
}

export function Choix<T extends string | number>({ options, valeur, changer, className = 'choix', nom }: { options: [T, ReactNode][]; valeur: T; changer: (v: T) => void; className?: string; nom: string }) {
  return (
    <div className={className} role="group" aria-label={nom}>
      {options.map(([v, texte]) => <button key={v} type="button" aria-pressed={v === valeur} onClick={() => changer(v)}>{texte}</button>)}
    </div>
  );
}
