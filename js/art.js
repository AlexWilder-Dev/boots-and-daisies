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
      petal = '#fffdf7',
      shade = '#eee3cb',
      center = '#fbc22c',
      centerDark = '#e0860f',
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
      `<radialGradient id="${id}c" cx="-.25" cy="-.3" r="1.2"><stop offset="0" stop-color="#ffec8a"/><stop offset=".5" stop-color="${center}"/><stop offset="1" stop-color="${centerDark}"/></radialGradient>` +
      `</defs>` +
      (back ? `<g class="petals-back" fill="${shade}" opacity=".75">${backLayer}</g>` : '') +
      `<g class="petals" fill="url(#${id}p)">${front}</g>` +
      `<g class="core"><circle r="${f(core + 2.5)}" fill="rgba(90,50,10,.12)"/>` +
      `<circle r="${core}" fill="url(#${id}c)"/>` +
      `<g fill="#b8600c" opacity=".38">${dots}</g>` +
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
      leather = '#bd6a2f',
      light = '#dc8f4c',
      dark = '#7a3a17',
      trim = '#4b2410',
      stitch = '#ffd88a',
      cls = '',
      inlay = true,
      label = 'A tan cowboy boot',
    } = o;
    const id = 'bt' + ++uid;
    const P = BD.bootPaths;
    const inlayDaisy = inlay
      ? `<g transform="translate(182 178)">` +
        Array.from({ length: 12 }, (_, i) => `<ellipse cx="0" cy="-23" rx="7" ry="17" transform="rotate(${i * 30})" fill="#fbf1dc" stroke="${trim}" stroke-width="1.2"/>`).join('') +
        `<circle r="11" fill="#f2ae2a" stroke="${trim}" stroke-width="1.2"/></g>`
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
     Smaller illustrations for the "A Tuesday at the Pier" panels
     ------------------------------------------------------------------------ */
  BD.art = {
    river: () =>
      `<svg viewBox="0 0 400 320" aria-hidden="true">` +
      `<g fill="none" stroke="#2b1d14" stroke-width="4" stroke-linecap="round" opacity=".75"><path d="M230 70 q12 -10 24 0 q12 -10 24 0"/><path d="M290 110 q9 -8 18 0 q9 -8 18 0"/><path d="M250 140 q7 -6 14 0 q7 -6 14 0"/></g>` +
      `<g fill="none" stroke="#2b4a7e" stroke-width="7" stroke-linecap="round">` +
      `<path d="M10 214 q25 -16 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0"/>` +
      `<path d="M-15 244 q25 -16 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" opacity=".7"/>` +
      `<path d="M10 274 q25 -16 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" opacity=".45"/></g>` +
      /* Victorian lamp post */
      `<g fill="#2b1d14"><rect x="86" y="96" width="8" height="120" rx="3"/><rect x="74" y="210" width="32" height="10" rx="3"/>` +
      `<path d="M72 74 L108 74 L100 100 L80 100Z"/><path d="M70 72 L110 72 L90 56Z"/><circle cx="90" cy="52" r="5"/></g>` +
      `<path d="M78 76 L102 76 L97 96 L83 96Z" fill="#ffe7a1"/>` +
      `<circle cx="90" cy="86" r="34" fill="#ffd36b" opacity=".18"/>` +
      `</svg>`,
    record: () => {
      let grooves = '';
      for (let r = 52; r < 150; r += 7) grooves += `<circle r="${r}" fill="none" stroke="#fff" stroke-opacity="${r % 14 ? 0.06 : 0.12}" stroke-width="1"/>`;
      return (
        `<svg viewBox="-160 -160 320 320" aria-hidden="true"><g class="spin">` +
        `<circle r="156" fill="#1d1512"/>${grooves}` +
        `<path d="M-120 -90 A150 150 0 0 1 40 -146" stroke="#fff" stroke-opacity=".18" stroke-width="10" fill="none" stroke-linecap="round"/>` +
        `<circle r="48" fill="#e2552f"/>` +
        `<g transform="scale(.62)">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="0" cy="-36" rx="10" ry="24" fill="#fff8e8" transform="rotate(${i * 30})"/>`).join('')}<circle r="18" fill="#f7b928"/></g>` +
        `<circle r="4" fill="#1d1512"/></g></svg>`
      );
    },
    hat: () =>
      `<svg viewBox="0 0 400 260" aria-hidden="true">` +
      `<path d="M8 128 C40 140 84 186 200 186 C316 186 360 140 392 128 C386 168 334 214 200 214 C66 214 14 168 8 128Z" fill="#7a3a17"/>` +
      `<path d="M120 176 C110 122 116 72 142 54 C160 42 182 70 200 60 C218 70 240 42 258 54 C284 72 290 122 280 176 C240 190 160 190 120 176Z" fill="#bd6a2f"/>` +
      `<path d="M168 64 C184 90 216 90 232 64" stroke="#7a3a17" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"/>` +
      `<path d="M200 62 L200 110" stroke="#7a3a17" stroke-width="5" stroke-linecap="round" opacity=".35"/>` +
      `<path d="M117 150 C160 164 240 164 283 150 L280 176 C240 190 160 190 120 176Z" fill="#2b1d14"/>` +
      `<g transform="translate(252 164) scale(.44)">${Array.from({ length: 10 }, (_, i) => `<ellipse cx="0" cy="-30" rx="11" ry="24" fill="#fffaf0" transform="rotate(${i * 36})"/>`).join('')}<circle r="16" fill="#f7b928"/></g>` +
      `</svg>`,
    trainer: () =>
      `<svg viewBox="0 0 300 160" aria-hidden="true">` +
      `<path d="M20 120 C18 90 30 60 60 54 L120 46 C140 70 170 84 210 92 C250 100 280 108 284 128 L284 136 L20 136Z" fill="#fffaf0" stroke="#2b1d14" stroke-width="6" stroke-linejoin="round"/>` +
      `<path d="M20 128 L284 128 L284 142 C200 150 90 150 20 142Z" fill="#2b4a7e"/>` +
      `<path d="M80 62 L100 88 M100 58 L118 84 M120 56 L136 78" stroke="#2b1d14" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M150 110 C180 96 220 102 250 112" stroke="#e2552f" stroke-width="10" fill="none" stroke-linecap="round"/>` +
      `</svg>`,
    star: (fill = '#f7b928') =>
      `<svg viewBox="-50 -50 100 100" aria-hidden="true"><path fill="${fill}" d="${starPath(5, 46, 19)}"/></svg>`,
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

  /* Sheriff badge with circular text, used as a rotating stamp */
  BD.badge = function (text, o = {}) {
    const { fill = '#f7b928', ink = '#2b1d14', id = 'bdg' + ++uid } = o;
    return (
      `<svg class="badge" viewBox="-100 -100 200 200" aria-hidden="true">` +
      `<defs><path id="${id}" d="M0,-78 a78,78 0 1,1 -0.1,0"/></defs>` +
      `<circle r="96" fill="${fill}"/><circle r="88" fill="none" stroke="${ink}" stroke-width="1.5" stroke-dasharray="3 4"/>` +
      `<g class="badge__ring"><text fill="${ink}" font-size="14.5" font-family="Archivo, sans-serif" font-weight="700" style="font-stretch:112%"><textPath href="#${id}" textLength="486" lengthAdjust="spacing">${text}</textPath></text></g>` +
      `<path d="${starPath(5, 44, 20)}" fill="${ink}"/><circle r="9" fill="${fill}"/></svg>`
    );
  };
})();
