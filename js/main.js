/* ==========================================================================
   Boots & Daisies — choreography
   Smooth scroll (Lenis) + GSAP ScrollTrigger. Motion is slow and deliberate:
   letters rise through masks, ink lines draw themselves, daisies unfurl.
   ========================================================================== */
(function () {
  const BD = window.BD;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out' });

  const strip = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const fill = (sel, html) => $$(sel).forEach((el) => (el.innerHTML = typeof html === 'function' ? html(el) : html));

  /* ------------------------------------------------------------------------
     Art
     ------------------------------------------------------------------------ */
  fill('[data-art="mark"]', BD.daisyLine({ sw: 4.5 }));
  fill('[data-art="ornament"]', BD.daisyLine({ sw: 3.5 }));
  fill('[data-art="loader-daisy"]', BD.daisy({ petals: 13, seed: 4, len: 66, width: 12, core: 20, veins: true, back: false }));
  fill('[data-art="seal"]', BD.seal('SEE YOU TUESDAY · BOOTS AND DAISIES · '));
  ['river', 'duo', 'prints', 'record', 'hat'].forEach((k) => fill(`[data-art="${k}"]`, BD.line[k]()));

  /* ------------------------------------------------------------------------
     Text splitting
     ------------------------------------------------------------------------ */
  function splitChars(el) {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text
      .split(' ')
      .map((w) => `<span class="mask" aria-hidden="true">${Array.from(w).map((c) => `<span class="ch">${c}</span>`).join('')}</span>`)
      .join(' ');
    return $$('.ch', el);
  }
  function splitWords(el) {
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(' '));
            else {
              const s = document.createElement('span');
              s.className = 'w';
              s.textContent = part;
              frag.appendChild(s);
            }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    return $$('.w', el);
  }
  const rise = (chars, opts = {}) =>
    gsap.fromTo(chars, { yPercent: 110 }, Object.assign({ yPercent: 0, duration: 1.5, ease: 'expo.out', stagger: 0.035 }, opts));

  /* ------------------------------------------------------------------------
     Smooth scroll
     ------------------------------------------------------------------------ */
  let lenis = null;
  let scrollGuard = () => true; // replaced by the scene controller further down
  let autoScrolling = false; // true while a nav link is carrying you somewhere
  const scenes = []; // pinned scenes register their resting "beats" here
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.08, smoothWheel: true, wheelMultiplier: 0.95, virtualScroll: (e) => scrollGuard(e) });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  let autoTimer = 0;
  const scrollToTarget = (target) => {
    autoScrolling = true;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => (autoScrolling = false), 2600);
    if (lenis)
      lenis.scrollTo(target, {
        duration: 2,
        easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
        onComplete: () => (autoScrolling = false),
      });
    else {
      const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
  };
  $$('a[data-scroll]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id[0] !== '#') return;
      e.preventDefault();
      scrollToTarget(id === '#top' ? 0 : $(id));
    })
  );

  /* ------------------------------------------------------------------------
     Drifting petals
     ------------------------------------------------------------------------ */
  const petals = new BD.Petals($('.petals-canvas'), { ambient: reduce ? 0 : window.innerWidth < 700 ? 5 : 9 });
  if (lenis) lenis.on('scroll', (l) => (petals.scrollVel = l.velocity));
  document.addEventListener('click', (e) => {
    if (reduce || e.target.closest('a, button, summary, input')) return;
    petals.burst(e.clientX, e.clientY, 7, { power: 4.5, lift: 2.5 });
  });

  /* ------------------------------------------------------------------------
     Loader — loves me, loves me not…
     ------------------------------------------------------------------------ */
  const pageLoaded = new Promise((res) => (document.readyState === 'complete' ? res() : window.addEventListener('load', res)));
  const fontsLoaded = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const ready = Promise.race([Promise.all([pageLoaded, fontsLoaded, BD.loadSprites()]), new Promise((r) => setTimeout(r, 6000))]);

  function runLoader() {
    const loader = $('.loader');
    if (reduce) {
      return ready.then(() => {
        heroIntro();
        gsap.to(loader, { opacity: 0, duration: 0.4, onComplete: () => loader.remove() });
      });
    }
    const svg = $('.loader__flower svg');
    const word = $('.loader__word');
    const flowerPetals = $$('.petal', svg).sort((a, b) => +a.dataset.a - +b.dataset.a);
    const setWord = (w) => {
      word.textContent = w;
      gsap.fromTo(word, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.3 });
    };
    gsap.set(svg, { scale: 0.6, rotation: -60, opacity: 0 });
    return gsap
      .to(svg, { scale: 1, rotation: 0, opacity: 1, duration: 1, ease: 'expo.out' })
      .then(() => {
        const pluck = gsap.timeline();
        flowerPetals.forEach((p, i) => {
          const a = (+p.dataset.a * Math.PI) / 180;
          const at = i * 0.11;
          pluck.to(p, {
            x: Math.sin(a) * 90 + gsap.utils.random(-20, 20),
            y: -Math.cos(a) * 90 + 140,
            rotation: gsap.utils.random(-160, 160),
            opacity: 0,
            duration: 1.2,
            ease: 'power2.out',
            transformOrigin: '50% 50%',
          }, at);
          pluck.call(() => setWord(i === flowerPetals.length - 1 ? 'loves me.' : i % 2 === 0 ? 'loves me' : 'loves me not'), null, at);
        });
        return new Promise((r) => setTimeout(r, (pluck.duration() - 0.6) * 1000)).then(() => ready);
      })
      .then(() =>
        gsap
          .timeline()
          .to([svg, word], { opacity: 0, y: -20, duration: 0.6, ease: 'power2.in', stagger: 0.05 })
          .add(() => heroIntro(), 0.55)
          .to(loader, { yPercent: -100, duration: 1.2, ease: 'expo.inOut' }, 0.45)
          .add(() => loader.remove())
      );
  }

  /* ------------------------------------------------------------------------
     1. HERO — the boot, and the bouquet that grows out of it
     ------------------------------------------------------------------------ */
  function buildLockup(target) {
    const stems = [
      { s: [150, 170], e: [-8, -140], c: [120, -10], size: 64, seed: 3 },
      { s: [162, 170], e: [92, -300], c: [150, -120], size: 82, seed: 12 },
      { s: [182, 170], e: [212, -352], c: [186, -150], size: 98, seed: 21 },
      { s: [204, 170], e: [334, -262], c: [228, -100], size: 84, seed: 33 },
      { s: [224, 170], e: [440, -112], c: [270, 0], size: 68, seed: 45 },
      { s: [150, 170], e: [44, -36], c: [140, 40], size: 50, seed: 51 },
      { s: [214, 170], e: [338, -40], c: [236, 40], size: 54, seed: 63 },
      { s: [178, 170], e: [148, -150], c: [174, -40], size: 58, seed: 77 },
    ];
    const order = [2, 1, 3, 7, 0, 4, 5, 6];
    let stemSvg = '';
    let heads = '';
    stems.forEach((st, i) => {
      const [sx, sy] = st.s, [ex, ey] = st.e, [cx, cy] = st.c;
      stemSvg += `<path class="bq-stem" d="M${sx} ${sy} Q${cx} ${cy} ${ex} ${ey + st.size * 0.3}" />`;
      if (i < 5) {
        const lx = (sx + cx) / 2, ly = (sy + cy) / 2 - 10, side = ex < sx ? -1 : 1;
        stemSvg += `<path class="bq-leaf" fill="#6c7a45" stroke="none" d="M${lx} ${ly} q${side * 30} -12 ${side * 52} -44 q${-side * 34} 4 ${-side * 52} 44z" />`;
      }
      const d = BD.daisy({ seed: st.seed, petals: 19 + (i % 3) * 2, veins: st.size > 70 });
      heads += `<g class="bq-head" data-o="${order.indexOf(i)}" transform="translate(${ex} ${ey}) scale(${(st.size / 95).toFixed(3)})"><g class="bq-bloom">${strip(d)}</g></g>`;
    });
    const k = 0.56; // bouquet scale inside the lockup
    target.innerHTML =
      `<svg viewBox="40 70 920 830" aria-hidden="true">` +
      `<defs><path id="arcTop" d="M140 560 A360 360 0 0 1 860 560"/><path id="arcBottom" d="M170 530 A330 330 0 0 0 830 530"/></defs>` +
      `<g transform="translate(${500 - 205 * k} ${215 + 380 * k}) scale(${k})">` +
      `<g class="bq-stems" fill="none" stroke="#5f6b3e" stroke-width="6.5" stroke-linecap="round">${stemSvg}</g>` +
      `<g class="bq-boot">${strip(BD.boot({ label: '' }))}</g>` +
      `<g>${heads}</g></g>` +
      `<text class="wm wm--top" font-size="126" letter-spacing="3" text-anchor="middle"><textPath href="#arcTop" startOffset="50%">BOOTS</textPath></text>` +
      `<text class="wm wm--bottom" font-size="118" letter-spacing="22" text-anchor="middle"><textPath href="#arcBottom" startOffset="50%">DAISIES</textPath></text>` +
      `<text class="wm wm--and" font-size="50" x="372" y="600" letter-spacing="2" text-anchor="middle">AND</text>` +
      `</svg>`;
    return {
      boot: $('.bq-boot', target),
      stems: $$('.bq-stem', target),
      leaves: $$('.bq-leaf', target),
      blooms: $$('.bq-head', target).sort((a, b) => a.dataset.o - b.dataset.o).map((h) => $('.bq-bloom', h)),
      words: $$('.wm', target),
    };
  }

  const lockup = buildLockup($('.hero__lockup'));
  lockup.stems.forEach((p) => {
    const L = p.getTotalLength();
    p.style.strokeDasharray = L;
    p.style.strokeDashoffset = L;
  });
  gsap.set(lockup.blooms, { scale: 0, rotation: -90, transformOrigin: '50% 50%' });
  gsap.set(lockup.leaves, { scale: 0, transformOrigin: '0% 100%' });
  gsap.set(lockup.boot, { y: 40, opacity: 0 });
  gsap.set(lockup.words, { strokeDasharray: 6000, strokeDashoffset: 6000, fillOpacity: 0 });
  gsap.set(['.hero__left', '.hero__aside', '.hero__scroll'], { opacity: 0, y: 16 });

  let heroPlayed = false;
  function heroIntro() {
    if (heroPlayed) return;
    heroPlayed = true;
    document.body.classList.remove('is-loading');
    if (lenis) lenis.start();

    if (reduce) {
      gsap.set(lockup.words, { strokeDashoffset: 0, fillOpacity: 1 });
      gsap.set(['.hero__left', '.hero__aside', '.hero__scroll'], { opacity: 1, y: 0 });
      gsap.set(lockup.boot, { y: 0, opacity: 1 });
      lockup.stems.forEach((s) => (s.style.strokeDashoffset = 0));
      gsap.set([...lockup.blooms, ...lockup.leaves], { scale: 1, rotation: 0 });
      ScrollTrigger.refresh();
      return;
    }

    const tl = gsap.timeline();
    /* the lettering is inked in, then filled with colour */
    tl.to(lockup.words, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut', stagger: 0.25 }, 0.1)
      .to(lockup.words, { fillOpacity: 1, duration: 1.2, ease: 'power1.out', stagger: 0.25 }, 1.1)
      .to(lockup.boot, { y: 0, opacity: 1, duration: 1.6, ease: 'expo.out' }, 0.35);
    lockup.stems.forEach((s, i) => tl.to(s, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0.9 + i * 0.1));
    tl.to(lockup.leaves, { scale: 1, duration: 1.2, stagger: 0.08, ease: 'back.out(1.4)' }, 1.6);
    lockup.blooms.forEach((b, i) => {
      tl.to(b, {
        scale: 1,
        rotation: 0,
        duration: 1.5,
        ease: 'expo.out',
        onComplete: () => gsap.to(b, { rotation: gsap.utils.random([-4, 4]), x: gsap.utils.random(-3, 3), duration: gsap.utils.random(2.6, 4), ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      }, 1.9 + i * 0.14);
    });
    tl.to(['.hero__left', '.hero__aside', '.hero__scroll'], { opacity: 1, y: 0, duration: 1.2, stagger: 0.12 }, 2.2);
    ScrollTrigger.refresh();
  }

  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero__lockup', { yPercent: -8, scale: 0.92, opacity: 0.2, ease: 'none' }, 0)
    .to(['.hero__left', '.hero__aside', '.hero__scroll'], { opacity: 0, y: -30, ease: 'none' }, 0);

  /* ------------------------------------------------------------------------
     2. THE CLASS — words come into focus as you read
     ------------------------------------------------------------------------ */
  const words = splitWords($('.class__manifesto'));
  const mm = gsap.matchMedia();
  mm.add({ desk: '(min-width: 1001px)', mob: '(max-width: 1000px)' }, (ctx) => {
    const { desk } = ctx.conditions;
    const tl = gsap.timeline({
      scrollTrigger: desk
        ? { trigger: '.class__pin', start: 'top top', end: '+=110%', pin: true, scrub: 0.8 }
        : { trigger: '.class__manifesto', start: 'top 80%', end: 'bottom 45%', scrub: 0.8 },
    }).to(words, { opacity: 1, duration: 0.4, stagger: 0.1, ease: 'none' });
    if (!desk) return;
    const scene = { st: tl.scrollTrigger, tl, times: () => [0, tl.duration()] };
    scenes.push(scene);
    return () => scenes.splice(scenes.indexOf(scene), 1);
  });
  gsap.from(['.class .ornament', '.class .label'], { opacity: 0, y: 20, duration: 1.2, stagger: 0.12, scrollTrigger: { trigger: '.class', start: 'top 70%' } });
  gsap.from('.facts li', { opacity: 0, y: 30, duration: 1.2, stagger: 0.1, scrollTrigger: { trigger: '.facts', start: 'top 90%' } });

  $$('[data-count]').forEach((el) => {
    const to = +el.dataset.count;
    const from = to === 0 ? 5 : 0;
    const o = { v: from };
    el.textContent = from;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.8, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) }),
    });
  });

  /* ------------------------------------------------------------------------
     3. A FIRST LESSON — scroll-scrubbed grapevine
     ------------------------------------------------------------------------ */
  (function steps() {
    const floor = $('.floor');
    const ghostsWrap = $('.floor__ghosts');
    const footEl = { L: $('.foot--L'), R: $('.foot--R') };
    footEl.L.innerHTML = BD.bootPrint('L');
    footEl.R.innerHTML = BD.bootPrint('R');
    const word2 = $('.floor__word').cloneNode(true);
    word2.textContent = 'stomp';
    floor.appendChild(word2);
    const callWords = [$('.floor__word'), word2];

    const u = () => floor.getBoundingClientRect().width / 7;
    const start = { L: { x: -1.8, y: 0, r: -6 }, R: { x: -0.6, y: 0, r: 6 } };
    const moves = [
      { f: 'R', x: 0.6, y: 0, r: 6, name: 'Step right' },
      { f: 'L', x: 0.72, y: 0.8, r: 16, name: 'Cross behind' },
      { f: 'R', x: 1.8, y: 0, r: 6, name: 'Step right' },
      { f: 'L', x: 0.6, y: 0, r: -6, name: 'Touch, clap', word: 0 },
      { f: 'L', x: -0.6, y: 0, r: -6, name: 'Step left' },
      { f: 'R', x: -0.72, y: 0.8, r: -16, name: 'Cross behind' },
      { f: 'L', x: -1.8, y: 0, r: -6, name: 'Step left' },
      { f: 'R', x: -0.6, y: 0, r: 6, name: 'Stomp', word: 1 },
    ];
    const pos = { L: Object.assign({}, start.L), R: Object.assign({}, start.R) };
    const ghosts = [];
    const rings = [];
    moves.forEach(() => {
      const g = document.createElement('div');
      g.className = 'ghost';
      ghostsWrap.appendChild(g);
      ghosts.push(g);
      const r = document.createElement('div');
      r.className = 'ring';
      floor.appendChild(r);
      rings.push(r);
    });
    ['L', 'R'].forEach((f) => gsap.set(footEl[f], { x: () => start[f].x * u(), y: () => start[f].y * u(), rotation: start[f].r }));

    const T0 = 3.6;
    const STEP = 1.25;
    const NR = { immediateRender: false };
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });

    tl.to('.steps__head', { opacity: 0.2, duration: 0.4 }, 0.4);
    $$('.countin span').forEach((n, i) => {
      const at = 0.7 + i * 0.65;
      tl.fromTo(n, { opacity: 0, yPercent: 30 }, { opacity: 1, yPercent: 0, duration: 0.3, ease: 'power2.out' }, at)
        .to(n, { opacity: 0, yPercent: -30, duration: 0.25, ease: 'power2.in' }, at + 0.4);
    });
    tl.to('.steps__head', { opacity: 1, duration: 0.4 }, T0 - 0.5);
    tl.fromTo(floor, { opacity: 0 }, { opacity: 1, duration: 0.5 }, T0 - 0.6);
    tl.fromTo(['.counts', '.steps__call'], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }, T0 - 0.5);

    moves.forEach((m, i) => {
      const at = T0 + i * STEP;
      const from = Object.assign({}, pos[m.f]);
      const g = ghosts[i];
      g.innerHTML = BD.bootPrint(m.f);
      gsap.set(g, { x: () => from.x * u(), y: () => from.y * u(), rotation: from.r });
      tl.fromTo(g, { opacity: 0 }, Object.assign({ opacity: 1, duration: 0.15, ease: 'none' }, NR), at);
      tl.fromTo(
        footEl[m.f],
        { x: () => from.x * u(), y: () => from.y * u(), rotation: from.r },
        Object.assign({ x: () => m.x * u(), y: () => m.y * u(), rotation: m.r, duration: 0.75 }, NR),
        at
      );
      tl.fromTo(footEl[m.f], { scale: 1 }, Object.assign({ scale: 1.14, duration: 0.37, ease: 'power1.out' }, NR), at);
      tl.fromTo(footEl[m.f], { scale: 1.14 }, Object.assign({ scale: 1, duration: 0.3, ease: 'power3.in' }, NR), at + 0.42);
      gsap.set(rings[i], { x: () => m.x * u(), y: () => m.y * u(), opacity: 0 });
      tl.fromTo(rings[i], { scale: 0.4, opacity: 0.7 }, Object.assign({ scale: 1.3, opacity: 0, duration: 0.6, ease: 'power2.out' }, NR), at + 0.72);
      if (m.word !== undefined) {
        tl.fromTo(callWords[m.word], { opacity: 0, y: 10 }, Object.assign({ opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, NR), at + 0.7)
          .fromTo(callWords[m.word], { opacity: 1 }, Object.assign({ opacity: 0, duration: 0.3, ease: 'power2.in' }, NR), at + 1.15);
      }
      Object.assign(pos[m.f], { x: m.x, y: m.y, r: m.r });
    });
    gsap.set(callWords, { opacity: 0 });

    const TEND = T0 + moves.length * STEP;
    tl.to([floor, '.counts', '.steps__call'], { opacity: 0.06, duration: 0.6 }, TEND + 0.2)
      .to('.steps__head', { opacity: 0, duration: 0.5 }, TEND + 0.2)
      .fromTo('.steps__done', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8 }, TEND + 0.45)
      .to({}, { duration: 0.8 });

    const countLis = $$('.counts li');
    const callNum = $('.steps__num');
    const callName = $('.steps__name');
    let lastIdx = -2;
    let celebrated = false;
    let stepsST = null;
    tl.eventCallback('onUpdate', () => {
      const t = tl.time();
      const idx = Math.max(-1, Math.min(moves.length - 1, Math.floor((t - T0 + 0.3) / STEP)));
      if (idx !== lastIdx) {
        lastIdx = idx;
        countLis.forEach((li, i) => {
          li.classList.toggle('is-on', i === idx);
          li.classList.toggle('is-done', i < idx);
        });
        callNum.textContent = Math.max(0, idx) + 1;
        callName.textContent = moves[Math.max(0, idx)].name;
        if (idx >= 0) gsap.fromTo([callNum, callName], { y: 14, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, overwrite: true });
      }
      if (t > TEND + 0.6 && !celebrated) {
        celebrated = true;
        if (!reduce && stepsST && stepsST.isActive) {
          petals.burst(window.innerWidth * 0.5, window.innerHeight * 0.42, 22, { power: 8, lift: 4 });
        }
      }
      if (t < TEND) celebrated = false;
    });
    stepsST = ScrollTrigger.create({
      trigger: '.steps__pin',
      start: 'top top',
      end: () => '+=' + window.innerHeight * 5.4,
      pin: true,
      scrub: 0.7,
      animation: tl,
      invalidateOnRefresh: true,
    });
    scenes.push({ st: stepsST, tl, times: () => [0, T0 - 0.15, ...moves.map((m, i) => T0 + i * STEP + 0.95), TEND + 1.25] });
  })();

  /* ------------------------------------------------------------------------
     4. IT LOVES YOU BACK — a giant daisy turns, petal by petal
     ------------------------------------------------------------------------ */
  (function love() {
    const reasons = $$('.reason');
    const N = reasons.length;
    const P = N * 2;
    const core = 62, len = 182, W = 25;
    const R = core + len + 10;
    let petalsSvg = '';
    for (let i = 0; i < P; i++) {
      const a = (360 / P) * i;
      const labelled = i % 2 === 0;
      const L = labelled ? len : len * 0.9;
      const label = labelled
        ? `<text class="petal-label" transform="rotate(90)" x="${-(core + L * 0.9)}" y="2.6">${$('b', reasons[i / 2]).textContent}</text>`
        : '';
      petalsSvg +=
        `<g class="petal${labelled ? ' petal--label' : ''}"><g transform="rotate(${a})"><path d="${BD.petalPath(core, L, labelled ? W : W * 0.9)}" stroke="rgba(34,28,23,.07)" stroke-width="1"/>` +
        `<path d="M0 ${-core - 8} L0 ${-core - L * 0.86}" stroke="#efd0dd" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".7"/>${label}</g></g>`;
    }
    let dots = '';
    const Nd = 230;
    const c = (core * 0.88) / Math.sqrt(Nd);
    for (let k = 1; k < Nd; k++) {
      const ang = k * 2.39996, rr = c * Math.sqrt(k);
      dots += `<circle cx="${(Math.cos(ang) * rr).toFixed(1)}" cy="${(Math.sin(ang) * rr).toFixed(1)}" r="${(0.9 + (k / Nd) * 2.1).toFixed(2)}"/>`;
    }
    $('.love__daisy').innerHTML =
      `<svg viewBox="${-R} ${-R} ${R * 2} ${R * 2}">` +
      `<defs><radialGradient id="lovePetal" cx="0" cy="0" r="${core + len}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ecc2d3"/><stop offset=".38" stop-color="#fcf2f6"/><stop offset="1" stop-color="#fdf7f9"/></radialGradient>` +
      `<radialGradient id="loveCore" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f7c3d8"/><stop offset=".55" stop-color="#e58ab0"/><stop offset="1" stop-color="#b14f84"/></radialGradient></defs>` +
      `<g fill="url(#lovePetal)">${petalsSvg}</g>` +
      `<circle r="${core + 5}" fill="rgba(120,40,90,.1)"/><circle r="${core}" fill="url(#loveCore)"/><g fill="#7d2f5d" opacity=".3">${dots}</g></svg>`;

    const labelled = $$('.love__daisy .petal--label');
    const daisy = $('.love__daisy');
    const meter = $('.love__meter span');
    const rotFor = (i) => -90 - i * 40;
    const ON = '#f3d2e1';
    let current = 0;
    const paint = (i, on) => {
      $$('path', labelled[i])[0].setAttribute('fill', on ? ON : 'url(#lovePetal)');
      gsap.to(labelled[i], { scale: on ? 1.05 : 1, svgOrigin: '0 0', duration: on ? 1 : 0.6, ease: on ? 'expo.out' : 'power2.out' });
    };
    const show = (i) => {
      if (i === current) return;
      const dir = i > current ? 1 : -1;
      gsap.to(reasons[current], { opacity: 0, y: -24 * dir, duration: 0.4, ease: 'power2.in', overwrite: true });
      gsap.fromTo(reasons[i], { opacity: 0, y: 30 * dir }, { opacity: 1, y: 0, duration: 0.8, delay: 0.15, ease: 'expo.out', overwrite: true });
      paint(current, false);
      paint(i, true);
      current = i;
    };
    paint(0, true);

    gsap.fromTo(daisy, { rotation: 30, scale: 0.7 }, {
      rotation: rotFor(0),
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '.love', start: 'top bottom', end: 'top top', scrub: 0.8 },
    });
    const tl = gsap.timeline({
      onUpdate: () => {
        const rot = gsap.getProperty(daisy, 'rotation');
        show(Math.max(0, Math.min(N - 1, Math.round((-90 - rot) / 40))));
      },
    });
    const HOLD = 0.7; // each petal rests in place for a stretch of scroll
    const loveTimes = [0.25];
    tl.to({}, { duration: 0.5 });
    for (let i = 1; i < N; i++) {
      tl.fromTo(daisy, { rotation: rotFor(i - 1) }, { rotation: rotFor(i), duration: 1, ease: 'power2.inOut', immediateRender: false }).to({}, { duration: HOLD });
      loveTimes.push(0.5 + (i - 1) * (1 + HOLD) + 1 + HOLD / 2);
    }
    tl.fromTo(meter, { scaleX: 1 / N }, { scaleX: 1, duration: tl.duration(), ease: 'none', immediateRender: false }, 0);
    const loveST = ScrollTrigger.create({ trigger: '.love__pin', start: 'top top', end: () => '+=' + window.innerHeight * 4.6, pin: true, scrub: 0.8, animation: tl });
    scenes.push({ st: loveST, tl, times: () => loveTimes });

    gsap.from('.love__text > *:not(.love__reasons)', { y: 40, opacity: 0, stagger: 0.1, duration: 1.2, scrollTrigger: { trigger: '.love', start: 'top 60%' } });
  })();

  /* ------------------------------------------------------------------------
     5. A TUESDAY AT THE PIER — sideways, while the sun goes down
     ------------------------------------------------------------------------ */
  (function tuesday() {
    const pin = $('.tuesday__pin');
    const track = $('.tuesday__track');
    const stars = $('.tuesday__stars');
    const clock = $('.tuesday__time');
    for (let i = 0; i < 50; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 100 + '%';
      s.style.opacity = (0.2 + Math.random() * 0.6).toFixed(2);
      stars.appendChild(s);
    }
    const sun = $('.tuesday__sun');
    sun.innerHTML = '<span class="tuesday__sun-red"></span>';

    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const scrollLen = () => dist() * 1.15;
    const fmt = (p) => {
      const mins = Math.round(30 + 75 * p);
      return `${7 + Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
    };
    let lastClock = '';
    const move = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      onUpdate: function () {
        const t = fmt(this.progress());
        if (t !== lastClock) clock.textContent = lastClock = t;
      },
      scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + scrollLen(), pin: true, scrub: 0.8, invalidateOnRefresh: true },
    });

    scenes.push({
      st: move.scrollTrigger,
      beatsAbs: () => {
        const st = move.scrollTrigger;
        const d = dist() || 1;
        const progress = [0];
        $$('.panel:not(.panel--intro)', track).forEach((p) => {
          progress.push(Math.min(1, Math.max(0, (p.offsetLeft + p.offsetWidth / 2 - window.innerWidth / 2) / d)));
        });
        return progress.map((pr) => st.start + pr * (st.end - st.start));
      },
    });

    gsap.timeline({ scrollTrigger: { trigger: '.tuesday', start: 'top top', end: () => '+=' + scrollLen(), scrub: 0.8, invalidateOnRefresh: true } })
      .to(pin, { keyframes: { backgroundColor: ['#f4f1ea', '#f3e5e4', '#ecccd6', '#c99abb', '#7e5276', '#3a2538', '#24172a'], easeEach: 'none' }, ease: 'none', duration: 1 }, 0)
      .to(pin, { color: '#f3ebee', duration: 0.05, ease: 'none' }, 0.62)
      .to(sun, { top: '130%', left: '44%', duration: 1, ease: 'power1.in' }, 0)
      .to('.tuesday__sun-red', { opacity: 1, duration: 0.6, ease: 'none' }, 0.15)
      .to(stars, { opacity: 1, duration: 0.3, ease: 'none' }, 0.7)
      .to('.tuesday__progress span', { scaleX: 1, duration: 1, ease: 'none' }, 0);

    /* ink drawings draw themselves as each panel slides in */
    $$('.panel:not(.panel--intro)').forEach((panel) => {
      const lines = $$('.ln', panel);
      gsap.set(lines, { strokeDasharray: 1, strokeDashoffset: reduce ? 0 : 1 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: panel, containerAnimation: move, start: 'left 85%', toggleActions: 'play none none reverse' } });
      tl.to(lines, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', stagger: 0.05 }, 0)
        .from($$(':scope > :not(.panel__art)', panel), { y: 40, opacity: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out' }, 0.2);
    });
    gsap.to('.panel [data-art="record"] .spin', { rotation: 360, svgOrigin: '0 0', duration: 8, repeat: -1, ease: 'none' });
  })();

  /* ------------------------------------------------------------------------
     6. HOEDOWN — warm lights, a slow mirror ball
     ------------------------------------------------------------------------ */
  (function hoedown() {
    const section = $('.hoedown');
    const ball = new BD.DiscoBall($('.hoedown__disco'));
    ball.spin = 0.0028;
    ScrollTrigger.create({ trigger: section, start: 'top 85%', end: 'top 5%', scrub: 0.8, onUpdate: (s) => (ball.drop = s.progress) });
    if (lenis) lenis.on('scroll', (l) => (ball.boost = Math.min(0.04, Math.abs(l.velocity) * 0.0015)));

    const svg = $('.hoedown__lights');
    const build = () => {
      const w = section.clientWidth;
      const h = svg.clientHeight || 220;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const strands = [
        { y0: 8, sag: h * 0.6, count: Math.round(w / 64) },
        { y0: -10, sag: h * 0.92, count: Math.round(w / 84), offset: 0.5 },
      ];
      let out = `<defs><filter id="bulbGlow" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
      strands.forEach((st, si) => {
        out += `<path d="M-20 ${st.y0} Q${w / 2} ${st.y0 + st.sag * 2} ${w + 20} ${st.y0}" fill="none" stroke="rgba(237,229,214,.18)" stroke-width="1"/>`;
        for (let i = 0; i < st.count; i++) {
          const t = (i + (st.offset || 0.5)) / st.count;
          const x = (1 - t) * (1 - t) * -20 + 2 * (1 - t) * t * (w / 2) + t * t * (w + 20);
          const y = (1 - t) * (1 - t) * st.y0 + 2 * (1 - t) * t * (st.y0 + st.sag * 2) + t * t * st.y0;
          out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-1.5" y="-1" width="3" height="4" fill="rgba(237,229,214,.3)"/>` +
            `<circle class="bulb" cx="0" cy="8" r="${si ? 3.4 : 4}" fill="${(i + si) % 3 ? '#ffe2ad' : '#fff1d8'}" filter="url(#bulbGlow)"/></g>`;
        }
      });
      svg.innerHTML = out;
      $$('.bulb', svg).forEach((b) =>
        gsap.fromTo(b, { opacity: 0.95 }, { opacity: () => gsap.utils.random(0.55, 0.85), duration: () => gsap.utils.random(1.2, 3), repeat: -1, yoyo: true, ease: 'sine.inOut', delay: Math.random() * 2 })
      );
    };
    build();
    let rt;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(build, 200);
    });

    const title = splitChars($('.hoedown__title'));
    gsap.set(title, { yPercent: 110 });
    ScrollTrigger.create({ trigger: '.hoedown__title', start: 'top 82%', once: true, onEnter: () => rise(title, { duration: 1.8, stagger: 0.06 }) });
    gsap.from(['.hoedown .label', '.hoedown__lede', '.hcol', '.hoedown__inner .btn'], {
      y: 40,
      opacity: 0,
      stagger: 0.1,
      duration: 1.2,
      scrollTrigger: { trigger: '.hoedown__lede', start: 'top 88%' },
    });
  })();

  /* ------------------------------------------------------------------------
     7. VISIT — dawn, the card, the seal
     ------------------------------------------------------------------------ */
  (function visit() {
    const chars = $$('.visit__title [data-split]').flatMap(splitChars);
    gsap.set(chars, { yPercent: 110 });
    ScrollTrigger.create({ trigger: '.visit__title', start: 'top 85%', once: true, onEnter: () => rise(chars, { stagger: 0.05 }) });

    const card = $$('.card');
    gsap.fromTo(card, { rotationX: 16, y: 90, opacity: 0, transformOrigin: '50% 100%' }, {
      stagger: 0.08,
      rotationX: 0,
      y: 0,
      opacity: 1,
      ease: 'none',
      scrollTrigger: { trigger: '.card-wrap', start: 'top 95%', end: 'top 45%', scrub: 0.8 },
    });

    const seal = $('.card__seal');
    gsap.set(seal, { scale: 1.8, opacity: 0, rotation: 8 });
    ScrollTrigger.create({
      trigger: '.card-wrap',
      start: 'top 38%',
      once: true,
      onEnter: () => gsap.to(seal, { scale: 1, opacity: 1, rotation: -12, duration: 0.7, ease: 'power4.in' }),
    });

    if (fine) {
      card.forEach((c) => {
        const rx = gsap.quickTo(c, 'rotationY', { duration: 1, ease: 'power3' });
        const ry = gsap.quickTo(c, 'rotationX', { duration: 1, ease: 'power3' });
        c.addEventListener('pointermove', (e) => {
          const r = c.getBoundingClientRect();
          rx(((e.clientX - r.left) / r.width - 0.5) * 5);
          ry(-((e.clientY - r.top) / r.height - 0.5) * 5);
        });
        c.addEventListener('pointerleave', () => {
          rx(0);
          ry(0);
        });
      });
    }

    gsap.from(['.getting', '.faq'], { y: 50, opacity: 0, stagger: 0.15, duration: 1.2, scrollTrigger: { trigger: '.visit__grid', start: 'top 85%' } });
    $$('.faq details').forEach((d) => {
      const p = $('p', d);
      d.addEventListener('toggle', () => {
        if (d.open && !reduce) gsap.fromTo(p, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.6 });
        setTimeout(() => ScrollTrigger.refresh(), 50);
      });
    });
  })();

  /* ------------------------------------------------------------------------
     8. FOOTER — daisies by night
     ------------------------------------------------------------------------ */
  (function footer() {
    const meadow = new BD.Meadow($('.meadow--footer'), {
      density: 0.95,
      height: 0.8,
      seed: 21,
      greens: ['#3c4229', '#475033', '#525c3a', '#353b25'],
      flowerScale: 1,
    });
    ScrollTrigger.create({
      trigger: '.footer',
      start: 'top 70%',
      once: true,
      onEnter: () => meadow.ready.then(() => (reduce ? meadow.grown() : meadow.grow())),
    });
    gsap.from('.footer__giant > *', { yPercent: 60, opacity: 0, stagger: 0.12, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.footer__giant', start: 'top 95%' } });
    gsap.from('.footer__top > *', { y: 40, opacity: 0, stagger: 0.12, duration: 1.2, scrollTrigger: { trigger: '.footer', start: 'top 75%' } });
  })();

  /* ------------------------------------------------------------------------
     Scene control
     Pinned scenes are made of "beats" (each grapevine count, each petal,
     each Tuesday panel). Inside them:
       - one wheel or trackpad gesture moves you at most one beat, so a hard
         flick can't fly past a slide (keep pushing and it lets you through
         after about a second);
       - when you stop, the page settles on the beat you were heading for,
         so you never end up stranded half-way between two;
       - arrow keys, Page Up/Down and space step beat by beat.
     Everything outside the scenes scrolls freely.
     ------------------------------------------------------------------------ */
  (function sceneControl() {
    let zones = [];
    const build = () => {
      zones = scenes
        .map((sc) => {
          const st = sc.st;
          if (!st) return null;
          let beats = sc.beatsAbs ? sc.beatsAbs() : sc.times().map((t) => st.start + (t / sc.tl.duration()) * (st.end - st.start));
          beats = beats.map(Math.round).sort((a, b) => a - b).filter((b, i, a) => i === 0 || b - a[i - 1] > 30);
          return { start: st.start, end: st.end, lead: st.start - window.innerHeight * 0.4, beats };
        })
        .filter(Boolean)
        .sort((a, b) => a.start - b.start);
    };
    build();
    ScrollTrigger.addEventListener('refresh', build);

    const zoneAt = (y) => zones.find((z) => y >= z.lead && y <= z.end + 2);
    const nearest = (arr, y) => arr.reduce((best, b) => (Math.abs(b - y) < Math.abs(best - y) ? b : best), arr[0]);
    const getY = () => (lenis ? lenis.scroll : window.scrollY);
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    let settling = false;
    let settleTimer = 0;
    const goTo = (y) => {
      settling = true;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => (settling = false), 1600);
      if (lenis) {
        const dur = Math.min(1.1, Math.max(0.5, (Math.abs(y - getY()) / window.innerHeight) * 0.9));
        lenis.scrollTo(y, { duration: dur, easing: ease, onComplete: () => (settling = false) });
      } else {
        window.scrollTo(0, y);
        settling = false;
      }
    };

    /* settle on a beat once scrolling stops */
    let lastDir = 1;
    let idle = 0;
    const settle = () => {
      if (settling || autoScrolling || (lenis && lenis.isTouching)) return;
      const y = getY();
      const z = zoneAt(y);
      if (!z) return;
      const b = z.beats;
      let target;
      if (y < b[0]) {
        target = lastDir > 0 ? b[0] : undefined; // lock into a scene as you arrive
      } else {
        const n = nearest(b, y);
        if (Math.abs(n - y) < 3) return;
        const i = b.indexOf(n);
        const tol = ((b[Math.min(b.length - 1, i + 1)] - b[Math.max(0, i - 1)]) / 2 || window.innerHeight) * 0.16;
        target = lastDir > 0 ? b.find((v) => v >= y - tol) : [...b].reverse().find((v) => v <= y + tol);
      }
      if (target !== undefined && Math.abs(target - y) > 2) goTo(target);
    };
    const onScroll = () => {
      clearTimeout(idle);
      idle = setTimeout(settle, lenis ? 140 : 200);
    };
    let lastInput = 0;
    if (lenis) {
      lenis.on('scroll', (l) => {
        if (l.direction) lastDir = l.direction;
        /* the smooth-scroll easing has a long, near-invisible tail: settle as
           soon as we're crawling (< 0.8px a frame) and you've let go */
        if (!settling && !autoScrolling && Math.abs(l.velocity) < 0.8 && performance.now() - lastInput > 120 && !l.isTouching) {
          clearTimeout(idle);
          settle();
          return;
        }
        onScroll();
      });
    } else {
      let py = window.scrollY;
      window.addEventListener('scroll', () => {
        lastDir = window.scrollY >= py ? 1 : -1;
        py = window.scrollY;
        onScroll();
      }, { passive: true });
    }
    window.addEventListener('touchstart', () => (settling = false), { passive: true });
    window.addEventListener('touchmove', () => (lastInput = performance.now()), { passive: true });

    /* at most one beat per wheel / trackpad gesture */
    const g = { dir: 0, t: 0, ad: 0, from: 0, press: 0 };
    scrollGuard = (e) => {
      settling = false;
      autoScrolling = false;
      lastInput = performance.now();
      const ev = e.event;
      if (!lenis || !ev || !/wheel/.test(ev.type) || !zones.length) return true;
      const d = e.deltaY;
      if (!d) return true;
      const dir = d > 0 ? 1 : -1;
      const now = performance.now();
      const ad = Math.abs(d);
      const fresh = now - g.t > 140 || dir !== g.dir || (ad > 14 && ad > g.ad * 2.2 && g.ad < 10);
      g.t = now;
      g.ad = ad;
      const all = zones.flatMap((z) => z.beats);
      if (fresh) {
        g.dir = dir;
        /* measure from wherever you're already headed, rounded to a beat if
           you're (nearly) resting on one */
        const tgt0 = lenis.targetScroll;
        const pos = dir > 0 ? Math.max(lenis.animatedScroll, tgt0) : Math.min(lenis.animatedScroll, tgt0);
        const near = all.length ? nearest(all, pos) : pos;
        g.from = Math.abs(near - pos) < 40 ? near : pos;
        g.press = 0;
      }
      const ahead = dir > 0 ? all.filter((b) => b > g.from + 4) : all.filter((b) => b < g.from - 4);
      if (!ahead.length) return true;
      const ceil = dir > 0 ? Math.min(...ahead) : Math.max(...ahead);
      const tgt = lenis.targetScroll;
      if (dir > 0 ? tgt + d <= ceil : tgt + d >= ceil) return true;
      e.deltaY = ceil - tgt;
      if (ad > 4) {
        g.press = g.press || now;
        if (now - g.press > 950) {
          g.from = ceil; // still pushing: let them through to the next beat
          g.press = 0;
        }
      }
      if (Math.abs(e.deltaY) < 0.5) {
        if (ev.cancelable) ev.preventDefault();
        return false;
      }
      return true;
    };

    /* keyboard: step through a scene one beat at a time */
    window.addEventListener('keydown', (ev) => {
      if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
      if (ev.key === ' ' && a && a.closest && a.closest('a, button, summary')) return;
      const down = ev.key === 'ArrowDown' || ev.key === 'PageDown' || (ev.key === ' ' && !ev.shiftKey);
      const up = ev.key === 'ArrowUp' || ev.key === 'PageUp' || (ev.key === ' ' && ev.shiftKey);
      if (!down && !up) return;
      const y = getY();
      const z = zoneAt(y + (down ? 4 : -4));
      if (!z) return;
      const target = down ? z.beats.find((v) => v > y + 4) : [...z.beats].reverse().find((v) => v < y - 4);
      if (target === undefined) return;
      ev.preventDefault();
      goTo(target);
    });

    window.BD.scenes = () => zones;
  })();

  /* ------------------------------------------------------------------------
     Nav
     ------------------------------------------------------------------------ */
  (function nav() {
    const navEl = $('.nav');
    const dark = (on) => navEl.classList.toggle('is-dark', on);
    ['.hoedown', '.footer'].forEach((sel) =>
      ScrollTrigger.create({ trigger: sel, start: 'top 40px', end: 'bottom 40px', onToggle: (st) => dark(st.isActive) })
    );
    const tue = ScrollTrigger.getAll().find((st) => st.pin === $('.tuesday__pin'));
    if (tue) {
      ScrollTrigger.create({
        trigger: '.tuesday',
        start: () => tue.start + (tue.end - tue.start) * 0.62,
        end: () => tue.end + window.innerHeight,
        onToggle: (st) => dark(st.isActive),
      });
    }
    let lastY = 0;
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const y = self.scroll();
        navEl.classList.toggle('is-hidden', y > lastY && y > window.innerHeight * 0.8);
        lastY = y;
      },
    });
    $$('.nav__links a').forEach((a) => {
      const sec = $(a.getAttribute('href'));
      if (sec) ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-active', s.isActive) });
    });
  })();

  fontsLoaded.then(() => ScrollTrigger.refresh());
  window.scrollTo(0, 0);
  runLoader();

  window.BD.lenis = lenis;
  window.BD.petals = petals;
})();
