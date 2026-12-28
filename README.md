# Forge

Forge — suivi de séances de sport, gratuit, sans compte : **tes données restent sur ton téléphone**.
*Free workout tracker, no account: your data stays on your phone. English version below.*

## Ce que fait l'appli

- **922 exercices** en français et en anglais, avec photos (démo animée en 2 positions), muscles travaillés (carte du corps), consignes et lien vers les vidéos YouTube.
- **49 séances et 16 programmes prêts à l'emploi** : Sèche 5 jours, Push Pull Legs, Haut/Bas, Full body débutant, Force 5×5, Split 5 jours, Spécial bras, Fessiers, Maison haltères, Calisthénie, Tractions & dips, Kettlebell, HIIT, Course 5 km, Abdos, Mobilité.
- **Onglet Séances = tes entraînements** : ton programme, tes programmes et tes séances. « Ajouter un entraînement » : choisis un objectif (sèche, muscle, force…), une zone (bras, pecs, jambes…) ou un style (HIIT, poids du corps, maison), puis ton niveau, et l'appli propose les programmes et séances adaptés.
- **Créateur de séances et de programmes** : exercices, séries, fourchettes de répétitions, charges, repos, supersets, échauffement, jours de la semaine, phases.
- **Séance ratée ? Rattrapage** : une séance de la semaine pas faite est proposée le jour suivant et la semaine se décale (désactivable dans les Réglages). Bouton « Ma semaine » pour choisir une autre séance.
- **Coach de progression automatique** (double progression) : toutes les séries en haut de la fourchette → l'appli propose la charge suivante ; sinon, elle vise une répétition de plus.
- **Phases intégrées** : décharge (séries ÷ 2, charges −10 %), pause régime, calendrier des semaines.
- **Séance en cours** : saisie rapide « 80 x 6 », valeurs proposées validées d'un appui, chrono de repos avec son et vibration, écran toujours allumé, remplacement d'exercice, effort ressenti, notes, prochaine série affichée pendant le repos.
- **Suivi du corps** : pesées, moyenne par semaine, écart, tour de taille, objectif de poids.
- **Records et historique** : charge max estimée, meilleure série, courbes par exercice.
- **Coach IA (Claude)** : génère un programme complet à partir de ton profil, de ton objectif et de ton matériel.
- **Nutrition** (onglet Nutrition) : objectif calorique et macros calculés pour toi (Mifflin-St Jeor), journal par repas, ~140 aliments de base (dont plantain, attiéké, igname, foufou…), recherche et **scan de code-barres** via Open Food Facts, favoris, repas enregistrés, eau.
  - **Glucides selon les séances** : plus de glucides les jours d'entraînement, moins les jours de repos, même total sur la semaine. Pendant une « pause régime » du programme, les calories passent au maintien.
  - **Objectif auto selon la pesée** : chaque lundi, le coach compare ta moyenne de poids des deux semaines précédentes à ton rythme visé et propose ±120 kcal.
  - **Photo du repas (IA)** et **plan de repas IA** avec liste de courses, selon tes préférences (halal, végétarien, cuisine africaine, budget…), avec ta clé API.
- **4 apparences** (Réglages → Profil et apparence) : Clair (blanc et bleu, par défaut), Sport, Classique, Carnet.
- **Hors ligne** et installable sur l'écran d'accueil (PWA). Français / anglais.

## Tes données

Pas de compte : au premier lancement, l'appli demande seulement le prénom, gardé sur le téléphone. Chaque personne qui ouvre le lien a donc sa propre appli, vide, sur son propre téléphone.
Tout est enregistré dans le navigateur du téléphone (IndexedDB). Rien ne part sur un serveur, à part les demandes au coach IA envoyées à Anthropic avec ta clé, et la sauvegarde Google Drive si tu l'actives.

- **Sauvegarde automatique Google Drive** (Réglages) : après chaque séance, un fichier « Forge — sauvegarde.json » est mis à jour dans ton propre Drive. L'appli ne voit que ce fichier (portée `drive.file`).
- **Sauvegarde manuelle** : Réglages → Sauvegarde → Exporter, puis Importer sur un autre téléphone.

