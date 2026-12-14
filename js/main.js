/* ==========================================================================
   Boots & Daisies — choreography
   Smooth scroll (Lenis) + GSAP ScrollTrigger drive the whole evening.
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
     Paint the hand-made art into the page
     ------------------------------------------------------------------------ */
  const outlineDaisy = (n = 12) => BD.daisyIcon({ petals: n, petal: '#fffaf0', center: '#f7b928', stroke: '#2b1d14', sw: 3 });
  fill('[data-art="mark"]', outlineDaisy(12));
  fill('[data-art="cursor"]', outlineDaisy(10));
  fill('[data-art="badge"]', (el) =>
    el.closest('.footer') ? BD.badge(el.dataset.text || '', { fill: '#2b1d14', ink: '#f7b928' }) : BD.badge(el.dataset.text || '')
  );
  fill('[data-art="scroll-prints"]', BD.bootPrint('L') + BD.bootPrint('R'));
  fill('[data-art="loader-daisy"]', BD.daisy({ petals: 13, seed: 4, len: 66, width: 12.5, core: 21, veins: true, back: false }));
  fill('[data-art="river"]', BD.art.river());
  fill('[data-art="boot-small"]', BD.boot({ label: 'A cowboy boot' }));
  fill('[data-art="trainer"]', BD.art.trainer());
  fill('[data-art="prints"]', BD.bootPrint('L') + BD.bootPrint('R'));
  fill('[data-art="record"]', BD.art.record());
  fill('[data-art="hat"]', BD.art.hat());
  fill('[data-art="star"]', (el) => BD.art.star(['#ff6fae', '#f7b928', '#8fb7ff'][$$('[data-art="star"]').indexOf(el) % 3]));
  fill('[data-art="ticket-daisy"]', BD.daisy({ petals: 16, seed: 9, len: 62, back: false }));

  /* Marquee content */
  $$('[data-marquee]').forEach((track) => {
    const words = track.dataset.marquee.split('|');
    const sep = track.closest('.marquee--b') ? BD.art.star('#f7b928') : outlineDaisy(10);
    const chunk = words.map((w) => `<span class="marquee__item">${w}${sep}</span>`).join('');
    track.innerHTML = chunk.repeat(4);
  });

  /* ------------------------------------------------------------------------
     Text splitting helpers
     ------------------------------------------------------------------------ */
  function splitChars(el) {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.innerHTML = Array.from(text)
      .map((c) => (c === ' ' ? ' ' : `<span class="ch" aria-hidden="true">${c}</span>`))
      .join('');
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

  /* ------------------------------------------------------------------------
     Smooth scroll
     ------------------------------------------------------------------------ */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollToTarget = (target, opts = {}) => {
    if (lenis) lenis.scrollTo(target, Object.assign({ duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) }, opts));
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
     Particles + cursor
     ------------------------------------------------------------------------ */
  const petals = new BD.Petals($('.petals-canvas'), { ambient: reduce ? 0 : window.innerWidth < 700 ? 7 : 13 });
  if (lenis) lenis.on('scroll', (l) => (petals.scrollVel = l.velocity));

  if (fine) {
    const cur = $('.cursor');
    const daisy = $('.cursor__daisy');
    const label = $('.cursor__label');
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
    let rot = 0, lx = 0;
    window.addEventListener('pointermove', (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
      rot += (e.clientX - lx) * 0.6;
      lx = e.clientX;
      gsap.to(daisy.firstChild, { rotation: rot, duration: 0.6, overwrite: true });
    });
    const words = ['Yeehaw!', 'Howdy!', 'Giddy up!', 'Let\'s go!'];
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('a, button, summary');
      cur.classList.toggle('is-link', !!t);
      if (t) label.textContent = t.dataset.cursor || words[(Math.random() * words.length) | 0];
    });
    document.documentElement.style.cursor = 'none';
    const style = document.createElement('style');
    style.textContent = 'a, button, summary, * { cursor: none !important; }';
    document.head.appendChild(style);
  }

  /* Click anywhere quiet for a little shower of daisies */
  document.addEventListener('click', (e) => {
    if (reduce || e.target.closest('a, button, summary, input')) return;
    petals.burst(e.clientX, e.clientY, 10, { power: 6, lift: 3, kinds: ['daisy', 'petal'] });
  });

  /* ------------------------------------------------------------------------
     LOADER — she loves me, she loves me not…
     ------------------------------------------------------------------------ */
  const pageLoaded = new Promise((res) => {
    if (document.readyState === 'complete') res();
    else window.addEventListener('load', res);
  });
  const fontsLoaded = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const sprites = BD.loadSprites();
  const minTime = new Promise((r) => setTimeout(r, reduce ? 0 : 400));
  const ready = Promise.race([
    Promise.all([pageLoaded, fontsLoaded, sprites, minTime]),
    new Promise((r) => setTimeout(r, 6000)),
  ]);

  function runLoader() {
    const loader = $('.loader');
    const svg = $('.loader__flower svg');
    const word = $('.loader__word');
    const petalsEls = $$('.petal', svg).sort((a, b) => +a.dataset.a - +b.dataset.a);
    const setWord = (w) => {
      word.textContent = w;
      gsap.fromTo(word, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.18, ease: 'power2.out' });
    };
    if (reduce) {
      return ready.then(() => {
        heroIntro();
        gsap.to(loader, { opacity: 0, duration: 0.4, onComplete: () => loader.remove() });
      });
    }
    gsap.set(svg, { scale: 0.4, rotation: -90, opacity: 0 });
    const intro = gsap.to(svg, { scale: 1, rotation: 0, opacity: 1, duration: 0.75, ease: 'back.out(1.6)' });

    return intro.then(() => {
      const pluck = gsap.timeline();
      petalsEls.forEach((p, i) => {
        const a = (+p.dataset.a * Math.PI) / 180;
        const at = i * 0.1;
        pluck.to(p, {
          x: Math.sin(a) * 150 + gsap.utils.random(-30, 30),
          y: -Math.cos(a) * 150 + 170,
          rotation: gsap.utils.random(-220, 220),
          opacity: 0,
          duration: 1.1,
          ease: 'power2.out',
          transformOrigin: '50% 50%',
        }, at);
        pluck.call(() => setWord(i === petalsEls.length - 1 ? 'loves me!' : i % 2 === 0 ? 'loves me' : 'loves me not'), null, at);
      });
      return new Promise((r) => setTimeout(r, (pluck.duration() - 0.75) * 1000)).then(() => ready);
    }).then(() => {
      const core = $('.core', svg);
      const out = gsap.timeline();
      out.to(word, { yPercent: -100, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0)
        .to(core, { scale: 34, svgOrigin: '0 0', duration: 1.15, ease: 'power3.in' }, 0.05)
        .add(() => heroIntro(), 0.85)
        .to(loader, { opacity: 0, duration: 0.55, ease: 'power1.out' }, 0.95)
        .add(() => loader.remove());
      return out;
    });
  }

  /* ------------------------------------------------------------------------
     1. HERO
     ------------------------------------------------------------------------ */
  const heroMeadow = new BD.Meadow($('.meadow--hero'), { density: 1, height: 0.92, seed: 8 });
  const heroChars = $$('.hero__title [data-split]').flatMap(splitChars);
  gsap.set(heroChars, { yPercent: -140, rotation: () => gsap.utils.random(-30, 30), opacity: 0 });
  gsap.set('.hero__amp', { scale: 0, rotation: -120 });
  gsap.set(['.hero__kicker', '.hero__sub', '.hero__ctas', '.hero__foot'], { y: 24, opacity: 0 });
  gsap.set('.hero__badge', { scale: 0, rotation: -140 });
  gsap.set('.hero__sun', { yPercent: 35, scale: 0.75 });
  gsap.set('.hero__rays', { opacity: 0 });

  if (fine && !reduce) {
    heroChars.forEach((ch) =>
      ch.addEventListener('pointerenter', () => {
        if (!heroPlayed || gsap.isTweening(ch)) return;
        gsap.timeline()
          .to(ch, { yPercent: -14, rotation: gsap.utils.random(-10, 10), duration: 0.16, ease: 'power2.out' })
          .to(ch, { yPercent: 0, rotation: 0, duration: 0.7, ease: 'bounce.out' });
      })
    );
  }

  let heroPlayed = false;
  function heroIntro() {
    if (heroPlayed) return;
    heroPlayed = true;
    document.body.classList.remove('is-loading');
    if (lenis) lenis.start();
    if (reduce) {
      gsap.set(heroChars, { yPercent: 0, rotation: 0, opacity: 1 });
      gsap.set('.hero__amp', { scale: 1, rotation: 0 });
      gsap.set(['.hero__kicker', '.hero__sub', '.hero__ctas', '.hero__foot'], { y: 0, opacity: 1 });
      gsap.set('.hero__badge', { scale: 1, rotation: 12 });
      gsap.set('.hero__sun', { yPercent: 0, scale: 1 });
      gsap.set('.hero__rays', { opacity: 1 });
      heroMeadow.ready.then(() => heroMeadow.grown());
      ScrollTrigger.refresh();
      return;
    }
    const tl = gsap.timeline();
    tl.to('.hero__sun', { yPercent: 0, scale: 1, duration: 2.2, ease: 'power3.out' }, 0)
      .to('.hero__rays', { opacity: 1, duration: 2 }, 0.2)
      .to(heroChars, {
        yPercent: 0,
        rotation: 0,
        opacity: 1,
        duration: 1.15,
        ease: 'bounce.out',
        stagger: { each: 0.07 },
      }, 0.15)
      .to('.hero__amp', { scale: 1, rotation: 0, duration: 1.2, ease: 'elastic.out(1, 0.45)' }, 0.75)
      .to('.hero__kicker', { y: 0, opacity: 1, duration: 0.8 }, 0.4)
      .to(['.hero__sub', '.hero__ctas'], { y: 0, opacity: 1, duration: 0.9, stagger: 0.12 }, 1.1)
      .to('.hero__badge', { scale: 1, rotation: 12, duration: 1.3, ease: 'elastic.out(1, 0.5)' }, 1.2)
      .to('.hero__foot', { y: 0, opacity: 1, duration: 0.8 }, 1.5)
      .add(() => {
        heroMeadow.ready.then(() => (reduce ? heroMeadow.grown() : heroMeadow.grow()));
      }, 0.3)
      .add(() => {
        const r = $('.hero__line--2').getBoundingClientRect();
        if (!reduce) petals.burst(r.left + r.width * 0.6, r.top + r.height * 0.4, 26, { power: 10, kinds: ['petal', 'daisy'] });
      }, 1.2);
    ScrollTrigger.refresh();
  }

  /* Hero scroll-away: title splits apart, sun sets behind the daisies */
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero__line--1', { xPercent: -18, ease: 'none' }, 0)
    .to('.hero__line--2', { xPercent: 14, ease: 'none' }, 0)
    .to('.hero__title', { yPercent: 35, ease: 'none' }, 0)
    .to(['.hero__sub', '.hero__ctas', '.hero__kicker'], { opacity: 0, y: -40, ease: 'none' }, 0)
    .to('.hero__sky', { yPercent: 28, ease: 'none' }, 0)
    .to('.meadow--hero', { yPercent: 12, ease: 'none' }, 0)
    .to('.hero__badge', { yPercent: -120, rotation: 140, ease: 'none' }, 0);

  /* ------------------------------------------------------------------------
     Marquees — speed & direction follow your scroll
     ------------------------------------------------------------------------ */
  $$('.marquee__track').forEach((track) => {
    const dir = +(track.dataset.dir || 1);
    let x = 0;
    let half = track.scrollWidth / 2;
    window.addEventListener('resize', () => (half = track.scrollWidth / 2));
    gsap.ticker.add(() => {
      const v = lenis ? lenis.velocity : 0;
      const sd = lenis && lenis.direction ? lenis.direction : 1;
      x -= (0.6 + Math.min(Math.abs(v) * 0.25, 14)) * dir * sd;
      if (half) x = ((x % half) - half) % half;
      track.style.transform = `translate3d(${x}px,0,0)`;
    });
  });

  /* ------------------------------------------------------------------------
     2. THE CLASS — the boot sprouts a bouquet as you read
     ------------------------------------------------------------------------ */
  function buildBouquet() {
    const art = $('.class__art');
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
      const leafAt = [(sx + cx) / 2, (sy + cy) / 2 - 10];
      if (i < 5) {
        const side = ex < sx ? -1 : 1;
        stemSvg += `<path class="bq-leaf" d="M${leafAt[0]} ${leafAt[1]} q${side * 30} -12 ${side * 52} -44 q${-side * 34} 4 ${-side * 52} 44z" />`;
      }
      const d = BD.daisy({ seed: st.seed, petals: 19 + (i % 3) * 2, veins: st.size > 70 });
      heads += `<g class="bq-head" data-o="${order.indexOf(i)}" transform="translate(${ex} ${ey}) scale(${(st.size / 95).toFixed(3)})"><g class="bq-bloom">${strip(d)}</g></g>`;
    });
    art.insertAdjacentHTML(
      'beforeend',
      `<svg class="bouquet" viewBox="-60 -380 560 870" aria-hidden="true">` +
        `<g fill="none" stroke="#5c7a2f" stroke-width="7" stroke-linecap="round">${stemSvg}</g>` +
        `<g>${strip(BD.boot({ label: '' }))}</g>` +
        `<g>${heads}</g></svg>`
    );
    $('.class__stems').remove();
    $('.class__boot').remove();
    $('.class__heads').remove();
    $$('.bq-leaf', art).forEach((l) => l.setAttribute('fill', '#6f8f3a'));
    return {
      stems: $$('.bq-stem', art),
      leaves: $$('.bq-leaf', art),
      blooms: $$('.bq-head', art)
        .sort((a, b) => a.dataset.o - b.dataset.o)
        .map((h) => $('.bq-bloom', h)),
    };
  }
  const bouquet = buildBouquet();
  const words = splitWords($('.class__manifesto'));

  bouquet.stems.forEach((p) => {
    const L = p.getTotalLength();
    p.style.strokeDasharray = L;
    p.style.strokeDashoffset = L;
  });
  gsap.set(bouquet.blooms, { scale: 0, rotation: -140, transformOrigin: '50% 50%' });
  gsap.set(bouquet.leaves, { scale: 0, transformOrigin: '0% 100%' });

  const mm = gsap.matchMedia();
  mm.add({ desk: '(min-width: 1001px)', mob: '(max-width: 1000px)' }, (ctx) => {
    const { desk } = ctx.conditions;
    const tl = gsap.timeline({
      scrollTrigger: desk
        ? { trigger: '.class__pin', start: 'top top', end: '+=140%', pin: true, scrub: 0.8 }
        : { trigger: '.class__pin', start: 'top 70%', end: 'bottom 60%', scrub: 0.8 },
    });
    tl.to(words, { opacity: 1, duration: 0.4, stagger: 0.09, ease: 'none' }, 0);
    const span = words.length * 0.09;
    bouquet.stems.forEach((s, i) => tl.to(s, { strokeDashoffset: 0, duration: span * 0.35, ease: 'power1.inOut' }, i * span * 0.06));
    tl.to(bouquet.leaves, { scale: 1, duration: span * 0.15, stagger: span * 0.04, ease: 'back.out(2)' }, span * 0.2);
    bouquet.blooms.forEach((b, i) => tl.to(b, { scale: 1, rotation: 0, duration: span * 0.18, ease: 'back.out(1.8)' }, span * 0.28 + i * span * 0.075));
    tl.from('.class__tag', { scale: 0, rotation: -40, duration: span * 0.12, ease: 'back.out(2)' }, span * 0.85);
    return () => {};
  });

  /* Count-up numbers */
  $$('[data-count]').forEach((el) => {
    const to = +el.dataset.count;
    const from = to === 0 ? 7 : 0;
    const o = { v: from };
    el.textContent = from;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) }),
    });
  });

  /* ------------------------------------------------------------------------
     3. LEARN A STEP — scroll-scrubbed grapevine
     ------------------------------------------------------------------------ */
  (function steps() {
    const floor = $('.floor');
    const ghostsWrap = $('.floor__ghosts');
    const footEl = { L: $('.foot--L'), R: $('.foot--R') };
    footEl.L.innerHTML = BD.bootPrint('L');
    footEl.R.innerHTML = BD.bootPrint('R');
    const pow2 = $('.floor__pow').cloneNode(true);
    pow2.textContent = 'Stomp!';
    floor.appendChild(pow2);
    const pows = [$('.floor__pow'), pow2];

    const u = () => floor.getBoundingClientRect().width / 7;
    const start = { L: { x: -1.8, y: 0, r: -6 }, R: { x: -0.6, y: 0, r: 6 } };
    const moves = [
      { f: 'R', x: 0.6, y: 0, r: 6, name: 'Step right' },
      { f: 'L', x: 0.72, y: 0.8, r: 16, name: 'Cross behind' },
      { f: 'R', x: 1.8, y: 0, r: 6, name: 'Step right' },
      { f: 'L', x: 0.6, y: 0, r: -6, name: 'Touch & clap!', pow: 0 },
      { f: 'L', x: -0.6, y: 0, r: -6, name: 'Step left' },
      { f: 'R', x: -0.72, y: 0.8, r: -16, name: 'Cross behind' },
      { f: 'L', x: -1.8, y: 0, r: -6, name: 'Step left' },
      { f: 'R', x: -0.6, y: 0, r: 6, name: 'Stomp!', pow: 1 },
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

    const T0 = 3.4; // when the steps begin (after the count-in)
    const STEP = 1.25;
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });

    /* count-in */
    tl.to('.steps__head', { opacity: 0.25, duration: 0.4 }, 0.4);
    $$('.countin span').forEach((n, i) => {
      const at = 0.6 + i * 0.65;
      tl.fromTo(n, { scale: 2.4, opacity: 0, rotation: i % 2 ? 10 : -10 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.3, ease: 'power3.out' }, at)
        .to(n, { scale: 0.5, opacity: 0, duration: 0.25, ease: 'power2.in' }, at + 0.4);
    });
    tl.to('.steps__head', { opacity: 1, duration: 0.4 }, T0 - 0.5);
    tl.fromTo(floor, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out' }, T0 - 0.6);
    tl.fromTo(['.counts', '.steps__call'], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }, T0 - 0.5);

    const NR = { immediateRender: false };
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
      tl.fromTo(footEl[m.f], { scale: 1 }, Object.assign({ scale: 1.22, duration: 0.37, ease: 'power1.out' }, NR), at);
      tl.fromTo(footEl[m.f], { scale: 1.22 }, Object.assign({ scale: 1, duration: 0.3, ease: 'power3.in' }, NR), at + 0.42);
      gsap.set(rings[i], { x: () => m.x * u(), y: () => m.y * u(), opacity: 0 });
      tl.fromTo(rings[i], { scale: 0.3, opacity: 0.9 }, Object.assign({ scale: 1.5, opacity: 0, duration: 0.5, ease: 'power2.out' }, NR), at + 0.72);
      if (m.pow !== undefined) {
        tl.fromTo(pows[m.pow], { scale: 0, opacity: 0, rotation: -30 }, Object.assign({ scale: 1, opacity: 1, rotation: m.pow ? 5 : -6, duration: 0.3, ease: 'back.out(3)' }, NR), at + 0.7)
          .fromTo(pows[m.pow], { scale: 1, opacity: 1 }, Object.assign({ scale: 0.8, opacity: 0, duration: 0.25, ease: 'power2.in' }, NR), at + 1.15);
        tl.fromTo(floor, { x: 0 }, Object.assign({ keyframes: [{ x: -8, duration: 0.04 }, { x: 7, duration: 0.04 }, { x: -4, duration: 0.04 }, { x: 0, duration: 0.05 }] }, NR), at + 0.74);
      }
      Object.assign(pos[m.f], { x: m.x, y: m.y, r: m.r });
    });
    gsap.set(pows, { opacity: 0 });

    const TEND = T0 + moves.length * STEP;
    tl.to([floor, '.counts', '.steps__call'], { opacity: 0.08, duration: 0.6 }, TEND + 0.2)
      .to('.steps__head', { opacity: 0, duration: 0.5 }, TEND + 0.2)
      .fromTo('.steps__done', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, TEND + 0.45)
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
        const m = moves[Math.max(0, idx)];
        callNum.textContent = Math.max(0, idx) + 1;
        callName.textContent = m.name;
        if (idx >= 0) gsap.fromTo([callNum, callName], { y: 18, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.05, overwrite: true });
      }
      if (t > TEND + 0.6 && !celebrated) {
        celebrated = true;
        if (!reduce && stepsST && stepsST.isActive) {
          petals.burst(window.innerWidth * 0.3, window.innerHeight * 0.55, 26, { power: 12, kinds: ['star', 'daisy'] });
          petals.burst(window.innerWidth * 0.7, window.innerHeight * 0.55, 26, { power: 12, kinds: ['star', 'daisy'] });
        }
      }
      if (t < TEND) celebrated = false;
    });
    stepsST = ScrollTrigger.create({
      trigger: '.steps__pin',
      start: 'top top',
      end: () => '+=' + window.innerHeight * 5.4,
      pin: true,
      scrub: 0.6,
      animation: tl,
      invalidateOnRefresh: true,
    });
  })();

  /* ------------------------------------------------------------------------
     4. IT LOVES YOU BACK — a giant daisy turns, petal by petal
     ------------------------------------------------------------------------ */
  (function love() {
    const reasons = $$('.reason');
    const N = reasons.length; // 9 labelled petals
    const P = N * 2; // 18 petals
    const core = 62, len = 182, W = 25;
    const R = core + len + 10;
    let petalsSvg = '';
    for (let i = 0; i < P; i++) {
      const a = (360 / P) * i;
      const labelled = i % 2 === 0;
      const L = labelled ? len : len * 0.9;
      const label = labelled
        ? `<text class="petal-label" transform="rotate(90)" x="${-(core + L * 0.9)}" y="3">${$('b', reasons[i / 2]).textContent}</text>`
        : '';
      petalsSvg += `<g class="petal${labelled ? ' petal--label' : ''}"><g transform="rotate(${a})"><path d="${BD.petalPath(core, L, labelled ? W : W * 0.9)}"/>` +
        `<path d="M0 ${-core - 8} L0 ${-core - L * 0.86}" stroke="#e6d8b8" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".6"/>${label}</g></g>`;
    }
    let dots = '';
    const Nd = 230;
    const c = (core * 0.88) / Math.sqrt(Nd);
    for (let k = 1; k < Nd; k++) {
      const ang = k * 2.39996, rr = c * Math.sqrt(k);
      dots += `<circle cx="${(Math.cos(ang) * rr).toFixed(1)}" cy="${(Math.sin(ang) * rr).toFixed(1)}" r="${(0.9 + (k / Nd) * 2.2).toFixed(2)}"/>`;
    }
    $('.love__daisy').innerHTML =
      `<svg viewBox="${-R} ${-R} ${R * 2} ${R * 2}">` +
      `<defs><radialGradient id="lovePetal" cx="0" cy="0" r="${core + len}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e9dcc0"/><stop offset=".38" stop-color="#fffdf7"/><stop offset="1" stop-color="#fffaf0"/></radialGradient>` +
      `<radialGradient id="loveCore" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffe98a"/><stop offset=".55" stop-color="#fbc22c"/><stop offset="1" stop-color="#e0860f"/></radialGradient></defs>` +
      `<g fill="url(#lovePetal)">${petalsSvg}</g>` +
      `<circle r="${core + 5}" fill="rgba(80,50,10,.14)"/><circle r="${core}" fill="url(#loveCore)"/><g fill="#b8600c" opacity=".38">${dots}</g></svg>`;

    const labelled = $$('.love__daisy .petal--label');
    const daisy = $('.love__daisy');
    const meter = $('.love__meter span');
    const rotFor = (i) => -90 - i * 40;
    let current = 0;

    const show = (i) => {
      if (i === current) return;
      const prev = reasons[current];
      const next = reasons[i];
      const dir = i > current ? 1 : -1;
      gsap.to(prev, { opacity: 0, y: -30 * dir, duration: 0.35, ease: 'power2.in', overwrite: true });
      gsap.fromTo(next, { opacity: 0, y: 40 * dir }, { opacity: 1, y: 0, duration: 0.6, delay: 0.15, ease: 'power3.out', overwrite: true });
      gsap.to(labelled[current], { scale: 1, svgOrigin: '0 0', duration: 0.5 });
      gsap.to(labelled[i], { scale: 1.07, svgOrigin: '0 0', duration: 0.7, ease: 'elastic.out(1, 0.5)' });
      $$('path', labelled[current])[0].setAttribute('fill', 'url(#lovePetal)');
      $$('path', labelled[i])[0].setAttribute('fill', '#ffe7a0');
      current = i;
    };
    $$('path', labelled[0])[0].setAttribute('fill', '#ffe7a0');
    gsap.set(labelled[0], { scale: 1.07, svgOrigin: '0 0' });

    /* entrance: the daisy rolls in */
    gsap.fromTo(daisy, { rotation: 40, scale: 0.55 }, {
      rotation: rotFor(0),
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '.love', start: 'top bottom', end: 'top top', scrub: 0.6 },
    });

    const tl = gsap.timeline({
      onUpdate: () => {
        const rot = gsap.getProperty(daisy, 'rotation');
        show(Math.max(0, Math.min(N - 1, Math.round((-90 - rot) / 40))));
      },
    });
    for (let i = 1; i < N; i++) {
      tl.fromTo(daisy, { rotation: rotFor(i - 1) }, { rotation: rotFor(i), duration: 1, ease: 'power2.inOut', immediateRender: false }).to({}, { duration: 0.45 });
    }
    tl.fromTo(meter, { scaleX: 1 / N }, { scaleX: 1, duration: tl.duration(), ease: 'none', immediateRender: false }, 0);
    tl.fromTo(daisy, { scale: 1 }, { scale: 1.06, duration: 0.6, ease: 'power1.inOut', immediateRender: false });

    ScrollTrigger.create({
      trigger: '.love__pin',
      start: 'top top',
      end: () => '+=' + window.innerHeight * 4.2,
      pin: true,
      scrub: 0.7,
      animation: tl,
    });
    gsap.from('.love__text > *:not(.love__reasons)', {
      y: 50,
      opacity: 0,
      stagger: 0.1,
      duration: 1,
      scrollTrigger: { trigger: '.love', start: 'top 60%' },
    });
  })();

  /* ------------------------------------------------------------------------
     5. A TUESDAY AT THE PIER — horizontal sunset
     ------------------------------------------------------------------------ */
  (function tuesday() {
    const pin = $('.tuesday__pin');
    const track = $('.tuesday__track');
    const stars = $('.tuesday__stars');
    const clock = $('.tuesday__time');
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 100 + '%';
      s.style.opacity = (0.3 + Math.random() * 0.7).toFixed(2);
      s.style.transform = `scale(${(0.4 + Math.random()).toFixed(2)})`;
      stars.appendChild(s);
    }
    const sun = $('.tuesday__sun');
    sun.innerHTML = '<span class="tuesday__sun-red"></span>';

    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const scrollLen = () => dist() * 1.15;
    const fmt = (p) => {
      const mins = Math.round(15 + 75 * p);
      return `${6 + Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
    };
    let lastClock = '';
    const move = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      onUpdate: function () {
        const t = fmt(this.progress());
        if (t !== lastClock) clock.textContent = lastClock = t;
      },
      scrollTrigger: {
        trigger: pin,
        start: 'top top',
        end: () => '+=' + scrollLen(),
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });

    gsap.timeline({
      scrollTrigger: { trigger: '.tuesday', start: 'top top', end: () => '+=' + scrollLen(), scrub: 0.8, invalidateOnRefresh: true },
    })
      .to(pin, { keyframes: { backgroundColor: ['#f9d27a', '#f6b45e', '#ee8b5a', '#c4606c', '#6e3b66', '#2e1f4a', '#1c1633'], easeEach: 'none' }, ease: 'none', duration: 1 }, 0)
      .to(pin, { color: '#f7efdf', duration: 0.12, ease: 'none' }, 0.5)
      .to(sun, { top: '150%', left: '42%', scale: 1.3, duration: 1, ease: 'power1.in' }, 0)
      .to('.tuesday__sun-red', { opacity: 1, duration: 0.7, ease: 'none' }, 0.1)
      .to(stars, { opacity: 1, duration: 0.3, ease: 'none' }, 0.7)
      .to('.tuesday__progress span', { scaleX: 1, duration: 1, ease: 'none' }, 0);

    $$('.panel:not(.panel--intro)').forEach((panel) => {
      gsap.from(panel.children, {
        y: 70,
        opacity: 0,
        stagger: 0.07,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: panel, containerAnimation: move, start: 'left 88%', toggleActions: 'play none none reverse' },
      });
    });
    /* the boot prints take turns stepping */
    gsap.to('.panel__art--prints svg', { y: -14, duration: 0.45, stagger: { each: 0.45, repeat: -1, yoyo: true }, ease: 'power1.inOut' });
    gsap.to('.panel__art--record .spin', { rotation: 360, svgOrigin: '0 0', duration: 3.2, repeat: -1, ease: 'none' });
  })();

  /* ------------------------------------------------------------------------
     6. HOEDOWN — disco ball, festoon lights, neon
     ------------------------------------------------------------------------ */
  (function hoedown() {
    const section = $('.hoedown');
    const ball = new BD.DiscoBall($('.hoedown__disco'));
    ScrollTrigger.create({
      trigger: section,
      start: 'top 85%',
      end: 'top 5%',
      scrub: 0.8,
      onUpdate: (s) => (ball.drop = s.progress),
    });
    if (lenis) lenis.on('scroll', (l) => (ball.boost = Math.min(0.08, Math.abs(l.velocity) * 0.0025)));

    /* festoon lights, rebuilt to the real width so bulbs stay round */
    const svg = $('.hoedown__lights');
    const build = () => {
      const w = section.clientWidth;
      const h = svg.clientHeight || 220;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const strands = [
        { y0: 10, sag: h * 0.62, count: Math.round(w / 70) },
        { y0: -10, sag: h * 0.95, count: Math.round(w / 90), offset: 0.5 },
      ];
      let out = `<defs><filter id="bulbGlow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
      const colors = ['#ffd36b', '#ff8fc4', '#fff3d6', '#ffb36b'];
      strands.forEach((st, si) => {
        const d = `M-20 ${st.y0} Q${w / 2} ${st.y0 + st.sag * 2} ${w + 20} ${st.y0}`;
        out += `<path d="${d}" fill="none" stroke="rgba(255,240,220,.35)" stroke-width="1.5"/>`;
        for (let i = 0; i < st.count; i++) {
          const t = (i + (st.offset || 0.5)) / st.count;
          const x = (1 - t) * (1 - t) * -20 + 2 * (1 - t) * t * (w / 2) + t * t * (w + 20);
          const y = (1 - t) * (1 - t) * st.y0 + 2 * (1 - t) * t * (st.y0 + st.sag * 2) + t * t * st.y0;
          const col = colors[(i + si) % colors.length];
          out += `<g class="bulb-wrap" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-3" y="-2" width="6" height="7" rx="1" fill="#3a2d40"/>` +
            `<ellipse class="bulb" cx="0" cy="13" rx="6.5" ry="9" fill="${col}"/></g>`;
        }
      });
      svg.innerHTML = out;
      $$('.bulb', svg).forEach((b) => {
        gsap.to(b, { opacity: () => gsap.utils.random(0.35, 0.8), duration: () => gsap.utils.random(0.4, 1.6), repeat: -1, yoyo: true, ease: 'sine.inOut', delay: Math.random() * 2 });
      });
    };
    build();
    window.addEventListener('resize', gsap.utils.debounce ? gsap.utils.debounce(build, 200) : build);

    const neon = $('[data-neon]');
    const chars = splitChars(neon);
    gsap.set(chars, { opacity: 0.06 });
    gsap.set('.hoedown__bang', { opacity: 0.06 });
    ScrollTrigger.create({
      trigger: '.hoedown__title',
      start: 'top 75%',
      once: true,
      onEnter: () => {
        chars.forEach((c, i) => {
          gsap.to(c, {
            keyframes: [
              { opacity: 1, duration: 0.05 },
              { opacity: 0.15, duration: 0.06 },
              { opacity: 1, duration: 0.04 },
              { opacity: 0.3, duration: 0.08 },
              { opacity: 1, duration: 0.05 },
            ],
            delay: 0.1 + Math.random() * 0.9,
          });
        });
        gsap.to('.hoedown__bang', { opacity: 1, scale: 1, duration: 0.6, delay: 1.2, ease: 'elastic.out(1, 0.4)', startAt: { scale: 2.5 } });
      },
    });
    /* an occasional neon buzz */
    gsap.to(chars[2], { opacity: 0.55, duration: 0.05, repeat: -1, repeatDelay: 4.2, yoyo: true, delay: 5 });

    gsap.from(['.hoedown__lede', '.hcard', '.hoedown__inner .btn'], {
      y: 60,
      opacity: 0,
      stagger: 0.1,
      duration: 1,
      scrollTrigger: { trigger: '.hoedown__lede', start: 'top 85%' },
    });
  })();

  /* ------------------------------------------------------------------------
     7. VISIT — dawn, ticket & stamp
     ------------------------------------------------------------------------ */
  (function visit() {
    const title = $('.visit__title');
    const chars = splitChars(title);
    gsap.from(chars, {
      yPercent: 110,
      rotation: () => gsap.utils.random(-14, 14),
      opacity: 0,
      stagger: 0.045,
      duration: 1.1,
      ease: 'back.out(1.7)',
      scrollTrigger: { trigger: title, start: 'top 82%' },
    });

    const ticket = $('.ticket');
    gsap.fromTo(ticket, { rotationX: 55, y: 120, opacity: 0, transformOrigin: '50% 100%' }, {
      rotationX: 0,
      y: 0,
      opacity: 1,
      ease: 'none',
      scrollTrigger: { trigger: '.ticket-wrap', start: 'top 95%', end: 'top 45%', scrub: 0.7 },
    });

    const stamp = $('.ticket__stamp');
    gsap.set(stamp, { scale: 3.2, opacity: 0, rotation: 14 });
    ScrollTrigger.create({
      trigger: '.ticket-wrap',
      start: 'top 40%',
      once: true,
      onEnter: () => {
        gsap.timeline()
          .to(stamp, { scale: 1, opacity: 0.88, rotation: -14, duration: 0.42, ease: 'power4.in' })
          .fromTo(ticket, { y: 6 }, { y: 0, duration: 0.6, ease: 'elastic.out(1.2, 0.3)' })
          .add(() => {
            const r = stamp.getBoundingClientRect();
            if (!reduce) petals.burst(r.left + r.width / 2, r.top + r.height / 2, 16, { power: 7, kinds: ['star', 'petal'] });
          }, 0.42);
      },
    });

    if (fine) {
      const rx = gsap.quickTo(ticket, 'rotationY', { duration: 0.8, ease: 'power3' });
      const ry = gsap.quickTo(ticket, 'rotationX', { duration: 0.8, ease: 'power3' });
      ticket.addEventListener('pointermove', (e) => {
        const r = ticket.getBoundingClientRect();
        rx(((e.clientX - r.left) / r.width - 0.5) * 10);
        ry(-((e.clientY - r.top) / r.height - 0.5) * 10);
      });
      ticket.addEventListener('pointerleave', () => {
        rx(0);
        ry(0);
      });
    }

    gsap.from(['.getting', '.faq'], {
      y: 60,
      opacity: 0,
      stagger: 0.15,
      duration: 1.1,
      scrollTrigger: { trigger: '.visit__grid', start: 'top 85%' },
    });

    /* smooth FAQ open */
    $$('.faq details').forEach((d) => {
      const p = $('p', d);
      d.addEventListener('toggle', () => {
        if (d.open && !reduce) gsap.fromTo(p, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.5 });
        if (lenis) setTimeout(() => ScrollTrigger.refresh(), 50);
      });
    });
  })();

  /* ------------------------------------------------------------------------
     8. FOOTER — the meadow grows back
     ------------------------------------------------------------------------ */
  (function footer() {
    const meadow = new BD.Meadow($('.meadow--footer'), {
      density: 1.1,
      height: 0.78,
      seed: 21,
      greens: ['#4f6b26', '#5f7f2e', '#6f8f36', '#3f5a1d'],
      flowerScale: 1.15,
    });
    ScrollTrigger.create({
      trigger: '.footer',
      start: 'top 70%',
      once: true,
      onEnter: () => meadow.ready.then(() => (reduce ? meadow.grown() : meadow.grow())),
    });
    const giant = $$('.footer__giant > *');
    gsap.from(giant, {
      yPercent: 100,
      opacity: 0,
      stagger: 0.12,
      duration: 1.2,
      ease: 'power4.out',
      scrollTrigger: { trigger: '.footer__giant', start: 'top 92%' },
    });
    gsap.from('.footer__lede', { y: 60, opacity: 0, duration: 1.1, scrollTrigger: { trigger: '.footer', start: 'top 75%' } });

    const btn = $('.footer__yeehaw');
    btn.dataset.cursor = 'Do it!';
    btn.addEventListener('click', () => {
      const r = btn.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      petals.burst(x, y, 46, { power: 15, lift: 7 });
      const pop = document.createElement('div');
      pop.textContent = ['YEEHAW!', 'HOWDY!', 'GIDDY UP!'][(Math.random() * 3) | 0];
      Object.assign(pop.style, {
        position: 'fixed', left: x + 'px', top: y + 'px', zIndex: 260, pointerEvents: 'none',
        fontFamily: 'Rye, serif', fontSize: 'clamp(2rem, 5vw, 4rem)', color: '#2b1d14',
        textShadow: '3px 3px 0 #fffaf0', whiteSpace: 'nowrap',
      });
      document.body.appendChild(pop);
      gsap.fromTo(pop, { xPercent: -50, yPercent: -50, scale: 0.2, rotation: -20 }, {
        scale: 1, rotation: gsap.utils.random(-10, 10), y: -140, duration: 0.9, ease: 'back.out(2)',
        onComplete: () => gsap.to(pop, { opacity: 0, y: -200, duration: 0.5, onComplete: () => pop.remove() }),
      });
    });
    $('.footer__top-link').dataset.cursor = 'Again!';
  })();

  /* ------------------------------------------------------------------------
     Nav: tuck away on the way down, return on the way up, light the section
     ------------------------------------------------------------------------ */
  (function nav() {
    const navEl = $('.nav');
    let lastY = 0;
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const y = self.scroll();
        const down = y > lastY;
        navEl.classList.toggle('is-hidden', down && y > window.innerHeight * 0.8);
        lastY = y;
      },
    });
    $$('.nav__links a').forEach((a) => {
      const sec = $(a.getAttribute('href'));
      if (!sec) return;
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 50%',
        end: 'bottom 50%',
        onToggle: (s) => a.classList.toggle('is-active', s.isActive),
      });
    });
  })();

  /* ------------------------------------------------------------------------
     Go!
     ------------------------------------------------------------------------ */
  fontsLoaded.then(() => ScrollTrigger.refresh());
  window.scrollTo(0, 0);
  runLoader();

  /* Expose for tinkering in the console */
  window.BD.lenis = lenis;
  window.BD.petals = petals;
})();
