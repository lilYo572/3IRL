# 3IRL — Three Nights at Chez Moi

Jeu de surveillance nocturne dans le navigateur (ordinateur, téléphone, manette).
Projet de fans, parodie non officielle, inspirée de *Five Nights at Freddy's* de Scott Cawthon.
IMAGINe Studio & HwR Engine.

Site statique, sans installation : `index.html` est la page d'accueil. Il fonctionne tel quel sur
Netlify ou GitHub Pages.

## Version 1.0.3

**Nouveautés**
- Menu pause : bouton II, touches Échap ou P, Start sur manette. Reprendre, recommencer, régler les volumes, revenir au menu.
- Pause automatique quand on change d'onglet ou quand le téléphone se verrouille.
- « Nuit suivante » à la fin des nuits 1 et 2, « Recommencer la nuit » après un Game Over.

**Corrections**
- Nuits 2 et 3 : la nuit démarrait deux fois (heure qui saute, deux fois plus de pannes).
- L'alarme ne sonne plus après un Game Over ; le son de l'écran de mort est de retour.
- Le jumpscare de Brad s'affiche enfin sur Chrome, Firefox et Android (la vidéo n'était lisible que sur Safari).
- Mama Coco n'attaque plus trop tôt, et peut être repoussée en mode « No Camera ».
- La caméra se coupe dès la panne et revient dès la réparation ; la neige « Pas d'image » reste animée.
- Les volumes des options fonctionnent pendant les nuits. L'ambiance de la nuit 3 revient après l'appel.
- « Continue » n'affiche plus « nuit NaN ». Nightmare ne s'affiche plus comme une Custom Night.
- Manette : options accessibles, et la fenêtre Nightmare ne se valide plus toute seule.
- Succès « Voyeur » et « moins de 2 minutes » de nouveau possibles.
- Téléphone tenu droit : la liste des pièces prend toute la largeur.
- Jeu deux fois plus léger : photos et vidéo réencodées.

## Mettre à jour le site

À chaque modification, augmenter le numéro dans `sw.js` (`CACHE` et `VERSION`) et le `?v=…` des pages `.html`,
sinon les joueurs gardent l'ancienne version en mémoire.
