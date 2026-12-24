# Vocalise — coach de chant

Web app installable (PWA) : un dossier de fichiers statiques, sans serveur ni base de données.

## Fichiers

Pas d'étape de compilation : le navigateur charge directement les modules JavaScript (`<script type="module">`).

| Dossier / fichier | Rôle |
|---|---|
| `index.html` | structure des écrans (HTML seul) |
| `css/` | `base.css` (couleurs, boutons, cartes), `views.css` (onglets), `exercise.css` (écran d'exercice), `overlays.css` (fenêtres, bandeaux) |
| `js/main.js` | point d'entrée : navigation, boutons, boucle d'animation |
| `js/version.js` | numéro de version de l'app |
| `js/audio/` | moteur audio (`engine`), sons joués (`synth`), micro (`mic`, `input`), **détection de la hauteur** (`pitch`) et **notation** (`grade`) |
| `js/exercises/` | un fichier par famille d'exercices : justesse, échauffements, chansons, tessiture |
| `js/views/` | contenu des onglets (accueil, listes, progrès et réglages) et éditeur de chansons (`editor`) |
| `js/ui/` | composants d'affichage : portée qui défile (`roll`), fenêtres (`dom`), résultats, icônes |
| `js/data/` | contenus : exercices, chansons, conseils, types de voix ; `usersongs` : format, export et import des chansons ajoutées |
| `js/store.js` | réglages et progrès, enregistrés dans le navigateur (`localStorage`) |
| `sw.js` | service worker : fonctionnement hors ligne + récupération des nouvelles versions |
| `manifest.webmanifest`, icônes | installation sur l'écran d'accueil |
| `tests/` | tests automatiques (Node) |

## Tests

```
npm test
```

(ou `node --test "tests/*.test.js"`, Node 20 ou plus, rien à installer.) Les tests vérifient :

- la détection de la hauteur sur des voix synthétiques : notes tenues, chant rapide, spectre de téléphone,
  piano qui fuit dans le micro, vrais sauts d'octave, **aucune fausse erreur d'octave** ;
- la notation : chant juste avec latence, chant faux d'un demi-ton, silence, glissando, **voix grave qui chante une octave plus bas** (comptée juste) ;
- une **voix humaine** (vibrato, attaques glissées, notes en avance ou en retard) est comptée juste, un demi-ton d'écart reste faux ;
- les chansons : durées, mesures, paroles ; les chansons ajoutées : export, import, fichiers abîmés ;
- la cohérence des fichiers : chaque import existe, et `sw.js` met bien en cache tous les fichiers de l'app.

## Notation du chant

`js/audio/grade.js` juge ce qu'une oreille entend, pas chaque image de la courbe :

- **vibrato** : on compare le centre de la note (moyenne sur un cycle, 0,18 s) ;
- **timing** : retard général estimé (0 à 0,6 s), puis jusqu'à ± 0,16 s d'avance ou de retard par note ;
- **attaque et fin de note** ignorées (glissements naturels) ;
- **diapason** : un décalage constant de toute la mélodie est pardonné jusqu'à 25 cents ;
- **points partiels** pour une note presque juste, zéro à partir de 90 cents.

Tolérances : 50, 35 et 25 cents selon le niveau (`LEVELS`), + 10 cents dans les chansons et les échauffements (+ 20 pour les glissés).
Repères : 50 cents et 50 à 100 ms sont les tolérances usuelles en transcription du chant ; un auditeur commence à entendre « faux » vers 20 à 40 cents.

## Chansons

Les chansons intégrées (`js/data/songs.js`) sont des créations originales ou des airs du domaine public : l'app étant publique, pas de tube protégé.
Chacun peut ajouter les siennes dans l'onglet Chansons. Elles restent dans le navigateur (`localStorage`) et s'exportent en fichier `.json` ;
l'import n'écrase jamais une chanson existante.

## Mise en ligne

Il faut une adresse **https** (obligatoire pour le micro et le service worker).
Par exemple Netlify : glisser le dossier sur https://app.netlify.com/drop, ou GitHub Pages.

Sur l'iPhone : ouvrir l'adresse dans Safari › Partager › « Sur l'écran d'accueil ».

## Publier une mise à jour

1. Dans `js/version.js`, augmenter `APP_VERSION` (par ex. `1.2.0` → `1.2.1`), et le même numéro dans le commentaire `const APP_VERSION='…'` en haut de `index.html` (lu par les anciennes installations ; un test vérifie qu'ils sont égaux).
2. Remettre le dossier sur le **même site** (Netlify : onglet *Deploys* du site › glisser le dossier ; GitHub Pages : push).

À l'ouverture de l'app, ou quand on y revient, elle compare sa version à celle du serveur.
Si elle est différente, un bandeau « Une nouvelle version est disponible » apparaît
(jamais pendant un exercice) ; « Mettre à jour » recharge l'app. Les progrès enregistrés sont conservés.

`sw.js` charge toujours les fichiers depuis le réseau quand c'est possible et ne sert le cache qu'hors ligne.
Seule règle : **tout nouveau fichier CSS ou JS doit être ajouté à la liste `SHELL` de `sw.js`** (un test le vérifie).

## Test en local sur ordinateur

Ouvrir `index.html` directement (`file://`) fait redemander le micro à chaque note.
Lancer plutôt un petit serveur dans le dossier :

```
python -m http.server 8000
```

(ou `npm run serve`), puis ouvrir http://localhost:8000.

Ajouter `#demo` à l'adresse permet d'essayer l'app avec une voix simulée quand le micro n'est pas disponible.
