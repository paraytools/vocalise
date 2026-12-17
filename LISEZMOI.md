# Vocalise — coach de chant

Web app installable (PWA) : un dossier de fichiers statiques, sans serveur ni base de données.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | toute l'app (HTML, CSS, JS) |
| `sw.js` | service worker : fonctionnement hors ligne + récupération des nouvelles versions |
| `manifest.webmanifest` | nom, couleurs et icônes pour l'installation |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | icônes (Android, iPhone) |

## Mise en ligne

Il faut une adresse **https** (obligatoire pour le micro et le service worker).
Par exemple Netlify : glisser le dossier sur https://app.netlify.com/drop, ou GitHub Pages.

Sur l'iPhone : ouvrir l'adresse dans Safari › Partager › « Sur l'écran d'accueil ».

## Publier une mise à jour

1. Dans `index.html`, augmenter `const APP_VERSION='1.0.0'` (par ex. `1.0.1`).
2. Remettre le dossier sur le **même site** (Netlify : onglet *Deploys* du site › glisser le dossier ; GitHub Pages : push).

À l'ouverture de l'app, ou quand on y revient, elle compare sa version à celle du serveur.
Si elle est différente, un bandeau « Une nouvelle version est disponible » apparaît
(jamais pendant un exercice) ; « Mettre à jour » recharge l'app. Les progrès enregistrés sont conservés.

`sw.js` n'a pas besoin d'être modifié : il charge toujours les fichiers depuis le réseau quand c'est possible
et ne sert le cache qu'hors ligne.

## Test en local sur ordinateur

Ouvrir `index.html` directement (`file://`) fait redemander le micro à chaque note.
Lancer plutôt un petit serveur dans le dossier :

```
python -m http.server 8000
```

puis ouvrir http://localhost:8000.

Ajouter `#demo` à l'adresse permet d'essayer l'app avec une voix simulée quand le micro n'est pas disponible.
