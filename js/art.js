/* ==========================================================================
   Boots & Daisies — hand-built SVG art
   Every illustration on the site is generated here in code: daisies, the
   cowboy boot, boot prints, the record, the hat, the river and the stars.
   ========================================================================== */
(function () {
  const BD = (window.BD = window.BD || {});

  /* Small seeded random so the art is the same on every visit */
  BD.rand = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  let uid = 0;
  const f = (n) => +n.toFixed(2);

  /* ------------------------------------------------------------------------
     DAISY
     viewBox is centred on 0,0. Petals are individual <g class="petal">
     so they can be plucked, unfurled or spun independently.
     ------------------------------------------------------------------------ */
  BD.petalPath = function (core, L, W) {
    const b = core * 0.55;
    return (
      `M0,${f(-b)} C${f(W * 0.75)},${f(-core - L * 0.04)} ${f(W * 1.08)},${f(-core - L * 0.55)} ` +
      `${f(W * 0.72)},${f(-core - L * 0.93)} Q0,${f(-core - L * 1.07)} ${f(-W * 0.72)},${f(-core - L * 0.93)} ` +
      `C${f(-W * 1.08)},${f(-core - L * 0.55)} ${f(-W * 0.75)},${f(-core - L * 0.04)} 0,${f(-b)}Z`
    );
  };

  BD.daisy = function (o = {}) {
    const {
      petals = 21,
      seed = 7,
      len = 70,
      width = 9.5,
      core = 19,
      petal = '#fcf1f5',
      shade = '#edc3d4',
      center = '#e58ab0',
      centerDark = '#b14f84',
      centerLight = '#f7c3d8',
      dotColor = '#7d2f5d',
      veins = false,
      back = true,
      cls = '',
      label = 'A daisy',
    } = o;
    const r = BD.rand(seed);
    const id = 'dz' + ++uid;
    const R = core + len + 6;

    const petalPath = (L, W) => BD.petalPath(core, L, W);

    let backLayer = '';
    let front = '';
    for (let i = 0; i < petals; i++) {
      const a = (360 / petals) * i + (r() - 0.5) * 7;
      const L = len * (0.84 + r() * 0.22);
      const W = width * (0.85 + r() * 0.3);
      if (back) {
        backLayer += `<path d="${petalPath(L * 0.94, W * 0.95)}" transform="rotate(${f(a + 180 / petals)})"/>`;
      }
      const vein = veins
        ? `<path d="M0,${f(-core - 4)} L0,${f(-core - L * 0.8)}" stroke="${shade}" stroke-width="1" stroke-linecap="round" opacity=".7" fill="none"/>`
        : '';
      front += `<g class="petal" data-i="${i}" data-a="${f(a)}"><g transform="rotate(${f(a)})"><path d="${petalPath(L, W)}"/>${vein}</g></g>`;
    }

    /* Phyllotaxis seed dots in the golden centre */
    let dots = '';
    const N = Math.round(core * 3.6);
    const c = (core * 0.86) / Math.sqrt(N);
    for (let k = 1; k < N; k++) {
      const ang = k * 2.39996;
      const rr = c * Math.sqrt(k);
      const s = 0.55 + (k / N) * 1.05;
      dots += `<circle cx="${f(Math.cos(ang) * rr)}" cy="${f(Math.sin(ang) * rr)}" r="${f(s)}"/>`;
    }

    return (
      `<svg class="daisy ${cls}" viewBox="${-R} ${-R} ${R * 2} ${R * 2}" role="img" aria-label="${label}">` +
      `<defs>` +
      `<radialGradient id="${id}p" cx="0" cy="0" r="${core + len}" gradientUnits="userSpaceOnUse">` +
      `<stop offset="0" stop-color="${shade}"/><stop offset=".42" stop-color="${petal}"/><stop offset="1" stop-color="${petal}"/></radialGradient>` +
      `<radialGradient id="${id}c" cx="-.25" cy="-.3" r="1.2"><stop offset="0" stop-color="${centerLight}"/><stop offset=".5" stop-color="${center}"/><stop offset="1" stop-color="${centerDark}"/></radialGradient>` +
      `</defs>` +
      (back ? `<g class="petals-back" fill="${shade}" opacity=".75">${backLayer}</g>` : '') +
      `<g class="petals" fill="url(#${id}p)">${front}</g>` +
      `<g class="core"><circle r="${f(core + 2.5)}" fill="rgba(90,50,10,.12)"/>` +
      `<circle r="${core}" fill="url(#${id}c)"/>` +
      `<g fill="${dotColor}" opacity=".3">${dots}</g>` +
      `<circle r="${f(core * 0.92)}" fill="none" stroke="#fff3c4" stroke-opacity=".35" stroke-width="1"/></g>` +
      `</svg>`
    );
  };

  /* Flat graphic daisy (fewer, rounder petals) used for icons & the cursor */
  BD.daisyIcon = function (o = {}) {
    const { petals = 10, petal = '#fffdf7', center = '#f7b928', stroke = 'none', sw = 0, cls = '' } = o;
    let p = '';
    for (let i = 0; i < petals; i++) {
      p += `<ellipse cx="0" cy="-26" rx="8.5" ry="20" transform="rotate(${(360 / petals) * i})"/>`;
    }
    return (
      `<svg class="daisy-icon ${cls}" viewBox="-50 -50 100 100" aria-hidden="true">` +
      `<g fill="${petal}" stroke="${stroke}" stroke-width="${sw}">${p}</g>` +
      `<circle r="14" fill="${center}" stroke="${stroke}" stroke-width="${sw}"/></svg>`
    );
  };

  /* ------------------------------------------------------------------------
     COWBOY BOOT — side view, facing right. viewBox 0 0 430 480
     ------------------------------------------------------------------------ */
  BD.bootPaths = {
    upper:
      'M98 40 C122 30 150 56 176 62 C204 68 236 42 262 28 ' +
      'C266 116 260 214 268 292 C274 336 304 364 344 382 ' +
      'C378 396 408 410 418 426 C424 438 414 446 398 446 ' +
      'L256 446 C230 444 210 430 194 414 L128 414 ' +
      'C110 384 102 344 104 300 C104 206 92 110 98 40Z',
    vamp:
      'M268 292 C272 336 304 364 344 382 C378 396 408 410 418 426 C424 438 414 446 398 446 ' +
      'L256 446 C230 444 210 430 194 414 L128 414 C116 394 108 372 105 348 ' +
      'C150 352 214 340 268 292Z',
    heel: 'M126 412 L196 412 L188 468 L146 468 Z',
    heelCap: 'M145 460 L189 460 L188 470 L146 470Z',
    sole:
      'M196 416 C214 434 236 446 260 448 L400 448 C418 448 428 438 420 424 ' +
      'C424 440 414 456 398 456 L258 456 C232 454 210 440 192 422Z',
    collar: 'M98 40 C122 30 150 56 176 62 C204 68 236 42 262 28 L262 46 C236 60 204 84 176 80 C150 74 122 50 99 58Z',
  };

  BD.boot = function (o = {}) {
    const {
      leather = '#a9528f',
      light = '#c97fb6',
      dark = '#6a305d',
      trim = '#4a2142',
      stitch = '#f6d9e6',
      cls = '',
      inlay = true,
      label = 'A tan cowboy boot',
    } = o;
    const id = 'bt' + ++uid;
    const P = BD.bootPaths;
    const inlayDaisy = inlay
      ? `<g transform="translate(182 178)">` +
        Array.from({ length: 12 }, (_, i) => `<ellipse cx="0" cy="-23" rx="7" ry="17" transform="rotate(${i * 30})" fill="#fbe9f0" stroke="${trim}" stroke-width="1.2"/>`).join('') +
        `<circle r="11" fill="#e58ab0" stroke="${trim}" stroke-width="1.2"/></g>`
      : '';
    return (
      `<svg class="boot ${cls}" viewBox="0 0 430 480" role="img" aria-label="${label}">` +
      `<defs>` +
      `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${dark}"/><stop offset=".22" stop-color="${leather}"/><stop offset=".5" stop-color="${light}"/><stop offset=".78" stop-color="${leather}"/><stop offset="1" stop-color="${dark}"/></linearGradient>` +
      `<linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>` +
      `<clipPath id="${id}c"><path d="${P.upper}"/></clipPath>` +
      `</defs>` +
      `<g class="boot-body">` +
      `<path d="${P.heel}" fill="${trim}"/><path d="${P.heelCap}" fill="#2a140a"/>` +
      `<path d="M134 420 L190 420 M138 436 L188 436 M141 450 L188 450" stroke="#6b3a1c" stroke-width="2"/>` +
      `<path d="${P.upper}" fill="url(#${id}g)"/>` +
      `<g clip-path="url(#${id}c)">` +
      `<path d="${P.vamp}" fill="url(#${id}v)" opacity=".9"/>` +
      `<path d="M105 348 C150 352 214 340 268 292" fill="none" stroke="${trim}" stroke-width="3"/>` +
      `<path d="M108 360 C152 364 220 352 276 306" fill="none" stroke="${stitch}" stroke-width="2" stroke-dasharray="6 5" opacity=".85"/>` +
      /* toe bug stitching */
      `<path d="M300 380 C330 372 356 392 392 414 M318 392 C342 388 360 404 384 420" fill="none" stroke="${stitch}" stroke-width="2" stroke-dasharray="5 4" opacity=".8"/>` +
      /* shaft scroll stitching */
      `<path d="M122 96 C150 120 136 160 150 190 C162 220 150 262 130 290" fill="none" stroke="${stitch}" stroke-width="2.2" stroke-dasharray="7 5" opacity=".9"/>` +
      `<path d="M244 90 C214 118 232 156 216 190 C202 222 222 260 246 282" fill="none" stroke="${stitch}" stroke-width="2.2" stroke-dasharray="7 5" opacity=".9"/>` +
      `<path d="M140 112 C160 100 178 106 182 128 M226 110 C206 98 188 104 184 126" fill="none" stroke="${stitch}" stroke-width="2" stroke-dasharray="5 4" opacity=".8"/>` +
      `<path d="M150 262 C168 246 196 246 214 262" fill="none" stroke="${stitch}" stroke-width="2" stroke-dasharray="5 4" opacity=".8"/>` +
      inlayDaisy +
      /* soft highlight on the shaft */
      `<path d="M210 70 C222 150 216 240 232 300" stroke="#fff" stroke-opacity=".13" stroke-width="16" fill="none" stroke-linecap="round"/>` +
      `</g>` +
      `<path d="${P.collar}" fill="${trim}"/>` +
      `<path d="M104 52 C128 44 152 66 176 72 C204 78 234 56 258 42" fill="none" stroke="${stitch}" stroke-width="1.8" stroke-dasharray="5 4" opacity=".9"/>` +
      /* pull strap */
      `<path d="M112 46 C106 20 122 8 132 26 L130 50Z" fill="${trim}"/>` +
      `<path d="${P.sole}" fill="#2a140a"/>` +
      `</g></svg>`
    );
  };

  /* ------------------------------------------------------------------------
     BOOT PRINT — top-down sole with a pointy cowboy toe. viewBox 0 0 60 150
     ------------------------------------------------------------------------ */
  BD.bootPrint = function (side = 'R', cls = '') {
    const flip = side === 'L' ? 'transform="translate(60 0) scale(-1 1)"' : '';
    return (
      `<svg class="print print--${side} ${cls}" viewBox="0 0 60 150" aria-hidden="true"><g ${flip}>` +
      `<path d="M34 2 C44 12 52 34 51 56 C50 76 44 86 42 98 L18 98 C16 86 9 74 9 54 C9 32 22 10 34 2Z"/>` +
      `<path d="M16 110 Q30 104 44 110 L43 140 Q30 147 17 140Z"/>` +
      `<g fill="none" stroke="currentColor" stroke-width="2.5" opacity=".35" class="tread"><path d="M17 40 L44 40 M15 54 L46 54 M16 68 L45 68 M19 82 L42 82"/><circle cx="30" cy="125" r="7"/></g>` +
      `</g></svg>`
    );
  };

  /* ------------------------------------------------------------------------
     INK LINE DRAWINGS
     Single-weight strokes in currentColor. Every stroke carries pathLength=1
     and class "ln" so it can be drawn on with stroke-dashoffset.
     ------------------------------------------------------------------------ */
  const ln = (d, extra = '') => `<path class="ln" pathLength="1" d="${d}" ${extra}/>`;
  const wrap = (vb, inner, sw = 1.6) =>
    `<svg class="line-art" viewBox="${vb}" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
  const waves = (y, x0, n, amp = 7, w = 40) => {
    let d = `M${x0} ${y}`;
    for (let i = 0; i < n; i++) d += ` q${w / 2} ${i % 2 ? amp : -amp} ${w} 0`;
    return d;
  };

  BD.daisyLine = function (o = {}) {
    const { petals = 12, sw = 3, cls = '' } = o;
    let p = '';
    for (let i = 0; i < petals; i++) p += `<ellipse class="ln" pathLength="1" cx="0" cy="-27" rx="7.5" ry="18" transform="rotate(${(360 / petals) * i})"/>`;
    return `<svg class="daisy-line ${cls}" viewBox="-50 -50 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="${sw}">${p}<circle class="ln" pathLength="1" r="9"/></g></svg>`;
  };

  BD.line = {
    river: () =>
      wrap(
        '0 0 340 260',
        /* lamp post */
        ln('M78 236 V96') + ln('M62 238 H94') + ln('M66 70 H90 L86 96 H70 Z') + ln('M63 68 L78 52 L93 68') +
        `<circle class="ln" pathLength="1" cx="78" cy="47" r="3.5"/>` +
        ln('M54 82 H46 M102 82 H110 M60 62 L54 56 M96 62 L102 56') +
        /* the pier rail and the setting sun */
        ln('M206 196 A46 46 0 0 1 298 196') +
        ln('M120 196 H340') + ln('M120 176 H340') +
        ln('M140 196 V176 M180 196 V176 M220 196 V176 M260 196 V176 M300 196 V176') +
        /* the Thames */
        ln(waves(216, 0, 8, 6, 42)) + ln(waves(234, 20, 7, 6, 42), 'opacity=".7"') + ln(waves(252, 0, 8, 6, 42), 'opacity=".45"') +
        /* birds */
        ln('M196 88 q8 -8 16 0 q8 -8 16 0') + ln('M238 116 q6 -6 12 0 q6 -6 12 0')
      ),
    duo: () => {
      const P = BD.bootPaths;
      return wrap(
        '0 0 380 260',
        `<g transform="translate(8 18) scale(.47)" stroke-width="3.4">` +
          ln(P.upper) + ln(P.heel) + ln('M105 348 C150 352 214 340 268 292') + ln('M100 52 C124 42 150 64 176 70 C204 76 234 54 260 40') +
          ln('M122 96 C150 120 136 160 150 190 C162 220 150 262 130 290', 'stroke-dasharray=".02 .02"') +
          `</g>` +
          `<text x="228" y="222" fill="currentColor" stroke="none" font-family="Cormorant Garamond, serif" font-style="italic" font-size="26">or</text>` +
          `<g transform="translate(222 130) scale(.52)" stroke-width="3.1">` +
          ln('M20 120 C18 90 30 60 60 54 L120 46 C140 70 170 84 210 92 C250 100 280 108 284 128 L284 136 L20 136Z') +
          ln('M20 124 L284 124') + ln('M82 62 L100 86 M102 58 L118 82 M122 56 L136 76') + ln('M150 108 C180 96 220 100 250 110') +
          `</g>`
      );
    },
    prints: () => {
      const fore = 'M34 2 C44 12 52 34 51 56 C50 76 44 86 42 98 L18 98 C16 86 9 74 9 54 C9 32 22 10 34 2Z';
      const heel = 'M16 110 Q30 104 44 110 L43 140 Q30 147 17 140Z';
      const print = (x, y, r, flip) =>
        `<g transform="translate(${x} ${y}) rotate(${r}) ${flip ? 'translate(60 0) scale(-1 1)' : ''}" stroke-width="1.6">${ln(fore)}${ln(heel)}</g>`;
      return wrap(
        '0 0 300 260',
        print(60, 80, -8, true) + print(150, 30, 6, false) + print(236, 96, 8, false) +
          `<path d="M98 236 C140 250 190 248 236 226" stroke-dasharray="2 6" opacity=".55"/>`
      );
    },
    record: () => {
      let p = '';
      for (let i = 0; i < 12; i++) p += `<ellipse class="ln" pathLength="1" cx="0" cy="-17" rx="4.6" ry="11" transform="rotate(${i * 30})"/>`;
      return wrap(
        '-140 -130 280 260',
        `<g class="spin">` +
          `<circle class="ln" pathLength="1" r="118"/><circle class="ln" pathLength="1" r="102" opacity=".45"/><circle class="ln" pathLength="1" r="86" opacity=".45"/><circle class="ln" pathLength="1" r="70" opacity=".45"/>` +
          `<circle class="ln" pathLength="1" r="42"/>${p}<circle class="ln" pathLength="1" r="5"/></g>` +
          ln('M126 -112 L100 -20 L64 8') + `<circle class="ln" pathLength="1" cx="126" cy="-112" r="8"/>`
      );
    },
    hat: () => {
      let d = '';
      for (let i = 0; i < 10; i++) d += `<ellipse class="ln" pathLength="1" cx="0" cy="-15" rx="4.4" ry="10" transform="rotate(${i * 36})"/>`;
      return wrap(
        '0 0 380 240',
        ln('M10 132 C40 144 84 188 190 188 C296 188 340 144 370 132 C364 170 316 214 190 214 C64 214 16 170 10 132Z') +
          ln('M116 178 C106 124 112 74 138 56 C156 44 176 72 190 62 C204 72 224 44 242 56 C268 74 274 124 264 178') +
          ln('M160 66 C174 92 206 92 220 66') + ln('M114 152 C156 166 224 166 266 152') +
          `<g transform="translate(238 166)">${d}</g>`
      );
    },
  };

  function starPath(n, R, r) {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const rad = i % 2 ? r : R;
      const a = (Math.PI / n) * i - Math.PI / 2;
      d += (i ? 'L' : 'M') + f(Math.cos(a) * rad) + ' ' + f(Math.sin(a) * rad);
    }
    return d + 'Z';
  }
  BD.starPath = starPath;

  /* A pressed leather seal with circular lettering */
  BD.seal = function (text, o = {}) {
    const { fill = '#a9528f', ink = '#fbeef4', id = 'seal' + ++uid } = o;
    let petals = '';
    for (let i = 0; i < 12; i++) petals += `<ellipse cx="0" cy="-20" rx="5.5" ry="13" transform="rotate(${i * 30})"/>`;
    return (
      `<svg class="seal" viewBox="-100 -100 200 200" aria-hidden="true">` +
      `<defs><path id="${id}" d="M0,-70 a70,70 0 1,1 -0.1,0"/>` +
      `<radialGradient id="${id}g" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".16"/><stop offset="1" stop-color="#000000" stop-opacity=".18"/></radialGradient></defs>` +
      `<circle r="96" fill="${fill}"/><circle r="96" fill="url(#${id}g)"/>` +
      `<circle r="88" fill="none" stroke="${ink}" stroke-width="1" opacity=".7"/><circle r="52" fill="none" stroke="${ink}" stroke-width="1" opacity=".7"/>` +
      `<text fill="${ink}" font-size="15" font-family="Jost, sans-serif" font-weight="500" letter-spacing="3"><textPath href="#${id}" textLength="436" lengthAdjust="spacing">${text}</textPath></text>` +
      `<g fill="none" stroke="${ink}" stroke-width="1.6">${petals}<circle r="8"/></g></svg>`
    );
  };
})();
