/* ═══════════════════════════════════════════════
   shatter.js  –  Glass-shatter animation
   Renders realistic glass shards on a canvas that
   overlays the board, then fades them out.
═══════════════════════════════════════════════ */

const Shatter = (() => {

  /* Generate a Voronoi-like polygon mesh via random seed points */
  function voronoiShards(W, H, numPoints) {
    // Seed crack points
    const seeds = [];
    // Always include corners and center for natural look
    seeds.push({ x: W * 0.5, y: H * 0.5 });
    for (let i = 0; i < numPoints - 1; i++) {
      seeds.push({
        x: Math.random() * W,
        y: Math.random() * H,
      });
    }

    // Build a simple triangulation by connecting each seed to its 2 nearest neighbours
    // then clip polygons to canvas bounds
    const shards = [];

    // Use Fortune's simplified approach: Delaunay-like triangles from seeds
    // For performance we use a simple grid-subdivided triangle mesh instead
    const cols = 7, rows = 7;
    const cw = W / cols, ch = H / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const jitter = () => (Math.random() - 0.5) * 0.6;
        // Two triangles per cell
        const x0 = c * cw, y0 = r * ch;
        const x1 = x0 + cw, y1 = y0 + ch;
        const mx = x0 + cw * 0.5 + jitter() * cw;
        const my = y0 + ch * 0.5 + jitter() * ch;

        shards.push(makeTriangle([x0, y0], [x1, y0], [mx, my]));
        shards.push(makeTriangle([x1, y0], [x1, y1], [mx, my]));
        shards.push(makeTriangle([x1, y1], [x0, y1], [mx, my]));
        shards.push(makeTriangle([x0, y1], [x0, y0], [mx, my]));
      }
    }

    return shards;
  }

  function makeTriangle(a, b, c) {
    const cx = (a[0] + b[0] + c[0]) / 3;
    const cy = (a[1] + b[1] + c[1]) / 3;
    // Direction from center of board
    const W2 = 200, H2 = 200; // approx board half size
    const dx = cx - W2, dy = cy - H2;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    return {
      pts: [a, b, c],
      cx, cy,
      vx: (dx / dist) * (Math.random() * 6 + 2),
      vy: (dy / dist) * (Math.random() * 6 + 2) + Math.random() * 3,
      vrot: (Math.random() - 0.5) * 0.18,
      rot: 0,
      alpha: 0.9 + Math.random() * 0.1,
      scale: 1,
      scaleV: -(Math.random() * 0.01 + 0.003),
    };
  }

  /* ── Public: run shatter on board ── */
  function run(boardEl, canvasEl, onComplete) {
    const rect = boardEl.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;

    canvasEl.width  = W;
    canvasEl.height = H;
    canvasEl.style.width  = W + 'px';
    canvasEl.style.height = H + 'px';

    const ctx = canvasEl.getContext('2d');
    const shards = voronoiShards(W, H, 60);

    let startTime = null;
    const duration = 1800; // ms

    // Capture board appearance into an offscreen canvas
    const snap = document.createElement('canvas');
    snap.width = W; snap.height = H;
    const sCtx = snap.getContext('2d');

    // Fill snap with the glass gradient appearance
    const grad = sCtx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0,   'rgba(255,255,255,0.18)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1,   'rgba(255,255,255,0.14)');
    sCtx.fillStyle = grad;
    // roundRect polyfill
    if (sCtx.roundRect) {
      sCtx.roundRect(0, 0, W, H, 20);
    } else {
      sCtx.rect(0, 0, W, H);
    }
    sCtx.fill();

    // Grid lines
    sCtx.strokeStyle = 'rgba(255,255,255,0.3)';
    sCtx.lineWidth = 1;
    [W/3, 2*W/3].forEach(x => { sCtx.beginPath(); sCtx.moveTo(x, H*0.08); sCtx.lineTo(x, H*0.92); sCtx.stroke(); });
    [H/3, 2*H/3].forEach(y => { sCtx.beginPath(); sCtx.moveTo(W*0.08, y); sCtx.lineTo(W*0.92, y); sCtx.stroke(); });

    // Hide the actual board
    boardEl.style.opacity = '0';

    function frame(ts) {
      if (!startTime) startTime = ts;
      const progress = Math.min(1, (ts - startTime) / duration);

      ctx.clearRect(0, 0, W, H);

      shards.forEach(s => {
        if (s.alpha <= 0) return;

        // Physics
        s.cx  += s.vx;
        s.cy  += s.vy;
        s.vy  += 0.25; // gravity
        s.rot += s.vrot;
        s.alpha -= 0.008;
        s.scale = Math.max(0, s.scale + s.scaleV);

        ctx.save();
        ctx.translate(s.cx, s.cy);
        ctx.rotate(s.rot);
        ctx.scale(s.scale, s.scale);
        ctx.globalAlpha = Math.max(0, s.alpha);

        // Draw shard using the snapshot
        ctx.beginPath();
        const pts = s.pts;
        ctx.moveTo(pts[0][0] - s.cx, pts[0][1] - s.cy);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] - s.cx, pts[i][1] - s.cy);
        ctx.closePath();
        ctx.clip();

        // Fill with glass-like gradient per shard
        const sg = ctx.createLinearGradient(-30, -30, 30, 30);
        sg.addColorStop(0, `rgba(255,255,255,${0.3 + Math.random() * 0.3})`);
        sg.addColorStop(1, `rgba(180,180,255,${0.1 + Math.random() * 0.2})`);
        ctx.fillStyle = sg;
        ctx.fill();

        // Shard edge highlight
        ctx.strokeStyle = `rgba(255,255,255,${s.alpha * 0.8})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();

        ctx.restore();

        // Sparkle on shard tip
        if (Math.random() < 0.02) {
          ctx.save();
          ctx.globalAlpha = s.alpha * 0.9;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(s.cx + (Math.random()-0.5)*20, s.cy + (Math.random()-0.5)*20, Math.random()*2.5+0.5, 0, Math.PI*2);
          ctx.fill();
          ctx.restore();
        }
      });

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, W, H);
        boardEl.style.opacity = '1';
        if (typeof onComplete === 'function') onComplete();
      }
    }

    requestAnimationFrame(frame);
  }

  return { run };
})();
