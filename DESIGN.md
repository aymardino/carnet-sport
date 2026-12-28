---
name: Forge
description: Carnet d'entraînement et de nutrition, utilisé d'une main entre deux séries.
colors:
  braise: "#ff5b2e"
  braise-texte: "#ff6d43"
  encre-sur-braise: "#0a0a0b"
  fond: "#0a0a0b"
  surface: "#151517"
  commande: "#1f1f22"
  filet: "#29292d"
  contour: "#45454b"
  texte: "#f4f4f1"
  texte-doux: "#cfcfd2"
  texte-secondaire: "#a2a2a9"
  valeur-proposee: "#929299"
  retard: "#ffb020"
typography:
  display:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "38px"
    fontWeight: 700
    lineHeight: 1.04
  headline:
    fontFamily: "Barlow Condensed, Barlow, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  thumb: "4px"
  control: "6px"
  card: "6px"
spacing:
  row: "12px"
  page: "16px"
  section: "20px"
components:
  button-primary:
    backgroundColor: "{colors.braise}"
    textColor: "{colors.encre-sur-braise}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button:
    backgroundColor: "{colors.commande}"
    textColor: "{colors.texte}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  chip-on:
    backgroundColor: "{colors.texte}"
    textColor: "{colors.fond}"
    rounded: "{rounded.control}"
---

# Design System: Forge

## Overview

Forge se lit debout, en salle, téléphone dans une main. L'écran donne d'abord ce qu'il faut faire maintenant : la séance, la charge, le nombre de reps. Le reste est une liste.

Le style par défaut est **Clair** : fond blanc, un seul bleu, blocs gris très pâles. Les autres apparences, Sport, Classique et Carnet, gardent exactement les mêmes composants : elles changent seulement les valeurs des variables CSS, en haut de `src/styles.css`.

## Colors

- **Braise** (`--accent`) : ce qu'on peut faire maintenant, c'est-à-dire l'action principale, l'onglet et la semaine en cours. Texte noir dessus, jamais blanc.
- **Braise texte** (`--accent-text`) : la même couleur quand elle sert de texte sur le fond.
- **Fait = en couleur** : une série, un exercice d'échauffement, une étape ou un jour terminé passe en `--accent` ou sur fond `--ok`. L'étape où l'on est est en encre (`--text`).
- **Valeur proposée** (`--dim`) : charges et reps suggérées, exemples dans les champs. Contraste d'au moins 4,5:1 sur toutes les surfaces.
- **Retard** (`--orange`) : uniquement une séance à rattraper ou un dépassement.

**Une seule action orange par écran.** Les autres boutons utilisent `--card2`.

## Typography

Barlow Condensed pour les titres et les chiffres, Barlow pour le reste. Seuls les titres d'onglet (`.h1`) sont en capitales, et seulement en Sport et Classique. Rien sous 13 px dans l'interface (12 px dans les graphiques).

## Layout

Colonne unique de 560 px maximum, marges de 16 px. Les listes sont des lignes séparées par un filet, dans un bloc arrondi. Les chiffres clés tiennent dans une seule bande (`.stats`).

## Elevation & Depth

À plat. Pas d'ombre, pas de flou, pas de dégradé. Un panneau se détache par un voile et un filet.

## Shapes

16 px pour les blocs, 12 px pour les commandes, 10 px pour les vignettes, en Clair et en Sport. Chaque apparence a ses propres rayons.

## Components

- **Hauteurs minimales, jamais fixes** : 44 px au moins pour tout ce qui se touche, et le texte peut passer à la ligne si Android l'agrandit.
- **Panneaux** (`Sheet`, `useDialog`) : Échap ferme, le focus reste dedans puis revient d'où il vient, le titre sert de nom.
- **Planche anatomique** (`MuscleMap`) : montre le muscle travaillé. Elle remplace les icônes génériques.
- **Vignettes** : une séance montre ses muscles (`SessionMap`), un exercice ou un programme montre une photo.
- **Écran d'exercice**, de haut en bas : étapes numérotées, exécution sur fond blanc avec le muscle en couleur, nom, charge conseillée, trois repères ronds (reps, repos, séries), une seule ligne de saisie, historique. Pas de phrase d'explication. Les actions rares sont dans les trois boutons à droite de l'image.
- **Le repos se lit dans l'anneau du milieu**, qu'on touche pour le lancer ou le passer. Rien ne recouvre l'écran, rien ne défile tout seul quand on valide : les éléments ne bougent pas sous le doigt.
- **Images d'exercices** : dessins RepDB sur fond blanc (`src/data/drawings.ts`, `public/ex/`), sinon la photo d'origine. Toujours montrées en entier (`object-fit: contain`), jamais détourées ni recadrées, et rien ne les recouvre.
- **Bilan** : exercice par exercice, comparé à la dernière fois, puis la prochaine séance. Pas de pourcentage global.
- **Réglages** : une page par sujet, avec la valeur actuelle sous chaque ligne.
- **Photo de séance** : la photo d'abord, le texte dessous. Jamais de texte sur une photo.

## Do's and Don'ts

- Faire : écrire le nom de l'action (« Passer aux exercices », « Activer »).
- Faire : dire ce que l'appli a calculé, avec le chiffre.
- Faire : afficher le même chiffre partout (le poids vient toujours de `lastWeight`).
- Faire : écrire « charge max estimée », « effort sur 10 », pas « 1RM » ni « RPE ».
- Ne pas faire : petit titre au-dessus d'un titre, étiquette en capitales, tiret long entre deux mots.
- Ne pas faire : icône d'étincelles ou icône dans un carré coloré pour décorer une ligne.
- Ne pas faire : anneau de progression ailleurs que sur l'écran d'exercice et les calories du jour.
- Ne pas faire : phrases de motivation toutes faites.
- Ne pas faire : couleur écrite en dur dans un écran. Passer par une variable.
