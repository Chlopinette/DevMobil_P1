# Recherche de chemin sur grille

Application interactive en JavaScript (HTML5 Canvas et ES Modules) mettant en scène une étoile qui se déplace sur un terrain généré par automate cellulaire.

## Règles et possibilités

* **Déplacement** : un clic sur une case praticable calcule un chemin vers la cible et anime l'étoile case par case avec une traînée.
* **Cases non praticables** : un clic sur un mur ou une zone inaccessible bloque le déplacement et déclenche une courte vibration de refus sur l'étoile.
* **Régénération** : la touche `R` ou le bouton dédié génère un nouveau terrain et replace l'étoile sur une case praticable.
* **Thèmes (`Starlight` / `Dark Star`)** : la touche `D` ou le bouton dédié change l'ambiance visuelle, la vitesse de déplacement et l'éclairage (avec un halo autour de l'étoile en mode sombre).

## Lancement du projet

Le projet utilise des modules ES (`import`). Ouvrir le dossier dans un serveur local (par exemple **Live Server** dans VS Code), puis lancer `index.html`.