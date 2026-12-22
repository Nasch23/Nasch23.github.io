---
name: style-nasch
description: Identité visuelle de Nasch (coucher de soleil orangé, lueur ambre, JetBrains Mono sur l'accueil, Nunito dans Sèche, ambiance lofi). À utiliser pour toute création ou modification d'interface dans ce dépôt, page d'accueil ou appli Sèche - couleurs, typo, composants, animations, icônes, graphiques.
---

# Style Nasch

Référence : la page d'accueil (`index.html`, `style.css`, `script.js` à la racine).
Relire `style.css` avant de créer un composant : en cas d'écart, c'est lui qui fait foi.

**L'ambiance** : fin de journée, chambre de dev, lofi. Fond presque noir mais chaud,
texte crème, et l'ambre comme une source de lumière. Calme et chaleureux, jamais agressif.

## Couleurs du site

| Rôle | Valeur |
|---|---|
| Fond, brun-noir | `#0a0500` |
| Voile sur image | `rgba(10,5,0,.52)` |
| Ambre, accent principal | `#f59e0b` |
| Orange, fin de dégradé | `#fb923c` |
| Crème dorée, accent clair | `#fde68a` |
| Texte | `#fde8c0` |
| Texte discret | `#a3794a` |
| Titres et icônes fortes | `#fff` |
| Lueur | `rgba(245,158,11, .4 à 1)` |

- Dégradé de marque : `linear-gradient(90deg, #f59e0b, #fb923c)`.
- Pas de gris bleuté ni de noir pur : les neutres tirent toujours vers le brun.
- Sur un fond ambre, le texte est `#0a0500` (contraste 9,5). Jamais blanc (2,1).

## Typo

**Page d'accueil : JetBrains Mono**
- Titre : 800, `letter-spacing: -.03em`, blanc, avec lueur.
- Petit label : 700, majuscules, `letter-spacing: .35em`. Texte secondaire : 300 italique.
- Clins d'œil de code : `//`, curseur `|` qui clignote.

**Sèche : Nunito** (choix de Nasch : la police à chasse fixe y était pénible à lire)
- `'Nunito', ui-rounded, system-ui, sans-serif`. Pas de majuscules forcées, pas de `//`.
- Titre 25px/800, titre de section 18px/800, texte 16-17px, détails 14px. Rien sous 12px.
- `letter-spacing` : au plus `-.01em`, sur les titres et grands chiffres.
- Chiffres alignés : `font-variant-numeric: tabular-nums`.

## Formes et lumière

- Le relief vient de la **lueur**, pas d'une ombre grise :
  `filter: drop-shadow(0 0 6px rgba(245,158,11,.55))` sur une icône, `box-shadow: 0 0 8px rgba(245,158,11,.7)` sur une barre.
- Au survol, la lueur passe à `0 0 14px rgba(245,158,11,1)` et l'élément grossit un peu (`scale(1.1)`).
- Barres : 4 px de haut sur l'accueil, rayon 99px, piste `rgba(255,255,255,.15)`, remplissage en dégradé de marque.
- Boutons d'icône sans fond ni bordure. Icônes SVG pleines en `currentColor`, pas d'emoji.
- Grain très léger (opacité .055) sur les grands fonds.

## Mouvement

- Courbe : `cubic-bezier(.22,1,.36,1)`. Transitions de .2 s, entrées de .6 s.
- Entrée : fondu avec montée de 18 px, éléments décalés d'environ .13 s.
- Boucles lentes (environ 3 s), une seule visible à la fois dans une appli.
- Toujours prévoir `@media (prefers-reduced-motion: reduce)` : ni boucle ni particules.

## Deux intensités

**Vitrine (page d'accueil)** : tout est permis. GIF plein écran, particules, machine à écrire,
curseur en croix, musique lancée après un clic.

**Appli (Sèche) : « Crépuscule »** (choix de Nasch : plus lofi, sans néon ni boutons en rectangles arrondis)
- **Mat** : aucune lueur, aucun `box-shadow`, aucun flou. Les règles de lumière ci-dessus ne valent que pour l'accueil.
- **Paysage** en SVG dans l'en-tête de chaque écran : ciel prune vers orange, soleil, toits, poteau et fils. Grain léger.
- **Pas de cadres** : les sections sont séparées par l'espace et un titre orange, pas par des boîtes.
- **Bouton principal** : pilule terre cuite, un seul par section. **Bouton secondaire** : texte souligné, sans fond.
- **Progression** : un soleil qui se remplit pour les protéines et les calories, une barre pour le reste.
- **Champs** : fond brun, trait en bas seulement. **Notes** : trait terre cuite à gauche.
- Pas de GIF, de son, de particules, d'animation en boucle ni de curseur personnalisé.
- Zones tactiles d'au moins 44 px. Champs à 16 px minimum, sinon iOS zoome.
- Hors ligne d'abord : aucune ressource externe. Police servie depuis le dépôt et présente dans `seche/sw.js`.

### Palette de Sèche

Les variables en tête de `seche/index.html` font foi : `--bg` brun, `--terra` boutons, `--amber` titres et protéines,
`--cream` calories, `--gluc` vert d'eau, `--lip` corail (sert aussi aux erreurs), `--dim` texte discret.

- Une macro garde la même couleur dans tous les écrans, toujours avec son nom écrit à côté.
- En changeant le haut du ciel, mettre à jour `theme-color` dans `seche/index.html` et `theme_color` dans `seche/manifest.json`.

## Avant de terminer

1. Contraste d'au moins 4,5 pour le texte, 3 pour les icônes et les graphiques.
2. Focus clavier visible, par exemple `outline: 2px solid #fde68a`.
3. Rendu vérifié à 375 px de large et sur ordinateur.
4. Mis à côté de la page d'accueil, l'écran semble venir de la même personne.
