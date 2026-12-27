import type { CleMuse, Genre } from './types';

export type Paire = [question: string, relance: string];

export const GENRES: Record<Genre, string> = {
  contemporaine: 'Romance contemporaine',
  dark: 'Dark romance',
  romantasy: 'Romantasy',
  historique: 'Romance historique',
  suspense: 'Romance à suspense',
  romance: 'Une autre romance',
  fantasy: 'Fantasy',
  thriller: 'Thriller ou policier',
  cosy: 'Cosy mystery',
  autre: 'Un autre genre',
};
export const CLES_GENRES = Object.keys(GENRES) as Genre[];

/** Retrouve la banque de questions à partir du genre écrit librement dans la fiche du livre. */
export function genreDe(texte = ''): Genre {
  const t = texte.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const exact = CLES_GENRES.find((g) => GENRES[g].toLowerCase() === texte.trim().toLowerCase());
  if (exact) return exact;
  if (/dark|mafia/.test(t)) return 'dark';
  if (/cosy|cozy/.test(t)) return 'cosy';
  if (/romantasy|paranormal/.test(t) || (/romance/.test(t) && /fantas/.test(t))) return 'romantasy';
  if (/fantas/.test(t)) return 'fantasy';
  if (/histori|regence|medieval/.test(t)) return 'historique';
  if (/suspense|thriller|policier|polar/.test(t)) return /romance|romantique|romantic/.test(t) ? 'suspense' : 'thriller';
  if (/contemporain|new adult|comedie/.test(t)) return 'contemporaine';
  return /romance|sentimental/.test(t) ? 'romance' : 'autre';
}

/** Valables pour n'importe quel livre : elles ne supposent ni couple, ni héroïne, ni intrigue précise. */
export const COMMUNES: Record<CleMuse, Paire[]> = {
  Amie: [
    ["Qu'est-ce que je vais comprendre sur ton personnage principal bien avant lui ?", "Il y a une scène où ça crève les yeux ?"],
    ["Quel personnage a l'air sûr de lui alors qu'il ne l'est pas du tout ?", "Qu'est-ce qui le trahit ?"],
    ["Quelle scène t'a fait quelque chose en l'écrivant ?", 'Tu ressentais quoi ?'],
    ["Quelle réplique de ton livre tu aurais aimé qu'on te dise en vrai ?", 'Qui la dit, et à quel moment ?'],
    ["C'est quoi la pire décision prise dans ton livre ?", "La personne qui l'a prise la regrette ?"],
  ],
  Ennemie: [
    ["Qu'est-ce que ton livre refuse de faire, alors que tous les autres du genre le font ?", 'Montre-moi où ça se voit.'],
    ['Quel personnage dit une chose et fait exactement le contraire ?', "Et quelqu'un le lui fait remarquer ?"],
    ['Quel personnage tes lectrices vont détester, et elles auront raison ?', 'Il a fait quoi de pire ?'],
    ["Quel cliché tu as gardé en l'assumant ?", 'Et tu en as fait quoi de différent ?'],
    ['À quel moment ton personnage principal se ment à lui-même ?', "Et personne autour de lui ne s'en rend compte ?"],
  ],
  Neutre: [
    ["Qu'est-ce que deux de tes personnages n'arrivent pas à se dire, alors que cela changerait tout ?", "Qu'est-ce qui les retient ?"],
    ["Quel choix de ton livre n'a pas de bonne réponse ?", 'Que perd ton personnage dans chaque cas ?'],
    ["Quelle promesse ton personnage s'est-il faite avant le début de l'histoire ?", "Qu'est-ce qui pourrait la lui faire rompre ?"],
    ['Quelle émotion veux-tu laisser à tes lectrices en refermant ton livre ?', 'Quelle scène la prépare ?'],
    ["Quel personnage t'a donné le plus de mal ?", "Qu'as-tu fini par comprendre de lui ?"],
  ],
};

