# Mettre en ligne « l'interview des muses »

La branche `feat/interview-des-muses` remplace tout le site. Ne pas la fusionner sur `main` avant l'étape 1 : sans ces clés, les visiteuses verraient le site mais aucune interview n'aboutirait.

## 1. Avant de fusionner, dans Coolify (application `musecreative`)

| Variable | Où la trouver |
|---|---|
| `SCALEWAY_API_KEY` | Console Scaleway, clé API avec accès à Generative APIs. De préférence une clé propre à Muse. |
| `FIREBASE_SERVICE_ACCOUNT` | Console Firebase du projet Muse, Paramètres, Comptes de service, « Générer une nouvelle clé privée ». Coller le JSON, ou sa version base64. |
| `TESTEUSES` | Adresses Google des testeuses, séparées par des virgules. |

Les variables Firebase `VITE_*` et Brevo déjà en place ne changent pas.

Si `FIREBASE_SERVICE_ACCOUNT`, `SCALEWAY_API_KEY` ou `BREVO_API_KEY` manque ou est illisible, le serveur refuse de démarrer, écrit le nom du réglage dans les journaux, et Coolify garde l'ancienne version en ligne.

Vérifier aussi les règles Firestore. Le serveur est le seul à lire et écrire `comptes` et `rappels` ; le navigateur n'accède plus à Firestore. Les règles doivent donc refuser ces deux collections aux navigateurs. Le plus simple :

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} { allow read, write: if false; }
  }
}
```

Publier ces règles juste après la mise en ligne : l'ancienne version du site lit encore Firestore depuis le navigateur.

## 2. Fusionner sur `main`

Coolify construit et déploie. Contrôler ensuite : une interview sans compte avec ses 3 idées à l'écran, la création d'un compte juste après, une interview gratuite, puis le compte d'une testeuse.

## 3. Plus tard, pour ouvrir le paiement

1. Décider du prix, publier des conditions générales de vente (avec la limite de 20 questions par jour) et ajouter leur lien sur la page de paiement.
2. Dans Stripe, créer le produit et son prix, en abonnement ou en une fois : le site s'adapte.
3. Activer le portail client, et créer un webhook vers `https://musecreative.fr/api/stripe` pour : `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`.
4. Faire un achat complet avec les clés de test, puis renseigner `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` et `PAIEMENT_OUVERT=oui`.

## Ce qui est conservé

- Les 117 idées : `archives/idees-de-contenu.ts`. Elles ne sont plus dans le site.
- Les anciens favoris restent dans Firestore (`users/{uid}/favorites`), sans page pour les voir. Ils sont effacés si l'autrice supprime son compte.
