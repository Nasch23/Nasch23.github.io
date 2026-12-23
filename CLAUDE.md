# Nasch23.github.io

Site perso de Nasch et appli de suivi « Sèche ». Répondre en français ; textes d'interface et commits en français.

## Structure

- Racine : page d'accueil (`index.html`, `style.css`, `script.js`).
- `seche/` : appli hors ligne installable. Tout est dans `seche/index.html`, avec `sw.js` et `manifest.json`.
- HTML, CSS et JS simples : pas de framework, de dépendance ni de compilation.

## Publication

- `main` est publié automatiquement par GitHub Pages : tout ce qui y arrive est en ligne.
- Une branche par changement. Demander l'accord de Nasch avant de fusionner ou de pousser sur `main`.
- Après la mise en ligne, vérifier que la page servie est bien la nouvelle.

## Navigateurs

Nasch utilise Sèche sur iPhone : tout doit marcher dans Safari iOS et en appli ajoutée à l'écran d'accueil.
Les nouveautés web sont permises si la page reste utilisable sans elles.

## Appli Sèche

- À chaque modification publiée, augmenter `CACHE` dans `seche/sw.js` (`seche-v10`, puis `seche-v11`…).
- L'appli doit marcher sans réseau : aucune ressource externe, tout nouveau fichier va dans `SHELL`.
- Données dans `localStorage` : `seche-v1` (suivi) et `seche-gh` (réglages de synchro, dont le jeton). Ne pas renommer ces clés.
- Les données déjà enregistrées, locales ou distantes, doivent toujours rester lisibles. Un nouveau champ a une valeur par défaut.
- `merge()` ne recopie que les champs qu'elle connaît : y ajouter tout nouveau champ, sinon la synchro l'efface.
- Objectifs et pesées portent une date de modification (`goalsAt`, `weightsAt`) : la mettre à jour avec `stamp()`.
- Un repas ajouté ou modifié reçoit une date `at`, avec `stamp()`.
- Une pesée supprimée garde sa date dans `weightsAt` : c'est ce qui transmet la suppression aux autres appareils.
- `fib` (fibres) absent ou `null` dans un repas veut dire « pas noté », pas zéro : ces repas sont exclus des moyennes.
- Un repas supprimé laisse son `id` dans `deleted`, sinon il revient à la synchro suivante.
- Un fichier distant illisible n'est jamais écrasé.
- « Mes habituels » est calculé depuis les repas notés (`habits()`), sans stockage à part. La portion est dans la description : « (½) » ou « (×2) ».
- Le collage depuis Claude (`parseText`) et la consigne affichée dans Réglages (`CONSIGNE`) vont ensemble : changer l'un oblige à vérifier l'autre.
- Le texte saisi passe par `esc()` avant tout `innerHTML`.

## Confidentialité

Le dépôt est public. Ne jamais y mettre de jeton, de données de suivi (repas, poids) ni d'export JSON,
même dans un test ou une capture.

## Skills

- `style-nasch` : avant toute modification visuelle.
- `modern-web-guidance` : avant d'écrire du HTML, du CSS ou du JS côté navigateur.
- `test-synchro` : après toute modification du JavaScript de Sèche et avant de publier.
