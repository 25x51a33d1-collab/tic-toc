/* ═══════════════════════════════════════════════
   particles.js
   – Animated background star particles  (bgCanvas)
   – Confetti celebration                (confettiCanvas)
═══════════════════════════════════════════════ */

/* ════ Background stars ════ */
const BgParticles = (() => {
  let canvas, ctx, W, H, stars = [], raf;

  function init() {
    canvas = document.getElementById('bgCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    loop();
  }

  function resize() {
    if (!canvas) return;
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    spawnStars();
  }

  function spawnStars() {
    stars = [];
    const count = Math.min(160, Math.floor((W * H) / 8000));
    for (let i = 0; i < count; i++) {
      stars.push({
        x:  Math.random() * W,
        y:  Math.random() * H,
        r:  Math.random() * 1.4 + 0.3,
        a:  Math.random(),
        da: (Math.random() * 0.007 + 0.003) * (Math.random() < 0.5 ? 1 : -1),
        vx: (Math.random() - 0.5) * 0.06,
        vy: (Math.random() - 0.5) * 0.06,
        hue: Math.random() < 0.3 ? (Math.random() < 0.5 ? 270 : 200) : 0,
      });
    }
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      s.a = Math.max(0.05, Math.min(1, s.a + s.da));
      if (s.a <= 0.05 || s.a >= 1) s.da *= -1;
      s.x = (s.x + s.vx + W) % W;
      s.y = (s.y + s.vy + H) % H;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      if (s.hue === 0) {
        ctx.fillStyle = `rgba(255,255,255,${s.a.toFixed(2)})`;
      } else if (s.hue === 270) {
        ctx.fillStyle = `rgba(167,139,250,${(s.a * 0.8).toFixed(2)})`;
      } else {
        ctx.fillStyle = `rgba(56,189,248,${(s.a * 0.8).toFixed(2)})`;
      }
      ctx.fill();
    });
  }

  return { init };
})();

/* ════ Confetti ════ */
const Confetti = (() => {
  let canvas, ctx, W, H;
  let pieces = [];
  let raf = null;
  let running = false;

  const COLORS = [
    '#a78bfa','#c084fc','#38bdf8','#60a5fa','#34d399',
    '#fbbf24','#f472b6','#e879f9','#f0abfc','#ffffff',
  ];

  function init() {
    canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas) return;
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function launch(intensity) {
    if (!canvas) return;
    resize();
    pieces = [];
    const count = intensity === 'big' ? 220 : 100;
    for (let i = 0; i < count; i++) {
      pieces.push({
        x:  Math.random() * W,
        y:  -10 - Math.random() * 300,
        w:  Math.random() * 10 + 5,
        h:  Math.random() * 14 + 7,
        rot:   Math.random() * Math.PI * 2,
        drot:  (Math.random() - 0.5) * 0.15,
        vy:    Math.random() * 4 + 2,
        vx:    (Math.random() - 0.5) * 2.5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        alpha: 1,
        shape: Math.random() < 0.5 ? 'rect' : 'circle',
      });
    }
    if (!running) { running = true; loop(); }
  }

  function loop() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    pieces.forEach(p => {
      p.x   += p.vx;
      p.y   += p.vy;
      p.rot += p.drot;
      if (p.y > H * 0.75) p.alpha -= 0.025;
      if (p.alpha <= 0) return;
      alive++;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
    pieces = pieces.filter(p => p.alpha > 0);
    if (pieces.length > 0) {
      raf = requestAnimationFrame(loop);
    } else {
      running = false;
      ctx.clearRect(0, 0, W, H);
    }
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    running = false;
    if (ctx) ctx.clearRect(0, 0, W, H);
    pieces = [];
  }

  return { init, launch, stop };
})();
