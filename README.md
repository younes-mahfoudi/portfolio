# Wet Plaster

The portfolio of Younes Mahfoudi, built as a museum you walk through: seven rooms in 3D, five projects cast in white plaster, and a cursor that works as a video projector.

**[Visit in English](https://younes-mahfoudi.github.io/portfolio/en/)** · **[Visiter en français](https://younes-mahfoudi.github.io/portfolio/)**

The French title is *Essuyer les plâtres*, literally "to wipe the plaster": to go first, before things quite work.

## How to visit

- Scroll to walk, drag to look around. Every room has something behind you.
- Move the cursor to move the projector, and click a work to make it react.
- On a keyboard, the left and right arrows turn your head.
- The "Text version" button gives the main content without 3D. It also takes over when WebGL is not available.

## How it works

There is no build step: the browser loads the files of this repository as they are. The only library is Three.js, included in `vendor/`.

| Path | What it holds |
|---|---|
| `index.html`, `en/index.html` | The page and its copy, in French and in English |
| `css/style.css` | The layout, shared by both languages |
| `js/main.js` | The visit: walking, turning your head, the projector, the final image |
| `js/museum.js` | The architecture: rooms, vaults, floors and plaster |
| `js/works.js` | The casts, and what the projector paints on them |
| `js/surroundings.js` | What stands around the visitor in each room |
| `js/strings.js` | The words drawn in 3D and on the buttons, in both languages |
| `data/` | Film color tables, letter outlines, the veil, the face and the timing of the voices |

A few details worth a look:

- **Projection mapping.** Each work paints a 2D canvas, which a spotlight then casts as a texture. `P(x, y, z)` gives the pixel that lands on a given point of the cast, so the image fits the relief.
- **Real prints.** In the film room, the photos are rendered through the lens of the camera on display, then graded with color tables derived from [chdk-film-simulation](https://github.com/younes-mahfoudi/chdk-film-simulation).
- **Steady frame rate.** Static parts are merged by material, only nearby rooms are drawn, and the resolution drops before the frame rate does.
- **Reduced motion.** With that system setting on, the set stands still and every button keeps its effect.

## Run it locally

```
python -m http.server
```

Then open http://localhost:8000/ for French, or http://localhost:8000/en/ for English.

## Edit the text

Change the same sentence in `index.html` and `en/index.html`. Words that appear inside the 3D scene are in `js/strings.js`.

## Credits

- Film color tables (`data/films.js`): based on spektrafilm by Andrea Volpato, CC BY-SA 4.0.
- Lettering: Federo and Ysabeau Office, SIL Open Font License (see `fonts/`).
- Three.js: MIT License (see `vendor/`).
- The voices in the Reveal room are synthetic, and the faces are imaginary.
