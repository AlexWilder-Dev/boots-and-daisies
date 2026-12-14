# Boots & Daisies 🌼🤠

A scroll-story website for **Boots & Daisies**, Daisy's country line dancing class at Riverside Market, Fulham Pier.

Made as a present. Every illustration is drawn in code (no stock images): the daisies, the cowboy boot, the ink line drawings and the mirror ball. So the whole site is a few small text files.

The look is paper, ink and saddle leather, with Cormorant Garamond and Jost for type. The daisies and the boot carry the colour; everything else stays quiet.

## What happens as you scroll

| Scene | What it does |
| --- | --- |
| **Loader** | A daisy plays *loves me, loves me not*. It always ends on *loves me*. |
| **Hero** | The wordmark rises into place and a bouquet of daisies grows out of a cowboy boot, in a small meadow that parts around your cursor. |
| **The class** | The intro comes into focus word by word, then four quick facts. |
| **A first lesson** | *Five, six, seven, eight*, then scroll-driven boot prints walk you through a full grapevine. |
| **It loves you back** | A giant daisy turns petal by petal through nine reasons line dancing is good for you. |
| **A Tuesday at the pier** | A sideways scroll through the evening. Ink drawings draw themselves while the clock runs from 6:15 to 7:30 and the light fades to dusk. |
| **Hoedown** | Night: warm festoon lights and a slowly turning mirror ball. |
| **Saddle up** | Dawn, an "admit one" card pressed with a leather seal, then directions and FAQs. |
| **Footer** | Daisies by night, and a note for Daisy. |

Petals drift with your scroll speed, and clicking anywhere lets a few more go.

## Look at it

Double-click `index.html`. That's it.

For the smoothest experience, serve the folder instead:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Put it online (free)

It's a plain static site with no build step, so any of these work:

- **Netlify Drop**: drag the whole folder onto <https://app.netlify.com/drop>.
- **Vercel**: import this repository at <https://vercel.com/new> and accept the defaults.
- **GitHub Pages**: in the repository go to *Settings → Pages* and deploy from the branch holding this site, folder `/ (root)`.

It's live on GitHub Pages at **https://alexwilder-dev.github.io/boots-and-daisies/**. If it moves to another address (a custom domain, say), update the `og:url` and `og:image` lines in `index.html` so link previews on WhatsApp and iMessage keep showing the hero image.

## Changing the details

All the words are in **`index.html`**. Search for these to update them:

- **Booking link**: `fulhampier.com/whats-on` (used by the "Book your spot" and "See what's on" buttons)
- **Times & price**: `6:30`, `£9`
- **Gift note**: `Made with love` in the footer, if you want to sign it from you

The class details came from the public Fulham Pier event listings in December 2026. Check them with Daisy before sharing.

## Under the hood

```
index.html        all the content
css/style.css     palette, type and layout for every scene
js/art.js         hand-coded SVG illustrations (daisy, boot, prints, hat, record…)
js/meadow.js      the living daisy meadow (canvas)
js/fx.js          drifting petals, confetti bursts, the disco ball
js/main.js        choreography: smooth scroll + every scroll-driven scene
vendor/           GSAP + ScrollTrigger and Lenis (bundled so it works offline)
assets/           favicon and link-preview image
```

- Smooth scrolling: [Lenis](https://github.com/darkroomengineering/lenis) (MIT)
- Animation: [GSAP](https://gsap.com) with ScrollTrigger (free under the GSAP standard licence)
- Type: Fraunces, Archivo and Rye from Google Fonts
- Respects *reduce motion* settings: animations calm down and everything appears instantly.
