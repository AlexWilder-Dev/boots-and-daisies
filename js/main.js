/* ==========================================================================
   Boots & Daisies — choreography
   The browser owns the scroll (see "Scrolling" in style.css). Nothing in here
   moves it or intercepts it: this script only reads the position and draws.
   Motion is slow and deliberate: letters rise through masks, ink lines draw
   themselves, daisies unfurl.
   ========================================================================== */
(function () {
  const BD = window.BD;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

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
     Reading the scroll
     ------------------------------------------------------------------------ */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const watchers = []; // each is called with (screen height, px moved) once per frame while scrolling
  let lastScroll = window.scrollY;
  let queued = false;
  const look = () => {
    queued = false;
    const y = window.scrollY;
    const moved = y - lastScroll;
    lastScroll = y;
    watchers.forEach((w) => w(window.innerHeight, moved));
  };
  const queueLook = () => {
    if (!queued) queued = !!requestAnimationFrame(look);
  };
  window.addEventListener('scroll', queueLook, { passive: true });
  window.addEventListener('resize', queueLook);

  /* how far through a scene's stops we are: 0 at the first, 1 at the second… */
  const stopPosition = (scene, stops) => {
    const travel = (scene.offsetHeight - scene.firstView.offsetHeight) / (stops - 1);
    return clamp(-scene.getBoundingClientRect().top / travel, 0, stops - 1);
  };
  /* which stop we're heading for. It commits early in the move, so things
     start happening as soon as you swipe rather than when the page lands. */
  const nextStop = (now, f, last, lead = 0.12) => {
    if (f > now + lead) return Math.min(last, Math.floor(f - lead) + 1);
    if (f < now - lead) return Math.max(0, Math.ceil(f + lead) - 1);
    return now;
  };
  $$('.scene').forEach((el) => (el.firstView = $('.scene__view', el)));

  /* play something once, the first time an element comes into view */
  const once = (el, fn, inset = 15) => {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      fn();
    }, { rootMargin: `0px 0px -${inset}% 0px` });
    io.observe(typeof el === 'string' ? $(el) : el);
  };
  const reveal = (trigger, targets, from, inset) => {
    const tw = gsap.from(targets, Object.assign({ duration: 1.2, stagger: 0.1, paused: true }, from));
    once(trigger, () => (reduce ? tw.progress(1) : tw.play()), inset);
  };

  /* ------------------------------------------------------------------------
     One swipe, one stop
     The browser does the scrolling and the snapping. Left alone, though, it
     undoes gentle swipes that stop short of half-way, and a hard flick on a
     busy phone can run straight through a stop. So while a finger or wheel is
     moving the page, we choose which snap points exist:

       - to begin with: the stop you're on and its two neighbours. There is
         nothing further away for momentum to land on.
       - once you've clearly set off: only the next one that way. Gentle or
         hard, that is where it goes. Turn back and the others return.

     Plus one safety net, for when the browser decides before we can: if the
     page slides against what you just did, or parks between two stops, we
     finish the move to that next stop. A move already going the right way is
     never touched. The rest of the time every stop is on, so links, keys,
     find-in-page and the scrollbar behave exactly as the browser intends.
     ------------------------------------------------------------------------ */
  let everyStop = () => {};
  (function oneSwipeOneStop() {
    const narrow = window.matchMedia('(max-width: 1000px)');
    const all = $$('.stop, .snap, .tuesday');
    let stops = []; // in page order. { el, a, z }: resting on el means being anywhere from a to z
    let from = null; // the stop this gesture set off from
    let gripped = false; // a gesture is under way
    let touching = false;
    let intent = 0; // which way your finger or wheel is going: 1 down, -1 up; 0 when it isn't you
    let heading = 0; // which way we have committed to
    let peak = 0; // furthest we've got from `from`, on `side`
    let side = 0;
    let carried = false; // at most one rescue per gesture
    let lastWheel = 0;
    let lastY = window.scrollY;
    let timer = 0;

    const measure = () => {
      const vh = window.innerHeight;
      stops = all
        .filter((el) => (el.matches('.tuesday') ? narrow.matches : getComputedStyle(el).display !== 'none'))
        .map((el) => {
          const top = el.getBoundingClientRect().top + window.scrollY;
          const spare = el.offsetHeight - vh;
          /* taller than the screen: anywhere inside will do. Otherwise one exact spot. */
          if (spare > 0) return { el, a: top, z: top + spare };
          const at = el.classList.contains('snap--end') ? top + spare : top;
          return { el, a: at, z: at };
        });
      if (from) from = stops.find((s) => s.el === from.el) || null;
    };
    const beside = (dir) => stops[stops.indexOf(from) + dir];
    const only = (keep) => all.forEach((el) => el.classList.toggle('is-off', !!keep && !keep.some((s) => s && s.el === el)));
    const head = (dir) => {
      heading = dir;
      only(dir && beside(dir) ? [beside(dir)] : [beside(-1), from, beside(1)]);
    };
    everyStop = () => {
      intent = heading = peak = side = 0;
      gripped = false;
      only(null);
    };

    const carry = (to) => {
      if (!to || carried) return;
      carried = true;
      window.scrollTo({ top: window.scrollY < to.a ? to.a : to.z, behavior: reduce ? 'auto' : 'smooth' });
    };
    const wait = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(settled, ms);
    };
    function settled() {
      if (touching) return;
      measure();
      const y = window.scrollY;
      const now = stops.find((s) => y >= s.a - 4 && y <= s.z + 4);
      if (now) {
        from = now;
        everyStop();
      } else if (from && intent) {
        carried = false;
        carry(heading ? beside(heading) : from);
        wait(500); // browsers can ignore this while they think you're still scrolling, so look again
      }
    }

    const grip = (fresh) => {
      if (!from) return;
      carried = false;
      /* swiping again while still gliding to the next stop: count that one as reached */
      const next = fresh && heading && beside(heading);
      if (next) {
        const start = heading > 0 ? from.z : from.a;
        const end = heading > 0 ? next.a : next.z;
        if ((window.scrollY - start) / (end - start) >= 0.35) {
          from = next;
          peak = side = 0;
          head(0);
        }
      }
      if (!gripped) {
        gripped = true;
        if (!heading) head(0);
      }
    };

    const go = () => {
      const y = window.scrollY;
      const step = Math.sign(y - lastY);
      lastY = y;
      wait(240);
      if (touching && step) intent = step;
      if (!from || !intent) return;
      const off = y > from.z ? y - from.z : y < from.a ? y - from.a : 0;
      const far = Math.abs(off);
      if (Math.sign(off) !== side) peak = 0;
      side = Math.sign(off);
      if (side !== intent && !heading) return; // still arriving
      if (far >= peak) {
        peak = far;
        if (far > 14 && heading !== side) head(side);
        /* still turning the wheel well past the next stop: count it as reached and carry on from there */
        const next = side && beside(side);
        if (next && !touching && !carried && (side > 0 ? y - next.z : next.a - y) > window.innerHeight * 0.5) {
          from = next;
          peak = 0;
          head(side);
        }
      } else if (heading && peak - far > 6 && !touching && intent === heading) {
        carry(beside(heading)); // sliding back, but you never turned back
      } else if (heading && peak - far > 40) head(0); // you did turn back
    };

    window.addEventListener('scroll', go, { passive: true });
    window.addEventListener('scrollend', () => {
      const y = window.scrollY;
      measure();
      if (stops.some((s) => y >= s.a - 4 && y <= s.z + 4)) settled();
    });
    window.addEventListener('wheel', (e) => {
      if (!e.deltaY || e.ctrlKey) return;
      grip(e.timeStamp - lastWheel > 200);
      lastWheel = e.timeStamp;
      intent = Math.sign(e.deltaY);
    }, { passive: true });
    window.addEventListener('touchstart', () => {
      touching = true;
      grip(true);
    }, { passive: true });
    ['touchend', 'touchcancel'].forEach((n) =>
      window.addEventListener(n, () => {
        touching = false;
        wait(420);
      }, { passive: true })
    );
    window.addEventListener('keydown', everyStop);
    window.addEventListener('mousedown', everyStop);
    window.addEventListener('resize', () => wait(300));
    measure();
    wait(0);
  })();

  $$('a[data-scroll]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id[0] !== '#') return;
      e.preventDefault();
      everyStop();
      /* the browser picks its landing spot from the stops as last drawn, so let that happen first */
      const travel = () => {
        const top = id === '#top' ? 0 : $(id).getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
      };
      requestAnimationFrame(() => requestAnimationFrame(travel));
    })
  );

  /* ------------------------------------------------------------------------
     Drifting petals
     ------------------------------------------------------------------------ */
  const petals = new BD.Petals($('.petals-canvas'), { ambient: reduce ? 0 : window.innerWidth < 700 ? 5 : 9 });
  watchers.push((vh, moved) => (petals.scrollVel = clamp(moved, -40, 40)));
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
    const tl = gsap.timeline();
    tl.to(svg, { scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: 'expo.out' });
    flowerPetals.forEach((p, i) => {
      const a = (+p.dataset.a * Math.PI) / 180;
      const at = 0.6 + i * 0.09;
      tl.to(p, {
        x: Math.sin(a) * 90 + gsap.utils.random(-20, 20),
        y: -Math.cos(a) * 90 + 140,
        rotation: gsap.utils.random(-160, 160),
        opacity: 0,
        duration: 1,
        ease: 'power2.out',
        transformOrigin: '50% 50%',
      }, at);
      tl.call(() => setWord(i === flowerPetals.length - 1 ? 'loves me.' : i % 2 === 0 ? 'loves me' : 'loves me not'), null, at);
    });
    /* trying to scroll already? Don't make them wait. */
    const hurry = () => tl.timeScale(5);
    const eager = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    eager.forEach((n) => window.addEventListener(n, hurry, { passive: true }));
    return tl
      .then(() => ready)
      .then(() => {
        eager.forEach((n) => window.removeEventListener(n, hurry));
        heroIntro();
        gsap.timeline()
          .to([svg, word], { opacity: 0, y: -20, duration: 0.35, ease: 'power2.in' })
          .to(loader, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, 0.1)
          .add(() => loader.remove());
      });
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

    if (reduce) {
      gsap.set(lockup.words, { strokeDashoffset: 0, fillOpacity: 1 });
      gsap.set(['.hero__left', '.hero__aside', '.hero__scroll'], { opacity: 1, y: 0 });
      gsap.set(lockup.boot, { y: 0, opacity: 1 });
      lockup.stems.forEach((s) => (s.style.strokeDashoffset = 0));
      gsap.set([...lockup.blooms, ...lockup.leaves], { scale: 1, rotation: 0 });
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
    tl.to(['.hero__left', '.hero__aside', '.hero__scroll'], { opacity: 1, y: 0, duration: 1.2, stagger: 0.12 }, 1.6);
  }

  const heroOut = gsap.timeline({ paused: true })
    .to('.hero__lockup', { yPercent: -8, scale: 0.92, opacity: 0.2, duration: 1, ease: 'none' }, 0);
  watchers.push((vh) => {
    if (lastScroll < vh * 1.2) heroOut.progress(clamp(lastScroll / vh));
  });

  /* ------------------------------------------------------------------------
     2. THE CLASS — words come into focus as the section arrives
     ------------------------------------------------------------------------ */
  const words = splitWords($('.class__manifesto'));
  once('.class__manifesto', () => gsap.to(words, { opacity: 1, duration: 0.7, stagger: 0.035, ease: 'power1.out' }), 25);
  reveal('.class', ['.class .ornament', '.class .label'], { opacity: 0, y: 20 }, 30);
  reveal('.facts', '.facts li', { opacity: 0, y: 30 }, 0);
  $$('[data-count]').forEach((el) => {
    const to = +el.dataset.count;
    if (reduce) return;
    const o = { v: to === 0 ? 5 : 0 };
    el.textContent = o.v;
    once('.facts', () => gsap.to(o, { v: to, duration: 1.8, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) }), 0);
  });

  /* ------------------------------------------------------------------------
     3. A FIRST LESSON — a grapevine, danced at tempo
     Two stops: four counts to the right, four back to the left. Scrolling
     chooses the half; the steps themselves always play at dance speed.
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

    /* positions are in floor units; as percentages of each element's own size
       they hold at any screen width (a foot is 0.5 x 1.25 units, a ring 1.5) */
    const footAt = (m) => ({ xPercent: m.x * 200, yPercent: m.y * 80, rotation: m.r });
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
    ['L', 'R'].forEach((f) => gsap.set(footEl[f], footAt(start[f])));

    const STEP = 1.25; // timeline units per count
    const RATE = STEP / 0.62; // …at 0.62 seconds a count
    const T0 = 0.4 + 4 * STEP; // the count-in comes first
    const NR = { immediateRender: false };
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });

    tl.to('.steps__head', { opacity: 0.2, duration: 0.5 }, 0.1);
    $$('.countin span').forEach((n, i) => {
      const at = 0.4 + i * STEP;
      tl.fromTo(n, { opacity: 0, yPercent: 30 }, { opacity: 1, yPercent: 0, duration: 0.3, ease: 'power2.out' }, at)
        .to(n, { opacity: 0, yPercent: -30, duration: 0.25, ease: 'power2.in' }, at + STEP - 0.3);
    });
    tl.to('.steps__head', { opacity: 1, duration: 0.4 }, T0 - 0.5);
    tl.fromTo(floor, { opacity: 0 }, { opacity: 1, duration: 0.5 }, T0 - 0.6);
    tl.fromTo(['.counts', '.steps__call'], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }, T0 - 0.5);

    moves.forEach((m, i) => {
      const at = T0 + i * STEP;
      const from = Object.assign({}, pos[m.f]);
      const g = ghosts[i];
      g.innerHTML = BD.bootPrint(m.f);
      gsap.set(g, footAt(from));
      tl.fromTo(g, { opacity: 0 }, Object.assign({ opacity: 1, duration: 0.15, ease: 'none' }, NR), at);
      tl.fromTo(
        footEl[m.f],
        footAt(from),
        Object.assign(footAt(m), { duration: 0.75 }, NR),
        at
      );
      tl.fromTo(footEl[m.f], { scale: 1 }, Object.assign({ scale: 1.14, duration: 0.37, ease: 'power1.out' }, NR), at);
      tl.fromTo(footEl[m.f], { scale: 1.14 }, Object.assign({ scale: 1, duration: 0.3, ease: 'power3.in' }, NR), at + 0.42);
      gsap.set(rings[i], { xPercent: (m.x / 1.5) * 100, yPercent: (m.y / 1.5) * 100, opacity: 0 });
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
        if (!reduce && here) petals.burst(window.innerWidth * 0.5, window.innerHeight * 0.42, 22, { power: 8, lift: 4 });
      }
      if (t < TEND) celebrated = false;
    });

    /* where the timeline comes to rest at each stop */
    const REST = [T0 + 3 * STEP + 0.92, TEND + 1.4];
    const scene = $('.steps');
    let here = false;
    let stop = 0;
    let run = null;
    const dance = (i, wait = 0) => {
      if (run) run.kill();
      if (reduce) return tl.time(REST[i]);
      run = gsap.timeline({ delay: wait });
      const from = i ? REST[i - 1] : 0;
      let t = tl.time();
      if (t < from - 0.05 || t > REST[i] + 0.05) {
        /* scrolled on before the first half finished, or came back up: catch up briskly */
        const to = t < from ? from : REST[i];
        run.to(tl, { time: to, duration: 0.5, ease: 'power2.inOut' });
        t = to;
      }
      if (REST[i] - t > 0.05) run.to(tl, { time: REST[i], duration: (REST[i] - t) / RATE, ease: 'none' });
    };
    watchers.push((vh) => {
      const box = scene.getBoundingClientRect();
      const inView = box.top < vh * 0.45 && box.bottom > vh * 0.55;
      if (inView && !here) {
        here = true;
        stop = Math.round(stopPosition(scene, 2));
        dance(stop, 0.35);
      } else if (!inView && here && (box.top > vh * 0.9 || box.bottom < vh * 0.1)) {
        here = false;
        if (run) run.kill();
        if (box.top > 0) tl.time(0); // left upwards: start afresh next time
      }
      if (!here) return;
      const next = nextStop(stop, stopPosition(scene, 2), 1);
      if (next !== stop) dance((stop = next));
    });
  })();

  /* ------------------------------------------------------------------------
     4. IT LOVES YOU BACK — a giant daisy turns: body, mind, heart
     ------------------------------------------------------------------------ */
  (function love() {
    const reasons = $$('.reason');
    const N = reasons.length;
    const P = N * 2;
    const core = 62, len = 182, W = 25;
    const R = core + len + 10;
    let petalsSvg = '';
    for (let i = 0; i < P; i++) {
      const a = -(360 / P) * i;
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
    const groups = $$('.group');
    const ON = '#f3d2e1';
    const paint = (i, on) => {
      $$('path', labelled[i])[0].setAttribute('fill', on ? ON : 'url(#lovePetal)');
      gsap.to(labelled[i], { scale: on ? 1.05 : 1, svgOrigin: '0 0', duration: on ? 1 : 0.6, ease: on ? 'expo.out' : 'power2.out' });
    };
    const petalsOf = (k) => [k * 3, k * 3 + 1, k * 3 + 2];
    let shown = 0;
    const show = (k) => {
      if (k === shown) return;
      const dir = k > shown ? 1 : -1;
      groups.forEach((g, i) => i !== k && gsap.to(g, { opacity: 0, y: -20 * dir, duration: 0.25, ease: 'power2.in', overwrite: true }));
      gsap.fromTo(groups[k], { opacity: 0, y: 26 * dir }, { opacity: 1, y: 0, duration: 0.7, delay: 0.18, ease: 'expo.out', overwrite: true });
      petalsOf(shown).forEach((i) => paint(i, false));
      petalsOf(k).forEach((i) => paint(i, true));
      shown = k;
    };
    petalsOf(0).forEach((i) => paint(i, true));

    /* the turn follows your scroll directly, so it answers from the first pixel */
    const scene = $('.love');
    const wide = window.matchMedia('(min-width: 1001px)');
    const turnTo = gsap.quickTo(daisy, 'rotation', { duration: reduce ? 0.01 : 0.5, ease: 'power2.out' });
    const angle = (f) => (wide.matches ? -90 : 0) + (f * 3 + 1) * 40; // the middle petal of each three points at the words
    gsap.set(daisy, { rotation: angle(0) - 50 });
    watchers.push((vh) => {
      const box = scene.getBoundingClientRect();
      if (box.top > vh || box.bottom < 0) return;
      const f = stopPosition(scene, groups.length);
      turnTo(angle(f) - 50 * clamp(box.top / vh));
      gsap.set(meter, { scaleX: (f + 1) / groups.length });
      show(nextStop(shown, f, groups.length - 1, 0.25));
    });
    reveal('.love', '.love__text > *:not(.love__reasons)', { y: 40, opacity: 0 }, 40);
  })();

  let tuesdayIsDark = () => false;

  /* ------------------------------------------------------------------------
     5. A TUESDAY IN FULHAM — sideways, while the sun goes down
     (On small screens it simply reads down the page.)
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

    const fmt = (p) => {
      const mins = Math.round(30 + 75 * p);
      return `${7 + Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
    };
    const dusk = gsap.timeline({ paused: true })
      .to(pin, { keyframes: { backgroundColor: ['#f4f1ea', '#f3e5e4', '#ecccd6', '#c99abb', '#7e5276', '#3a2538', '#24172a'], easeEach: 'none' }, ease: 'none', duration: 1 }, 0)
      .to(pin, { color: '#f3ebee', duration: 0.05, ease: 'none' }, 0.62)
      .to(sun, { top: '130%', left: '44%', duration: 1, ease: 'power1.in' }, 0)
      .to('.tuesday__sun-red', { opacity: 1, duration: 0.6, ease: 'none' }, 0.15)
      .to(stars, { opacity: 1, duration: 0.3, ease: 'none' }, 0.7)
      .to('.tuesday__progress span', { scaleX: 1, duration: 1, ease: 'none' }, 0);

    /* ink drawings draw themselves as each panel arrives */
    const panels = $$('.panel:not(.panel--intro)').map((el) => {
      const lines = $$('.ln', el);
      gsap.set(lines, { strokeDasharray: 1, strokeDashoffset: 1 });
      const draw = gsap.timeline({ paused: true })
        .to(lines, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', stagger: 0.04 }, 0)
        .from($$(':scope > :not(.panel__art)', el), { y: 40, opacity: 0, duration: 1, stagger: 0.06, ease: 'expo.out' }, 0.1);
      return { el, draw, seen: false };
    });
    const drawPanel = (p) => {
      p.seen = true;
      reduce ? p.draw.progress(1) : p.draw.play();
    };

    /* three stops: the start, the first three moments, the last three */
    const scene = $('.tuesday');
    const wide = window.matchMedia('(min-width: 1001px)');
    const state = { p: 0 };
    let slide = null;
    let goal = -1;
    const draw = () => {
      const dist = track.scrollWidth - window.innerWidth;
      gsap.set(track, { x: -state.p * dist });
      dusk.progress(state.p);
      const t = fmt(state.p);
      if (clock.textContent !== t) clock.textContent = t;
    };
    watchers.push((vh) => {
      const box = scene.getBoundingClientRect();
      if (box.top > vh || box.bottom < 0) return;
      if (!wide.matches) {
        panels.forEach((p) => !p.seen && p.el.getBoundingClientRect().top < vh * 0.8 && drawPanel(p));
        return;
      }
      const dist = track.scrollWidth - window.innerWidth;
      const at = [0, panels[0].el.offsetLeft / dist, 1];
      const f = stopPosition(scene, 3);
      const i = Math.min(1, Math.floor(f));
      const p = at[i] + (at[i + 1] - at[i]) * (f - i);
      if (Math.abs(p - goal) > 0.0005) {
        goal = p;
        if (slide) slide.kill();
        slide = gsap.to(state, { p, duration: reduce ? 0.01 : 0.45, ease: 'power2.out', onUpdate: draw });
      }
      panels.forEach((q) => !q.seen && box.top < vh * 0.5 && q.el.offsetLeft - p * dist < window.innerWidth * 0.85 && drawPanel(q));
    });
    const layout = () => {
      if (wide.matches) draw();
      else gsap.set([pin, track], { clearProps: 'all' });
    };
    wide.addEventListener('change', layout);
    window.addEventListener('resize', layout);
    tuesdayIsDark = () => (wide.matches ? state.p > 0.62 : scene.getBoundingClientRect().top < -scene.offsetHeight * 0.55);
    gsap.to('.panel [data-art="record"] .spin', { rotation: 360, svgOrigin: '0 0', duration: 8, repeat: -1, ease: 'none' });
  })();

  /* ------------------------------------------------------------------------
     6. HOEDOWN — warm lights, a slow mirror ball
     ------------------------------------------------------------------------ */
  (function hoedown() {
    const section = $('.hoedown');
    const ball = new BD.DiscoBall($('.hoedown__disco'));
    ball.spin = 0.0028;
    const lower = gsap.quickTo(ball, 'drop', { duration: 0.8, ease: 'power2.out' });
    watchers.push((vh, moved) => {
      const top = section.getBoundingClientRect().top;
      if (top > vh * 1.2) return;
      lower(clamp((vh * 0.85 - top) / (vh * 0.8)));
      ball.boost = Math.min(0.04, Math.abs(moved) * 0.0015);
    });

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
    once('.hoedown__title', () => rise(title, { duration: reduce ? 0.01 : 1.8, stagger: 0.06 }), 18);
    reveal('.hoedown__lede', ['.hoedown .label', '.hoedown__lede', '.hcol', '.hoedown__inner .btn'], { y: 40, opacity: 0 }, 8);
  })();

  /* ------------------------------------------------------------------------
     7. VISIT — dawn, the card, the seal
     ------------------------------------------------------------------------ */
  (function visit() {
    const chars = $$('.visit__title [data-split]').flatMap(splitChars);
    gsap.set(chars, { yPercent: 110 });
    once('.visit__title', () => rise(chars, { stagger: 0.05, duration: reduce ? 0.01 : 1.5 }), 15);

    const card = $$('.card');
    reveal('.card-wrap', card, { rotationX: 14, y: 80, opacity: 0, transformOrigin: '50% 100%', duration: 1.4, ease: 'expo.out' }, 12);

    const seal = $('.card__seal');
    gsap.set(seal, { scale: 1.8, opacity: 0, rotation: 8 });
    once('.card__brand', () => gsap.to(seal, { scale: 1, opacity: 1, rotation: -12, duration: 0.7, delay: 0.7, ease: 'power4.in' }), 25);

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

    reveal('.visit__grid', ['.getting', '.faq'], { y: 50, opacity: 0, stagger: 0.15 });
    $$('.faq details').forEach((d) => {
      const p = $('p', d);
      d.addEventListener('toggle', () => {
        if (d.open && !reduce) gsap.fromTo(p, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.6 });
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
    once('.footer', () => meadow.ready.then(() => (reduce ? meadow.grown() : meadow.grow())), 30);
    reveal('.footer__giant', '.footer__giant > *', { yPercent: 60, opacity: 0, stagger: 0.12, duration: 1.6, ease: 'expo.out' }, 0);
    reveal('.footer', '.footer__top > *', { y: 40, opacity: 0, stagger: 0.12 }, 25);
  })();

  /* ------------------------------------------------------------------------
     Nav
     ------------------------------------------------------------------------ */
  (function nav() {
    const navEl = $('.nav');
    const links = $$('.nav__links a').map((a) => ({ a, sec: $(a.getAttribute('href')) })).filter((l) => l.sec);
    const under = (sel) => {
      const r = $(sel).getBoundingClientRect();
      return r.top < 40 && r.bottom > 40;
    };
    watchers.push((vh, moved) => {
      /* a small deadband, so the settle at the end of a swipe doesn't flicker it */
      if (lastScroll < vh * 0.8) navEl.classList.remove('is-hidden');
      else if (Math.abs(moved) > 3) navEl.classList.toggle('is-hidden', moved > 0);
      navEl.classList.toggle('is-dark', under('.hoedown') || under('.footer') || (under('.tuesday') && tuesdayIsDark()));
      links.forEach(({ a, sec }) => {
        const r = sec.getBoundingClientRect();
        a.classList.toggle('is-active', r.top < vh * 0.5 && r.bottom > vh * 0.5);
      });
    });
  })();

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  look();
  runLoader();

  window.BD.petals = petals;
})();
