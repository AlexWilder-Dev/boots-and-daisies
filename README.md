# Boots and Daisies 🌼🤠

A scroll-story website for **Boots and Daisies**, Daisy's line dancing classes in Fulham (and Boots and Babies in Putney).

Made as a present. Every illustration is drawn in code (no stock images): the daisies, the cowboy boot, the ink line drawings and the mirror ball. So the whole site is a few small text files.

**Live:** https://alexwilder-dev.github.io/boots-and-daisies/

## The look

The design follows Daisy's existing branding:

- **Colours** from her logo: cream `#f4f1ea`, orchid purple `#a3508b` and daisy pink. Night scenes use a deep plum, `#24172a`.
- **The hero is her logo come to life.** "BOOTS" arches over the top and "DAISIES" underneath, around an orchid cowboy boot with pink daisies growing out of it.
- **Lettering**: the arched wordmark uses Fraunces at heavy weight with soft serifs, the closest web font to her logo lettering. If she has the original logo font or an SVG of the logo, it can be swapped in.
- **Type**: Fraunces for headings and text, Jost for small labels and buttons.

## What happens as you scroll

| Scene | What it does |
| --- | --- |
| **Loader** | A daisy plays *loves me, loves me not*. It always ends on *loves me*. |
| **Hero** | Her logo comes to life. The lettering is inked in and filled with colour, and a bouquet of daisies grows out of the orchid boot. |
| **The class** | The intro comes into focus word by word, then four quick facts. |
| **A first lesson** | *Five, six, seven, eight*, then scroll-driven boot prints walk you through a full grapevine. |
| **It loves you back** | A giant pink daisy turns petal by petal through nine reasons line dancing is good for you. |
| **A Tuesday in Fulham** | A sideways scroll through class night. Ink drawings draw themselves while the clock runs from 7:30 to 8:45 and the light fades to a plum night. |
| **Hoedown** | Warm festoon lights and a slowly turning mirror ball. |
| **Saddle up** | Two class cards (the Tuesday class and Boots and Babies), Bookwhen booking, directions and FAQs. |
| **Footer** | Daisies by night and her links. |

Petals drift with your scroll speed, and clicking anywhere lets a few more go.

**Scroll control.** The pinned scenes (the class intro, the grapevine, the turning daisy and the Tuesday timeline) are made of beats. Inside them, one swipe or wheel gesture moves at most one beat; keep pushing and it lets you through after about a second. When you stop scrolling, the page settles on the beat you were heading for. Arrow keys, Page Up/Down and space step beat by beat. Everywhere else scrolls freely.

## Changing the details

All the words are in **`index.html`**. The class details came from Daisy's Bookwhen page in December 2026. Bookwhen stays the source of truth for dates, times and spaces.

- **Booking link**: `bookwhen.com/bootsanddaisies`, used by every "Book" button
- **Tuesday class**: `7.45`, `£9`, `Nuffield Health Fulham`
- **Boots and Babies**: `Selected Wednesdays`, `£12.50`, `St Mary's Church`
- **Instagram and email**: in the footer

## Look at it locally

Double-click `index.html`, or serve the folder for the smoothest experience:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Hosting

It's a plain static site with no build step. It is live on GitHub Pages. Daisy owns `bootsanddaisies.com`, which isn't showing a site yet; this one could live there. Add a custom domain under *Settings → Pages*, point the domain's DNS at GitHub Pages, then update the `og:url` and `og:image` lines in `index.html` to the new address.

## Under the hood

```
index.html        all the content
css/style.css     palette, type and layout for every scene
js/art.js         hand-coded SVG illustrations (daisy, boot, line drawings, seal)
js/meadow.js      the living daisy meadow (canvas)
js/fx.js          drifting petals and the mirror ball
js/main.js        choreography: smooth scroll + every scroll-driven scene
vendor/           GSAP + ScrollTrigger and Lenis (bundled so it works offline)
assets/           favicon and link-preview image
```

- Smooth scrolling: [Lenis](https://github.com/darkroomengineering/lenis) (MIT)
- Animation: [GSAP](https://gsap.com) with ScrollTrigger (free under the GSAP standard licence)
- Type: Fraunces and Jost from Google Fonts
- Respects *reduce motion* settings: animations calm down and everything appears instantly.
