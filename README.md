<div align="center">

# Your Constellation

**Type a name. Turn over its card.**

### [Open constellation.eshita.dev](https://constellation.eshita.dev)

<img src="docs/preview.png" width="820" alt="Two tarot cards, Luna the Stag and Theo the Koi, each with its name drawn as stars" />

</div>

Every name has its own constellation, made of real stars you can go outside and find, and one of twelve creatures to go with it. Put two names side by side and their cards get a score. It is free, with no account, ads, or tracking.

## What is here

- **The book:** a leather cover opens on the hill. Turn the pages of the bestiary to meet all twelve creatures. Watch the margins.
- **The hill:** a night scene with tonight's real Moon phase. Click the sky, the Moon, the fox, or the snail. Turn the star dial to wind the night on.
- **The cards:** the same name always gives the same card. Save it as a picture or a short video with its tune, share it, or invite someone to add theirs.
- **The observatory:** see where your constellation is tonight from your town, and which way to face. Walk round it, and it falls apart, because its stars are at very different distances. Wind on a hundred thousand years, and watch them wander off. Type the year you were born to meet a star whose light left then.
- **The bedtime story:** how your creature came to be in the sky, in a six page picture book, with your own stars in it. The second person comes too, or a guest does. The pictures pop up, and answer if you poke them. There is a lullaby made from your names. Print it on one sheet, and it folds into a pocket book.
- **The tune:** each letter of a name is a note on a music box. Two names play a duet.
- **The star map:** the real sky for any date and place from 1900 to 2100, as a poster in six colours and five designs. PNG and true-size PDF, up to 24 × 36 in. Tested against Astropy to within 0.1°.
- **Private:** names, dates, and places stay in the browser. Shared links carry them after the `#`, which browsers do not send to the server.

The site works with a keyboard and stays still for people who prefer reduced motion.

## How it works

1. A hash of the name picks its creature. Each letter has a spot along the creature's outline (`Creatures.trace`).
2. `Stars.fit` slides, turns, and scales those spots over 4,908 real stars until each letter has one of its own, starting from a part of the sky that depends on the name. The outline bends to follow. Distances, motions, and light years come with the stars.
3. A hash of two sorted names picks a score from 38% to 99%, and each score has its own line. It is a game, not advice.

All the art is code, drawn to look like a hand-coloured wood engraving: thousands of tapered cuts on a canvas, over a sky carved by a WebGL shader. The posters and the smaller pages use pictures painted by the same code.

## Run it

```sh
python -m http.server 8080 --directory frontend
node --test tests/*.test.cjs
```

There is nothing to install or build. [DEPLOYMENT.md](DEPLOYMENT.md) covers Cloudflare Pages.

## Project map

```text
frontend/
  index.html, home.js   The hill, and the card reading
  scene.js, scene.css   The engraved hill and its moving sky
  creatures.js          Twelve creatures, their myths, their constellations, and who gets which
  cast.js               How each creature is coloured, and which parts of it move
  book.js, book.css     The cover, the bestiary, parchment, and painted borders
  stars.js              Finds real stars for a name, and says where and when to look
  observatory.js, .css  Tonight, from the side, and much later
  tales.js, tale.js     Twelve bedtime stories, their pictures, and the paper book
  tale-art-1.js to 3    The pictures for each story, fetched when it is opened
  sound.js              The music box, and the small sounds of the pages
  card.js               Draws a card, front and back
  constellation.js      Letters to stars
  compatibility.js      Scores and lines for two names
  star-map.html         The star map maker (studio.js, poster.js, sky.js)
  data/, vendor/        Stars, cities, and Astronomy Engine (see licenses.txt)
  style.css, pages.css  Styles for every page, then for the smaller ones
tests/                  Names, cards, sky accuracy, posters, and links
tools/                  Rebuild the data and the pictures
backend/                The original Python version, not deployed
```
