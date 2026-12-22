---
name: test-synchro
description: Teste la synchro GitHub, la fusion des données et la saisie de l'appli Sèche avec des appareils simulés et un faux GitHub. À lancer après toute modification du JavaScript de seche/index.html et avant chaque publication sur main.
---

# Test de la synchro Sèche

```sh
node .claude/skills/test-synchro/test-synchro.js
```

Le script prend `seche/index.html` par défaut. Pour tester un autre fichier, passer son chemin en argument.
Il lui faut seulement Node : ni réseau, ni jeton, ni vraies données. Code de sortie 0 si tout passe.

## Fonctionnement

Il extrait le `<script>` de la page et l'exécute dans des contextes isolés, un par appareil,
avec un DOM minimal. `hub()` joue GitHub, `dev(h, donnees)` crée un appareil, `idle()` laisse finir la synchro.

## Règles

- Un échec bloque la publication. Corriger l'appli, pas le test, sauf si le comportement voulu a changé.
- Pour un bug de synchro ou de données : écrire d'abord le scénario qui échoue, puis corriger.
- Une évolution du format des données demande un scénario qui part d'anciennes données.
- Chaque scénario crée son propre `hub()` : ils tournent en parallèle et ne partagent rien.

## Limites

Le DOM est factice : l'affichage, le service worker et le vrai GitHub ne sont pas testés.
Vérifier aussi la page dans un navigateur, en remplaçant `fetch` par un faux.
Ne jamais utiliser le vrai jeton ni le vrai dépôt de données pour un test.
