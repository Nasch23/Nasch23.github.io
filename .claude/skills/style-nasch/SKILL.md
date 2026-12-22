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
- Titre 22px/800, titre de carte 16px/800, texte 15-16px, détails 13px. Rien sous 12px.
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

**Appli (Sèche)** : même palette, mais une police plus douce : la lecture passe d'abord.
- Pas de GIF, de son, de particules ni de curseur personnalisé.
- Lueur réservée à l'essentiel : anneau de progression, onglet actif, bouton principal.
- Zones tactiles d'au moins 44 px. Champs à 16 px minimum, sinon iOS zoome.
- Hors ligne d'abord : aucune ressource externe. La police est servie depuis le dépôt et ajoutée
  au cache de `seche/sw.js`, pas chargée depuis Google Fonts.

### Extension de palette pour l'appli

Ces valeurs ne viennent pas du site : elles le prolongent pour les cartes et les graphiques.

```css
:root{
  --bg:#0a0500; --card:#1a1008; --card2:#251709; --line:#3a2612;
  --txt:#fde8c0; --dim:#c49a68;
  --prot:#f59e0b;  /* donnée principale */
  --kcal:#fde68a;
  --gluc:#7fb3a6;  /* vert d'eau */
  --lip:#e8705a;   /* corail, sert aussi aux erreurs */
}
```

- `--dim` est plus clair que le `#a3794a` du site, trop juste en petit texte sur une carte (4,5 à 4,8).
- Une macro garde la même couleur dans tous les écrans, toujours avec son nom écrit à côté.
- En changeant le fond, mettre à jour `theme-color` dans `seche/index.html`, ainsi que
  `background_color`, `theme_color` et les icônes de `seche/manifest.json`.

## Avant de terminer

1. Contraste d'au moins 4,5 pour le texte, 3 pour les icônes et les graphiques.
2. Focus clavier visible, par exemple `outline: 2px solid #fde68a`.
3. Rendu vérifié à 375 px de large et sur ordinateur.
4. Mis à côté de la page d'accueil, l'écran semble venir de la même personne.
