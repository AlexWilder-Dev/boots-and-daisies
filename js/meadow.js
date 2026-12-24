/* ==========================================================================
   Meadow — a living field of daisies drawn on <canvas>.
   Daisies grow in on cue, sway in a gentle breeze and part around the cursor
   like you're wading through them.
   ========================================================================== */
(function () {
  const BD = (window.BD = window.BD || {});

  /* Pre-render a few daisy sprites from the SVG generator */
  let spritePromise = null;
  function loadSprites() {
    if (spritePromise) return spritePromise;
    const variants = [
      { seed: 11, petals: 21 },
      { seed: 23, petals: 19, len: 66 },
      { seed: 5, petals: 23, len: 74 },
      { seed: 41, petals: 17, width: 11 },
      { seed: 77, petals: 20, shade: '#f2e4c4' },
    ];
    spritePromise = Promise.all(
      variants.map(
        (v) =>
          new Promise((res) => {
            const img = new Image();
            img.onload = () => res(img);
            img.onerror = () => res(null);
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
              BD.daisy(Object.assign({ back: true }, v)).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ')
            );
          })
      )
    ).then((list) => list.filter(Boolean));
    return spritePromise;
  }

  const pointer = { x: -9999, y: -9999, vx: 0 };
  let lastPX = null;
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (lastPX !== null) pointer.vx = pointer.vx * 0.6 + (e.clientX - lastPX) * 0.4;
      lastPX = e.clientX;
    },
    { passive: true }
  );

  const easeOutBack = (t) => {
    const c1 = 1.5, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  class Meadow {
    constructor(canvas, opts = {}) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = Object.assign(
        {
          density: 1,
          height: 0.5, // fraction of canvas height the tallest stems reach
          seed: 3,
          greens: ['#55702f', '#6b8a3a', '#7f9d47', '#90ad55', '#4a6328'],
          growDuration: 2600,
          flowerScale: 1,
        },
        opts
      );
      this.items = [];
      this.running = false;
      this.growStart = null;
      this.t0 = performance.now();
      this.wind = 0;
      this.ready = loadSprites().then((s) => {
        this.sprites = s;
        this.resize();
      });
      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize);
      this._loop = this._loop.bind(this);

      /* Only animate while on screen */
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          entries.forEach((en) => (en.isIntersecting ? this.play() : this.pause()));
        }).observe(canvas);
      } else this.play();
    }

    resize() {
      const r = this.c.getBoundingClientRect();
      if (!r.width || (r.width === this.w && r.height === this.h)) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = r.width;
      this.h = r.height;
      this.c.width = Math.round(r.width * dpr);
      this.c.height = Math.round(r.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.build();
      if (!this.running) this.draw(performance.now());
    }

    build() {
      const rnd = BD.rand(this.o.seed);
      const { w, h } = this;
      const items = [];
      const small = w < 700;
      const bladeCount = Math.round((w / (small ? 7 : 5.5)) * this.o.density);
      const flowerCount = Math.round((w / (small ? 26 : 19)) * this.o.density);
      const maxH = h * this.o.height;

      for (let i = 0; i < bladeCount; i++) {
        const z = rnd();
        items.push({
          type: 'blade',
          x: rnd() * (w + 40) - 20,
          z,
          base: h + 4 - (1 - z) * h * 0.14,
          len: (0.18 + rnd() * 0.42) * maxH * (0.55 + z * 0.6),
          width: 1.6 + z * 3.2 + rnd() * 1.4,
          lean: (rnd() - 0.5) * 34,
          phase: rnd() * Math.PI * 2,
          speed: 0.0009 + rnd() * 0.0007,
          color: this.o.greens[(rnd() * this.o.greens.length) | 0],
          delay: rnd() * 900,
          off: 0,
          v: 0,
        });
      }
      for (let i = 0; i < flowerCount; i++) {
        const z = Math.pow(rnd(), 0.8);
        items.push({
          type: 'flower',
          x: rnd() * w,
          z,
          base: h + 4 - (1 - z) * h * 0.14,
          len: (0.42 + rnd() * 0.58) * maxH * (0.5 + z * 0.55),
          size: (15 + rnd() * 16) * (0.45 + z * 0.85) * this.o.flowerScale * (small ? 0.85 : 1),
          squash: 0.55 + rnd() * 0.42,
          tilt: (rnd() - 0.5) * 0.7,
          lean: (rnd() - 0.5) * 40,
          phase: rnd() * Math.PI * 2,
          speed: 0.0008 + rnd() * 0.0006,
          sprite: (rnd() * 5) | 0,
          spin: rnd() * Math.PI * 2,
          leaf: rnd() > 0.35,
          leafSide: rnd() > 0.5 ? 1 : -1,
          delay: 250 + rnd() * 1500,
          off: 0,
          v: 0,
        });
      }
      items.sort((a, b) => a.z - b.z);
      this.items = items;
    }

    grow(at = performance.now()) {
      this.growStart = at;
      this.play();
    }
    /* Immediately fully grown (reduced motion / revisits) */
    grown() {
      this.growStart = -1e9;
      this.draw(performance.now());
    }

    play() {
      if (this.running) return;
      this.running = true;
      requestAnimationFrame(this._loop);
    }
    pause() {
      this.running = false;
    }
    _loop(t) {
      if (!this.running) return;
      this.draw(t);
      requestAnimationFrame(this._loop);
    }

    draw(t) {
      const ctx = this.ctx;
      if (!this.w || !this.sprites) return;
      ctx.clearRect(0, 0, this.w, this.h);
      const rect = this.c.getBoundingClientRect();
      const mx = pointer.x - rect.left;
      const my = pointer.y - rect.top;
      const inside = my > -60 && my < this.h + 60;
      const gust = Math.sin(t * 0.00031) * 0.6 + Math.sin(t * 0.00087 + 1.3) * 0.4;
      const growT = this.growStart === null ? 0 : t - this.growStart;
      const R = 120;

      for (const it of this.items) {
        let g = 1;
        if (this.growStart !== -1e9) {
          g = clamp01((growT - it.delay) / this.o.growDuration);
          if (g <= 0) continue;
        }
        /* cursor push with a springy settle */
        let target = 0;
        if (inside) {
          const dx = it.x - mx;
          const tipY = it.base - it.len;
          if (Math.abs(dx) < R && my > tipY - 40) {
            const k = 1 - Math.abs(dx) / R;
            target = Math.sign(dx || 1) * k * k * 70 * (0.5 + it.z) + pointer.vx * k * 1.2;
          }
        }
        it.v += (target - it.off) * 0.06;
        it.v *= 0.86;
        it.off += it.v;

        const sway = Math.sin(t * it.speed + it.phase) * (6 + it.z * 10) + gust * (10 + it.z * 14);
        const bend = sway + it.lean + it.off;

        if (it.type === 'blade') {
          const L = it.len * easeOutCubic(g);
          const tipX = it.x + bend * (L / (it.len || 1));
          const tipY = it.base - L;
          ctx.globalAlpha = 0.55 + it.z * 0.45;
          ctx.fillStyle = it.color;
          ctx.beginPath();
          ctx.moveTo(it.x - it.width, it.base);
          ctx.quadraticCurveTo(it.x - it.width * 0.4 + bend * 0.25, it.base - L * 0.55, tipX, tipY);
          ctx.quadraticCurveTo(it.x + it.width * 0.4 + bend * 0.25, it.base - L * 0.55, it.x + it.width, it.base);
          ctx.closePath();
          ctx.fill();
        } else {
          const sg = easeOutCubic(clamp01(g * 1.4));
          const L = it.len * sg;
          const hx = it.x + bend * (L / it.len);
          const hy = it.base - L;
          ctx.globalAlpha = 0.6 + it.z * 0.4;
          ctx.strokeStyle = it.z > 0.5 ? '#557030' : '#6d8a3e';
          ctx.lineWidth = 1 + it.z * 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(it.x, it.base);
          ctx.quadraticCurveTo(it.x + bend * 0.15, it.base - L * 0.5, hx, hy);
          ctx.stroke();
          if (it.leaf && L > 30) {
            const ly = it.base - L * 0.32;
            const lx = it.x + bend * 0.05;
            ctx.fillStyle = '#6a8a3a';
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.quadraticCurveTo(lx + it.leafSide * 16 * (0.6 + it.z), ly - 14, lx + it.leafSide * 26 * (0.6 + it.z), ly - 22 * (0.6 + it.z));
            ctx.quadraticCurveTo(lx + it.leafSide * 6, ly - 6, lx, ly);
            ctx.fill();
          }
          /* the flower head blooms once the stem is mostly up */
          const bg = clamp01((g - 0.45) / 0.55);
          if (bg > 0) {
            const s = it.size * easeOutBack(bg);
            const img = this.sprites[it.sprite % this.sprites.length];
            ctx.globalAlpha = 0.75 + it.z * 0.25;
            ctx.save();
            ctx.translate(hx, hy);
            ctx.rotate(it.tilt + bend * 0.006);
            ctx.scale(1, it.squash);
            ctx.rotate(it.spin + (1 - bg) * -1.5);
            ctx.drawImage(img, -s, -s, s * 2, s * 2);
            ctx.restore();
          }
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  BD.Meadow = Meadow;
  BD.loadSprites = loadSprites;
})();
