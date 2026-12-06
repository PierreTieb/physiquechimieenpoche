# Physique Chimie en Poche

Les applis de physique-chimie du collège réunies dans une seule appli web :
Les Bases de la Chimie, Les Bases de la Physique, Les Ondes Sonores, L'Électricité, L'Énergie et Entraînement aux
conversions (modules de cours, dans cet ordre), puis Questions Scientifiques et Réalité augmentée (modules supplémentaires).

**Les Bases de la Physique** n'a pas de dossier d'origine à elle : c'est l'appli `Les Bases de la chimie` ouverte en
module physique (leçons et paillasses sur la matière : changements d'état, températures, gaz). `mettre_a_jour.py` en fait
une deuxième copie, `apps/physique`, avec `data-module="physique"` sur `<html>` (hors de l'appli : `index.html?physique`).
Le Challenge est commun aux deux modules (mêmes questions mélangées, mêmes meilleurs scores et médailles), et la
progression des leçons est enregistrée au même endroit. Les leçons d'un module se rangent par leur groupe
(`GROUPS` de `js/lessons-data.js`, champ `module`), les paillasses par leur module (`BENCHES` de `js/app.js`).

Les modules supplémentaires restent toujours **sous** les modules de cours, regroupés sous le petit texte
« Des applications supplémentaires pour les curieux ». Une nouvelle appli s'ajoute dans la bonne liste de `index.html`,
et dans `APPLIS` de `mettre_a_jour.py`.

## Organisation

- `index.html` et `portail/` : la page principale (encadrés illustrés des applis, fond de motifs pastel, lien de retour).
  `portail/encadre-questions.svg` : fond de « ? » de l'encadré Questions Scientifiques.
  `portail/encadre-realite.svg` : tableau noir et figures à la craie de l'encadré Réalité augmentée.
- `manifest.webmanifest` et `portail/icone-*.png` : nom et icône de l'appli quand elle est ajoutée à l'écran d'accueil du téléphone.
- Raccourci sur un PC : `Créer le raccourci bureau.bat` (Windows, via `portail/creer-raccourci.ps1`) ;
  `creer-raccourci-linux.sh` (Linux : clic droit dans le dossier > « Ouvrir dans un terminal », puis `bash creer-raccourci-linux.sh`).
  Les deux ouvrent l'appli dans sa propre fenêtre (Chrome, Chromium ou Edge) ; à relancer si le dossier est déplacé.
- `portail/stockage.js` (page principale) : demande au navigateur de protéger les données de tout le site.
  Accordée surtout à l'appli installée sur l'écran d'accueil (ou, sur Android, mise en favori ou souvent utilisée) ;
  jamais en navigation privée.
- `portail/clavier.js` (ajouté dans chaque copie) : sur iPhone et iPad, pas de zoom automatique quand on touche une case de texte ;
  l'élève peut toujours zoomer lui-même avec deux doigts.
- `apps/` : une copie de chaque appli. **Ne pas modifier ces fichiers à la main** : ils sont remplacés à chaque mise à jour.

## Trophées

Des accomplissements à débloquer en explorant toutes les applis, **uniquement dans Physique Chimie en poche**
(les applis d'origine ne contiennent aucun code de trophée). Bouton carré en haut à droite de la page principale.

- `portail/trophees.js` : la liste des trophées (titre, description, métal ; `secret: true` = « ??? »), la mémoire du téléphone,
  la notification de 3 s avec des confettis du métal, et les trophées tirés de ce qui est déjà enregistré (médailles, leçons, applis ouvertes).
  Le tri se fait tout seul : bronze, argent, or, platine, et dans chaque métal les trophées secrets en dernier.
- `portail/trophees/<appli>.js` : l'observateur de chaque appli, qui regarde ce qui se passe à l'écran et débloque les trophées.
  L'Énergie ne garde que le meilleur temps de son Challenge : son observateur calcule la médaille avec les seuils de l'appli
  et la note dans la mémoire des trophées (`Trophees.medaille`). Il lit aussi chaque espace de chaîne d'énergie
  (`Chaine.create` enveloppé, `paths()`) pour « Recyclage » et « Unlimited power ! ».
- `portail/trophees-page.js` : le bouton et la liste sur la page principale.
- `mettre_a_jour.py` ajoute ces scripts dans chaque copie et vérifie que ce que chaque observateur surveille existe encore
  dans l'appli d'origine (liste `SURVEILLE`) : si une appli change, le script signale le trophée qui ne pourra plus être gagné.

## Mettre à jour après avoir validé une petite appli

1. Faire et tester les changements dans le dossier de la petite appli (par exemple `Electricité`).
2. Double-cliquer sur `Mettre à jour les applis.bat` : toutes les applis sont recopiées dans `apps/`
   (ou seulement certaines : `python mettre_a_jour.py chimie ondes`), avec le lien « ← Choix d'application » ajouté en haut de leur page d'accueil.
   Le lien de la page principale vers chaque appli mise à jour reçoit une date (`?v=…`) : les téléphones, qui gardent
   longtemps les pages en mémoire, rechargent alors la nouvelle version de l'appli.
3. Vérifier en ouvrant `index.html`, puis envoyer sur GitHub (commit + push).