### Activer Google Drive (une seule fois, gratuit)

1. [console.cloud.google.com](https://console.cloud.google.com) → créer un projet « Forge ».
2. *API et services → Bibliothèque* → activer **Google Drive API**.
3. *Écran de consentement OAuth* → type **Externe**, nom « Forge », ton e-mail ; portée `.../auth/drive.file` ; ajoute ton adresse Gmail dans les utilisateurs test (ou publie l'application).
4. *Identifiants → Créer → ID client OAuth → Application Web* → origines JavaScript autorisées : `https://aymardino.github.io` et `http://localhost:5173`.
5. Mets l'ID client (`….apps.googleusercontent.com`) dans `.env.production` : `VITE_GOOGLE_CLIENT_ID=…`. Cet identifiant n'est pas un secret.

## Lancer en local

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # version de production dans dist/
```

## Déployer gratuitement

L'appli est un site statique : aucun serveur à payer.

**GitHub Pages (déjà configuré)**
1. Sur GitHub : *Settings → Pages → Build and deployment → Source : GitHub Actions*.
2. Chaque `git push` sur `main` publie l'appli sur `https://<ton-pseudo>.github.io/carnet-sport/`.

**Vercel ou Netlify** (marche aussi avec un dépôt privé)
- Importer le dépôt, commande de build `npm run build`, dossier publié `dist`.

**Installer sur le téléphone**
- Android (Chrome) : ouvrir le lien → menu ⋮ → *Installer l'application*.
- iPhone (Safari) : bouton Partager → *Sur l'écran d'accueil*.

## Coach IA et clé API

La clé API Anthropic se colle dans **Réglages → Coach IA**. Elle reste sur le téléphone et n'est jamais exportée.
⚠️ Ne mets **jamais** de clé dans le code : le dépôt est public.
Pour ouvrir le coach IA à d'autres personnes sans partager ta clé, il faudra un petit relais (par exemple un Cloudflare Worker gratuit) qui garde la clé secrète et limite le nombre d'appels.

## Données d'exercices

Règles de design : voir [DESIGN.md](DESIGN.md).

Planches anatomiques : [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter), licence MIT (texte dans `src/data/body.ts`).

Consignes en français (`src/data/instructions-fr.ts`, 161 exercices) : rédigées pour Forge. Dessins d'exercices (`public/ex/`, 320 exercices) : Exercise data by [RepDB](https://repdb.co), licence dans `public/ex/LICENCE.txt`. Photos d'origine et consignes en anglais : [free-exercise-db](https://github.com/yuhonas/free-exercise-db), domaine public (Unlicense, voir `scripts/free-exercise-db.LICENSE`).
Traductions françaises : `scripts/noms-fr.txt`. Pour régénérer `src/data/exercises.json` : `npm run data`.

Recettes (`src/data/recipes.ts`) : calories calculées depuis les ingrédients. Photos d'illustration : Wikimedia Commons, auteur et licence dans `src/data/recipe-photos.ts` et sur chaque fiche.

Produits du commerce : [Open Food Facts](https://world.openfoodfacts.org) (ODbL), interrogé directement depuis le téléphone. Aliments de base (`src/data/foods.ts`) : valeurs moyennes indicatives.

---

## English

Forge is a free, offline-first workout tracker (PWA) in English and French: 922 exercises with photos and muscle maps, 49 ready-made sessions and 16 programs, a session and program builder, an automatic double-progression coach, deload phases, rest timer, body-weight tracking, records, and an AI coach powered by Claude (bring your own Anthropic API key, stored on the device only). It also includes a full nutrition diary: personal calorie and macro targets, carb cycling around training days, weekly auto-adjustment from your weigh-ins, food search and barcode scanning (Open Food Facts), AI meal-photo estimates and AI meal plans with a shopping list.

Run locally with `npm install && npm run dev`. Deploy for free with GitHub Pages (Settings → Pages → Source: GitHub Actions), Vercel or Netlify (build `npm run build`, output `dist`).

All data stays in the browser on your device. Export a backup from Settings from time to time.
