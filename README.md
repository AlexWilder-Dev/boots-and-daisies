# Boots & Daisies 🌼🤠

A scroll-story website for **Boots & Daisies**, Daisy's country line dancing class at Riverside Market, Fulham Pier.

Made as a present. Every illustration is drawn in code (no stock images): the daisies, the cowboy boot, the boot prints, the disco ball. So the whole site is a few small text files.

## What happens as you scroll

| Scene | What it does |
| --- | --- |
| **Loader** | A daisy plays *loves me, loves me not*. It always ends on *loves me*. |
| **Hero** | The letters stomp in, the sun rises and a meadow of daisies grows. Move your mouse through the flowers and they part around it. |
| **The class** | The manifesto lights up word by word as a bouquet sprouts out of a cowboy boot. |
| **Learn a step** | A *5, 6, 7, 8!* count-in, then scroll-driven boot prints teach a full grapevine, with "Clap!" and "Stomp!" on the beat. |
| **It loves you back** | A giant daisy turns petal by petal through nine reasons line dancing is good for you. |
| **A Tuesday at the pier** | A sideways scroll through the evening. The clock ticks from 6:15 to 7:30 while the sun sets over the Thames. |
| **Hoedown** | Night falls: a mirror-tiled disco ball, festoon lights and flickering neon. |
| **Saddle up** | Dawn breaks, a ticket flips up and gets stamped *See you Tuesday*, then directions and FAQs. |
| **Footer** | The meadow grows back. Click the badge for a *Yeehaw!* |

Little extras: a custom daisy cursor, petals that drift with your scroll speed, and daisy confetti wherever you click.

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

Once it has a real address, change the `og:image` line in `index.html` to the full URL, e.g. `https://your-site.com/assets/og.jpg`. Link previews on WhatsApp, iMessage and similar apps then show the hero image.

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