export const PAR_GENRE: Partial<Record<Genre, Record<CleMuse, Paire[]>>> = {
  contemporaine: {
    Amie: [
      ['À quel moment je vais avoir envie de leur crier « mais embrassez-vous ! » ?', "Et qu'est-ce qui les en empêche, à ce moment-là ?"],
      ["Raconte-moi leur première rencontre comme si tu me l'écrivais par message.", "Et la première chose qu'ils ont pensée l'un de l'autre ?"],
      ["Quel petit geste du quotidien trahit que l'un des deux est déjà amoureux ?", "L'autre le remarque ?"],
    ],
    Ennemie: [
      ["Ils se plaisent et ils sont adultes. Qu'est-ce qui les empêche d'être ensemble ?", 'Une conversation réglerait le problème, non ?'],
      ["Des romances contemporaines, j'en ai lu cent. Qu'est-ce que je ne trouverai que dans la tienne ?", 'Donne-moi une scène précise.'],
      ["Lequel des deux mériterait qu'on le quitte ?", "Et pourquoi l'autre reste ?"],
    ],
    Neutre: [
      ['Que faudrait-il que chacun abandonne pour que leur histoire soit possible ?', 'Lequel des deux a le plus à perdre ?'],
      ["Quelle blessure ancienne pèse encore sur l'un de tes personnages ?", 'Dans quelle scène la voit-on ?'],
      ["Qu'est-ce que leur entourage pense de leur relation ?", 'Qui a raison, selon toi ?'],
    ],
  },
  dark: {
    Amie: [
      ["À quel moment tes lectrices vont se surprendre à aimer quelqu'un qu'elles devraient fuir ?", 'Que fait ce personnage, à ce moment-là ?'],
      ["C'est quoi la scène que tu n'oserais pas faire lire à ta famille ?", "Sans tout me dire, qu'est-ce qui la rend aussi forte ?"],
      ['Quel est le geste le plus tendre de ton personnage le plus dangereux ?', 'Et qui en est témoin ?'],
    ],
    Ennemie: [
      ["Ton personnage le plus sombre fait des choses impardonnables. Pourquoi je le suivrais jusqu'au bout ?", "Ça l'explique. Est-ce que ça l'excuse ?"],
      ["Quelle limite ton livre franchit, et pourquoi l'histoire en a besoin ?", "Et sans elle, l'histoire perdrait quoi ?"],
      ['Qui a vraiment le pouvoir entre eux, et à quel moment ça bascule ?', "L'autre s'en rend compte quand ?"],
    ],
    Neutre: [
      ["Qu'est-ce qui a rendu ton personnage dangereux ?", 'À quel moment du livre le comprend-on ?'],
      ["Que trouve chacun chez l'autre, qu'il ne trouve nulle part ailleurs ?", 'Dans quelle scène le sent-on ?'],
      ["Qu'est-ce que tu veux que tes lectrices sachent avant d'ouvrir ton livre ?", 'Pourquoi est-ce important pour toi ?'],
    ],
  },
  romantasy: {
    Amie: [
      ["Je me réveille dans ton univers demain matin. Qu'est-ce qui m'arrive ?", 'Et je survis combien de temps ?'],
      ['Quel pouvoir de ton livre tu volerais, et tu en ferais quoi ?', "Il coûte quoi à ceux qui l'ont ?"],
      ["À quel moment tes personnages se rapprochent alors qu'ils auraient dû s'éviter ?", 'Et lequel des deux recule en premier ?'],
    ],
    Ennemie: [
      ["Des royaumes en danger, j'en ai sauvé cent. Qu'est-ce que ton univers a de différent ?", 'Montre-le-moi avec un détail.'],
      ["Enlève la magie. Il reste quoi de leur histoire d'amour ?", "Et qu'est-ce que la magie rend impossible entre eux ?"],
      ["Entre son monde et la personne qu'il aime, ton personnage hésiterait combien de temps ?", "Qu'est-ce qui le ferait hésiter ?"],
    ],
    Neutre: [
      ['Quelle règle de ton univers pèse le plus sur tes personnages ?', "Qui l'a déjà brisée, et à quel prix ?"],
      ['Quel lieu de ton monde as-tu eu le plus de plaisir à imaginer ?', "Que s'y passe-t-il d'important ?"],
      ['Quelle légende ou quelle image a fait naître ton univers ?', "Qu'en as-tu gardé ?"],
    ],
  },
  historique: {
    Amie: [
      ["Quelle règle de l'époque t'a donné envie de hurler à la place de tes personnages ?", 'Et ils la contournent comment ?'],
      ["Quel petit geste vaut une déclaration d'amour, à l'époque de ton livre ?", 'Qui le remarque ?'],
      ["Si tes personnages débarquaient aujourd'hui, qu'est-ce qui les choquerait le plus ?", "Et qu'est-ce qu'ils adoreraient ?"],
    ],
    Ennemie: [
      ['Pourquoi cette époque et pas une autre ?', 'Et si je déplaçais ton histoire cent ans plus tard, elle tiendrait encore ?'],
      ["Qu'est-ce que tes personnages risquent vraiment en s'aimant ?", 'Et qui a intérêt à les séparer ?'],
      ["Tes personnages pensent comme des gens de leur temps, ou comme nous ?", 'Donne-moi une scène qui le montre.'],
    ],
    Neutre: [
      ["Quel détail d'époque as-tu découvert en faisant tes recherches ?", 'Où apparaît-il dans ton livre ?'],
      ['Quelle place la société donne-t-elle à chacun de tes personnages ?', 'Lequel des deux veut en sortir ?'],
      ["Qu'est-ce que cette époque te permet de dire sur l'amour ?", 'Dans quelle scène le sent-on le plus ?'],
    ],
  },
  suspense: {
    Amie: [
      ['À quel moment je vais devoir poser ton livre pour respirer ?', "Qu'est-ce qui me fait si peur ?"],
      ["Enfermée avec un seul de tes personnages, j'ai intérêt à ce que ce soit lequel ?", 'Et lequel je devrais fuir ?'],
      ['Comment le danger rapproche tes personnages ?', "Il y a un moment où ils oublient d'avoir peur ?"],
    ],
    Ennemie: [
      ["Pourquoi tes personnages ne demandent pas d'aide, tout simplement ?", "Ça, c'est l'excuse. Et la vraie raison ?"],
      ['À qui je ne dois surtout pas faire confiance, sans me dire pourquoi ?', "Qu'est-ce qui pourrait me mettre la puce à l'oreille ?"],
      ['Enlève la menace. Ils se seraient aimés quand même ?', "Qu'est-ce qui te le fait dire ?"],
    ],
    Neutre: [
      ['Que cherche ton personnage principal, et que fuit-il ?', "Lequel des deux l'emporte ?"],
      ["Quel secret pèse sur l'histoire, sans me le révéler ?", 'Qui en souffre le plus ?'],
      ['À quel moment la confiance devient-elle possible entre eux ?', "Qu'est-ce qui a failli l'empêcher ?"],
    ],
  },
  fantasy: {
    Amie: [
      ["Je me réveille dans ton univers demain matin. Qu'est-ce qui m'arrive ?", 'Et je survis combien de temps ?'],
      ["Quel pouvoir de ton livre a l'air génial jusqu'à ce qu'on en connaisse le prix ?", 'Qui le paie, dans ton histoire ?'],
      ['Quel lien familial ou quelle amitié compte plus que la quête elle-même ?', 'Il est mis à l\'épreuve quand ?'],
    ],
    Ennemie: [
      ["Des mondes à sauver, j'en ai vu cent. Pourquoi celui-ci mérite de l'être ?", 'Qui, dedans, pense le contraire ?'],
      ["Ton antagoniste a raison sur quel point ?", "Et ton personnage principal l'admet ?"],
      ['Enlève la magie. Quel conflit reste entre tes personnages ?', "Et la magie l'aggrave comment ?"],
    ],
    Neutre: [
      ['Quelle règle de ton univers pèse le plus sur tes personnages ?', "Qui l'a déjà brisée, et à quel prix ?"],
      ["Que faudrait-il que ton personnage sacrifie pour obtenir ce qu'il veut ?", 'À quel moment le comprend-il ?'],
      ["Qu'est-ce que tout le monde croit dans ton univers, et qui est faux ou incomplet ?", 'Sans me révéler la vérité, qui a intérêt à ce que cela dure ?'],
    ],
  },
  thriller: {
    Amie: [
      ['Quel détail banal de ton livre va me rendre parano dans la vraie vie ?', 'Il apparaît dans quelle scène ?'],
      ["Enfermée avec un seul de tes personnages, j'ai intérêt à ce que ce soit lequel ?", 'Et lequel je devrais fuir ?'],
      ["Qu'est-ce que ton personnage cache à ceux qu'il aime pendant qu'il cherche la vérité ?", 'Et ça lui coûte quoi ?'],
    ],
    Ennemie: [
      ["Pourquoi ton personnage n'abandonne pas, alors que ce serait plus raisonnable ?", "Ça, c'est l'excuse. Et la vraie raison ?"],
      ['Jusqu\'où ton personnage principal est prêt à mal agir pour avoir raison ?', 'Et à quel moment il franchit la ligne ?'],
      ['À qui je ferai confiance trop vite, sans que tu me dises pourquoi ?', "Qu'est-ce qui me rassure chez cette personne ?"],
    ],
    Neutre: [
      ['Quelle question ton livre pose-t-il sur la justice ou la culpabilité ?', "Dans quelle scène la sent-on, sans dévoiler l'enquête ?"],
      ["Quelle blessure personnelle rend cette affaire différente des autres pour ton personnage ?", 'Comment le voit-on dans son comportement ?'],
      ['Quel lieu de ton histoire met mal à l\'aise, et pourquoi ?', "Que s'y passe-t-il en apparence ?"],
    ],
  },
  cosy: {
    Amie: [
      ["Je m'installe dans ton village demain. Qui vient sonner chez moi en premier, et pour savoir quoi ?", 'Et je devrais lui ouvrir ?'],
      ["Quelle qualité agaçante fait de ton enquêtrice ou de ton enquêteur quelqu'un de redoutable ?", 'Elle sert dans quelle scène ?'],
      ["Quel rituel, quel plat ou quel lieu de ton livre donne envie d'y rester malgré le crime ?", "Et qu'est-ce qui cloche dans ce décor ?"],
    ],
    Ennemie: [
      ['Pourquoi ton personnage se mêle d\'une enquête qui ne le regarde pas ?', "Et s'il se trompait de coupable, il ferait quoi ?"],
      ['Quel habitant paraît le plus gentil, et pourquoi je devrais m\'en méfier ou non ?', 'Sans me donner la solution, bien sûr.'],
      ["Tout le monde se connaît, et personne n'a rien vu. Qu'est-ce qu'ils préfèrent taire ?", 'Ils se protègent, ou ils protègent quelqu\'un ?'],
    ],
    Neutre: [
      ["Qu'est-ce que le crime révèle de cette petite communauté ?", 'Qui en est le plus bouleversé ?'],
      ["Que cherche vraiment ton personnage, en dehors de la solution de l'enquête ?", "Qui l'a compris avant lui ?"],
      ['Quelle vieille rancune continue de diviser les habitants ?', 'Comment se manifeste-t-elle au quotidien ?'],
    ],
  },
};
