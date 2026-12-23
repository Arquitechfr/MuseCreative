# Muse Créative

> `CLAUDE.md` dans ce dossier est un lien symbolique vers `AGENTS.md` : ce fichier est la source canonique, toute modification se fait ici uniquement.

Une muse interviewe l'autrice sur son livre, et ses réponses deviennent ses posts. Trois parcours : découverte sans compte, compte gratuit, offre payante.

App React 19 + Vite (`src/`) servie par un serveur Express (`server.ts` et `server/`) :

- `src/commun/` : types, muses, questions et calcul du calendrier, partagés entre le site et le serveur.
- `server/api.ts` : toutes les routes. `server/ia.ts` : consignes et appels à Scaleway. `server/taches.ts` : emails programmés.
- Le navigateur n'utilise Firebase que pour la connexion. Toutes les données passent par le serveur (`comptes/{uid}` dans Firestore), pour que l'offre et les limites ne puissent pas être contournées.
- `docs/mise-en-ligne.md` : variables à renseigner et ordre des étapes.

## Commandes de dev

Gestionnaire de paquets : **pnpm** uniquement.

```bash
pnpm install         # dépendances (met à jour pnpm-lock.yaml)
pnpm dev             # serveur Express + Vite en middleware (tsx server.ts), port 9102 par défaut
pnpm lint            # vérification des types (tsc --noEmit)
pnpm test            # tests (calendrier, limites, IA, emails programmés)
pnpm build           # vite build + bundle esbuild du serveur → dist/server.cjs
pnpm start           # lance le build de prod en local (node dist/server.cjs)
```

Variables d'environnement locales : copier `.env.example` en `.env` (jamais commité).

## Déploiement

Depuis le 02/12/2026, la production est déployée par **Coolify** (self-hosted sur le serveur ArquiTech, app `musecreative`), connecté à GitHub. Coolify a remplacé Dokploy.

- **Chaque push sur `main` déclenche un build + déploiement en production** (musecreative.fr et www.musecreative.fr). Il n'y a pas de préproduction : tout ce qui arrive sur `main` part en prod, y compris un changement de doc. Travailler sur une branche (`feat/`, `fix/`, `refactor/`) et fusionner quand c'est prêt.
- **Build (Railpack)** : Node 22.
  - installation : `npx -y pnpm@12.11.2 install --frozen-lockfile`
  - build : `npx -y pnpm@12.11.2 run build`
  - démarrage : `node dist/server.cjs`, `PORT=9102`
- `pnpm-lock.yaml` doit toujours être commité et à jour (sinon `--frozen-lockfile` fait échouer le build).
- Ne pas ajouter de champ `packageManager` ou `engines` dans `package.json` sans le signaler : le build de production est prévu pour pnpm 12.11.2.
- **Variables d'environnement de prod** : gérées dans Coolify (app `musecreative`), pas dans un `.env` sur le serveur. Les `VITE_*` (ex. `VITE_FIREBASE_*`) sont injectées **au build** : toute nouvelle variable `VITE_*` doit être ajoutée dans Coolify **avant** le push qui l'utilise.
- **Health check** : Coolify vérifie `GET /api/health` (doit répondre 200). Ne pas supprimer cette route ni la rendre dépendante d'un service externe (Firebase, Brevo…).
- **Sans coupure** : la nouvelle version démarre, doit être saine, puis remplace l'ancienne ; en cas d'échec, l'ancienne reste en ligne. Les deux versions coexistent quelques secondes : éviter tout traitement au démarrage qui suppose une instance unique.
- **Interdit** : FTP, SSH, `pm2 start` / `pm2 reload`, archives de déploiement.

## Typographie

- Jamais de tiret cadratin (U+2014), de barre horizontale (U+2015) ni de demi-cadratin entouré d'espaces (U+2013) dans le code, les commentaires, la doc, les textes d'UI, les messages de commit et de PR. Selon le rôle du tiret : virgules, deux-points, parenthèses ou deux phrases. Ne pas le remplacer par un trait d'union entouré d'espaces : reformuler. Plages numériques : `10-20` ou « de 10 à 20 ».
- Les tirets déjà présents ne bloquent pas : les corriger seulement dans les lignes déjà modifiées.
- `.slopguardrc.json` configure le scanner et les hooks anti-slop pour ce dépôt (chemins ignorés, règles coupées).

## Mémoire & Base de connaissances Obsidian (Priorité absolue)

- **Priorité absolue** : La mémoire Obsidian est la source de vérité principale et prioritaire sur l'ensemble pour tous les agents.
- **Emplacement du coffre** : `/mnt/Externe/Projets/Obsidian/ArquiTech/MuseCreative/`
- **Accès** : lecture directe des fichiers Markdown en local, écriture uniquement par MCP.
  1. MCP local : port 27123 / HTTPS 27124.
  2. MCP externe : `https://brain.arquitech.fr/mcp/` (authentification Doppler `OBSIDIAN_MCP_EXTERNE`, projet `claude`, config `prd`).
- **Principe d'inscription** : Toutes les modifications majeures (décisions d'architecture, intégrations API, modules IA/génération, déploiements Coolify) doivent être inscrites dans Obsidian.
- **Cadence** : Pas immédiatement à chaque micro-modification en cours de route, mais après la validation d'une grosse modification (fonctionnalité validée, jalon atteint, tests passants).
- **Autonomie de l'agent** : L'agent met à jour `Journal des Evolutions.md`, les ADR, la documentation et supprime ou archive les éléments obsolètes de façon autonome sans attendre d'ordre explicite.
- **Outils** : skill `obsidian`.
