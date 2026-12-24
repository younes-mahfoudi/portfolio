# Essuyer les plâtres

Le portfolio de Younes Mahfoudi, à visiter comme un musée : sept salles en 3D, cinq projets moulés en plâtre, et un curseur qui sert de vidéoprojecteur.

**[Visiter](https://younes-mahfoudi.github.io/portfolio/)**

On fait défiler pour avancer et on glisse pour regarder autour de soi. Le bouton « Version texte » donne le même contenu sans 3D.

## Technique

- Three.js, sans étape de construction : le navigateur charge directement les fichiers de ce dépôt.
- Tout est modélisé en code. Les tirages photo sont rendus depuis l'objectif de l'appareil exposé, puis passés dans les tables de couleur de [chdk-film-simulation](https://github.com/younes-mahfoudi/chdk-film-simulation).
- Clavier, écran tactile et réglage « réduire les animations » pris en charge.

Pour l'ouvrir en local :

```
python -m http.server
```

## Crédits

- Tables de pellicule (`data/films.js`) : d'après spektrafilm d'Andrea Volpato, CC BY-SA 4.0.
- Lettres : Federo et Ysabeau Office, SIL Open Font License (`fonts/`).
- Three.js : licence MIT (`vendor/`).
- La voix de la salle Reveal est synthétique, et les visages sont imaginaires.
