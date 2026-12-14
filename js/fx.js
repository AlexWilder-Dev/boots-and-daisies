/* ==========================================================================
   FX — drifting petals, celebratory bursts and a hand-rolled disco ball.
   ========================================================================== */
(function () {
  const BD = (window.BD = window.BD || {});
  const TAU = Math.PI * 2;

  /* ------------------------------------------------------------------------
     PETALS: one fixed canvas over the page. Ambient petals drift down and get
     tossed around by scroll speed; bursts fire daisies & stars on demand.
     ------------------------------------------------------------------------ */
  class Petals {
    constructor(canvas, { ambient = 14 } = {}) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.parts = [];
      this.scrollVel = 0;
      this.ambientCount = ambient;
      this.resize();
      window.addEventListener('resize', () => this.resize());
      for (let i = 0; i < ambient; i++) this.parts.push(this.ambient(true));
      BD.loadSprites && BD.loadSprites().then((s) => (this.sprites = s));
      this.tick = this.tick.bind(this);
      requestAnimationFrame(this.tick);
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.c.width = this.w * dpr;
      this.c.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ambient(anywhere) {
      return {
        kind: 'petal',
        ambient: true,
        x: Math.random() * this.w,
        y: anywhere ? Math.random() * this.h : -20,
        vx: 0.1 + Math.random() * 0.35,
        vy: 0.25 + Math.random() * 0.45,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 0.03,
        flip: Math.random() * TAU,
        vflip: 0.02 + Math.random() * 0.04,
        size: 5 + Math.random() * 7,
        sway: Math.random() * TAU,
        alpha: 0.55 + Math.random() * 0.4,
      };
    }
    burst(x, y, n = 24, opts = {}) {
      const kinds = opts.kinds || ['daisy', 'petal', 'star'];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU;
        const sp = (opts.power || 9) * (0.35 + Math.random() * 0.75);
        this.parts.push({
          kind: kinds[(Math.random() * kinds.length) | 0],
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - (opts.lift || 5),
          rot: Math.random() * TAU,
          vr: (Math.random() - 0.5) * 0.3,
          flip: Math.random() * TAU,
          vflip: 0.05 + Math.random() * 0.1,
          size: 7 + Math.random() * 12,
          life: 1,
          decay: 0.006 + Math.random() * 0.008,
          g: 0.28,
          alpha: 1,
          color: ['#f7b928', '#d2552f', '#ff6fae', '#fffaf0'][(Math.random() * 4) | 0],
        });
      }
    }
    tick() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      const sv = this.scrollVel;
      this.scrollVel *= 0.92;
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        if (p.ambient) {
          p.sway += 0.012;
          p.x += p.vx + Math.sin(p.sway) * 0.4;
          p.y += p.vy - sv * 0.18;
          if (p.y > this.h + 30 || p.y < -60 || p.x > this.w + 30) {
            Object.assign(p, this.ambient(false));
            if (sv < -2) p.y = this.h + 20;
            if (Math.random() < 0.4) {
              p.x = -20;
              p.y = Math.random() * this.h;
            }
          }
        } else {
          p.vy += p.g;
          p.vx *= 0.985;
          p.vy *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.life -= p.decay;
          p.alpha = Math.min(1, p.life * 2);
          if (p.life <= 0 || p.y > this.h + 50) {
            this.parts.splice(i, 1);
            continue;
          }
        }
        p.rot += p.vr + sv * 0.002;
        p.flip += p.vflip;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.kind === 'petal') {
          ctx.scale(Math.cos(p.flip), 1);
          ctx.fillStyle = '#fffaf0';
          ctx.strokeStyle = 'rgba(120,90,40,.18)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.34, p.size, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
        } else if (p.kind === 'daisy' && this.sprites && this.sprites.length) {
          const s = p.size * 1.3;
          ctx.scale(1, 0.6 + Math.abs(Math.cos(p.flip)) * 0.4);
          ctx.drawImage(this.sprites[0], -s, -s, s * 2, s * 2);
        } else {
          ctx.fillStyle = p.color || '#f7b928';
          star(ctx, p.size * 0.7);
        }
        ctx.restore();
      }
      requestAnimationFrame(this.tick);
    }
  }

  function star(ctx, R) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? R * 0.45 : R;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }

  /* ------------------------------------------------------------------------
     DISCO BALL: an orthographic sphere of mirror tiles, spun in real time,
     scattering coloured light spots across its section.
     ------------------------------------------------------------------------ */
  class DiscoBall {
    constructor(canvas) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.angle = 0;
      this.spin = 0.004;
      this.boost = 0;
      this.drop = 0; // 0..1 how far the ball has lowered into view
      this.running = false;
      this.tiles = [];
      const bands = 16;
      for (let b = 0; b < bands; b++) {
        const lat0 = -Math.PI / 2 + (Math.PI * b) / bands;
        const lat1 = -Math.PI / 2 + (Math.PI * (b + 1)) / bands;
        const n = Math.max(6, Math.round(34 * Math.cos((lat0 + lat1) / 2)));
        for (let k = 0; k < n; k++) {
          this.tiles.push({ lat0, lat1, lon0: (TAU * k) / n, lon1: (TAU * (k + 1)) / n, seed: Math.random() });
        }
      }
      this.spots = Array.from({ length: 70 }, () => ({
        lon: Math.random() * TAU,
        y: Math.random(),
        size: 3 + Math.random() * 9,
        hue: ['255,111,174', '247,185,40', '255,250,240', '120,170,255'][(Math.random() * 4) | 0],
        daisy: Math.random() < 0.25,
      }));
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.loop = this.loop.bind(this);
      new IntersectionObserver((e) => e.forEach((en) => (en.isIntersecting ? this.play() : (this.running = false)))).observe(canvas);
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = r.width;
      this.h = r.height;
      this.c.width = r.width * dpr;
      this.c.height = r.height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    play() {
      if (this.running) return;
      this.running = true;
      requestAnimationFrame(this.loop);
    }
    loop(t) {
      if (!this.running) return;
      this.draw(t);
      requestAnimationFrame(this.loop);
    }
    project(lat, lon, tilt, R, cx, cy) {
      let x = Math.cos(lat) * Math.sin(lon + this.angle);
      let y = Math.sin(lat);
      let z = Math.cos(lat) * Math.cos(lon + this.angle);
      const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
      const z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
      return [cx + x * R, cy + y2 * R, z2, x, y2];
    }
    draw(t) {
      const ctx = this.ctx;
      const { w, h } = this;
      ctx.clearRect(0, 0, w, h);
      this.angle += this.spin + this.boost;
      this.boost *= 0.95;
      const R = Math.min(w * 0.13, h * 0.13, 150);
      const cx = w * 0.5;
      const rest = 34 + R * 1.15;
      const cy = -R * 1.2 + (rest + R * 1.2) * this.drop;
      const tilt = 0.32;

      /* light spots thrown around the room */
      for (const s of this.spots) {
        const lon = s.lon + this.angle * 2;
        const vis = Math.cos(lon);
        if (vis < 0) continue;
        const x = ((Math.sin(lon) * 0.5 + 0.5) * w * 1.2 - w * 0.1);
        const y = cy + R + s.y * (h - cy - R);
        const a = vis * 0.55 * this.drop;
        const g = ctx.createRadialGradient(x, y, 0, x, y, s.size * 2.2);
        g.addColorStop(0, `rgba(${s.hue},${a})`);
        g.addColorStop(1, `rgba(${s.hue},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, s.size * 2.2, 0, TAU);
        ctx.fill();
      }

      /* cord */
      ctx.strokeStyle = 'rgba(255,240,220,.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, cy - R);
      ctx.stroke();

      /* glow */
      const glow = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.4);
      glow.addColorStop(0, 'rgba(255,190,230,.35)');
      glow.addColorStop(1, 'rgba(255,190,230,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 2.4, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#1a1626';
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      const L = [-0.45, -0.55, 0.7];
      const frame = Math.floor(t / 90);
      for (const tile of this.tiles) {
        const s = 0.1; // gap between tiles
        const la0 = tile.lat0 + (tile.lat1 - tile.lat0) * s;
        const la1 = tile.lat1 - (tile.lat1 - tile.lat0) * s;
        const lo0 = tile.lon0 + (tile.lon1 - tile.lon0) * s;
        const lo1 = tile.lon1 - (tile.lon1 - tile.lon0) * s;
        const p0 = this.project(la0, lo0, tilt, R, cx, cy);
        const p1 = this.project(la0, lo1, tilt, R, cx, cy);
        const p2 = this.project(la1, lo1, tilt, R, cx, cy);
        const p3 = this.project(la1, lo0, tilt, R, cx, cy);
        const z = (p0[2] + p1[2] + p2[2] + p3[2]) / 4;
        if (z <= 0.02) continue;
        const nx = (p0[3] + p2[3]) / 2, ny = (p0[4] + p2[4]) / 2;
        let d = nx * L[0] + ny * L[1] + z * L[2];
        d = Math.max(0, d);
        const hueMix = (Math.sin(tile.lon0 * 3 + this.angle * 4) + 1) / 2;
        let light = 18 + d * d * 70 + z * 12;
        const sparkle = ((tile.seed * 997 + frame) % 23) < 1 && d > 0.45;
        if (sparkle) light = 98;
        const hue = hueMix > 0.6 ? 320 : hueMix < 0.25 ? 40 : 230;
        ctx.fillStyle = `hsl(${hue}, ${sparkle ? 30 : 18 + d * 30}%, ${Math.min(light, 98)}%)`;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();
        ctx.fill();
        if (sparkle) flare(ctx, (p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2, R * 0.28);
      }
      /* rim shading */
      const rim = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R * 1.02);
      rim.addColorStop(0, 'rgba(255,255,255,.12)');
      rim.addColorStop(0.7, 'rgba(0,0,0,0)');
      rim.addColorStop(1, 'rgba(10,5,30,.55)');
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();
    }
  }

  function flare(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.5);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(0, -2, s, 0);
    ctx.quadraticCurveTo(0, 2, -s, 0);
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(-2, 0, 0, s);
    ctx.quadraticCurveTo(2, 0, 0, -s);
    ctx.fill();
    ctx.restore();
  }

  BD.Petals = Petals;
  BD.DiscoBall = DiscoBall;
})();
