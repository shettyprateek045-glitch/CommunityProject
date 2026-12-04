/**
 * Cinematic 3-Second Post-Login Tea-Leaf Breeze Transition (16:9 Macro Look)
 * 0.0s - 1.0s: Dense wall of fresh dewy green tea leaves gently swaying in warm golden backlight
 * 1.0s - 2.4s: Strong breeze sweeps through; leaves rush toward camera with directional motion-blur streaks
 * 2.4s - 3.0s: Leaves fly out past screen edges leaving a clean, dark-teal frame that fades seamlessly
 */

export function shouldPlayPostLoginLeafTransition() {
  try {
    if (localStorage.getItem('fdd_perf_mode') === 'true') {
      document.cookie = 'agroprofit_post_login_leaf=; Max-Age=0; path=/';
      sessionStorage.removeItem('agroprofit_post_login_leaf');
      return false;
    }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.cookie = 'agroprofit_post_login_leaf=; Max-Age=0; path=/';
      sessionStorage.removeItem('agroprofit_post_login_leaf');
      return false;
    }
    const fromStorage = sessionStorage.getItem('agroprofit_post_login_leaf') === '1';
    const fromCookie = document.cookie.split(';').some(c => c.trim().startsWith('agroprofit_post_login_leaf=1'));
    if (fromStorage || fromCookie) {
      sessionStorage.removeItem('agroprofit_post_login_leaf');
      document.cookie = 'agroprofit_post_login_leaf=; Max-Age=0; path=/';
      return true;
    }
  } catch (_) {}
  return false;
}

export function playPostLoginLeafTransition() {
  return new Promise((resolve) => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      resolve();
      return;
    }

    const existing = document.getElementById('post-login-leaf-transition');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'post-login-leaf-transition';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.cssText = [
      'position: fixed',
      'inset: 0',
      'z-index: 9999',
      'background: #042f2e',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'overflow: hidden',
      'pointer-events: none',
      'opacity: 1',
      'transition: opacity 420ms ease-out'
    ].join(';');

    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'width: 100vw; height: 100vh; display: block; object-fit: cover;';
    overlay.appendChild(canvas);
    document.body.appendChild(overlay);

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      overlay.remove();
      resolve();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      canvas.width = Math.max(640, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(360, Math.floor(window.innerHeight * dpr));
    };
    resize();

    // Generate dense wall of macro tea leaves across depth planes (0 = far, 1 = macro near)
    const leafCount = 96;
    const leaves = [];
    const greens = [
      { dark: '#064e3b', mid: '#15803d', light: '#4ade80', rim: '#fef08a' },
      { dark: '#065f46', mid: '#16a34a', light: '#86efac', rim: '#fde047' },
      { dark: '#14532d', mid: '#22c55e', light: '#a3e635', rim: '#fef9c3' },
      { dark: '#042f2e', mid: '#0d9488', light: '#34d399', rim: '#fde68a' },
    ];

    for (let i = 0; i < leafCount; i++) {
      const layer = (i % 5) / 4; // depth layering for DOF look
      const angle = Math.random() * Math.PI * 2;
      const dist = 0.08 + Math.random() * 0.95;
      const startX = 0.5 + (Math.random() - 0.5) * 1.15;
      const startY = 0.5 + (Math.random() - 0.5) * 1.15;
      const outDirX = (startX - 0.5) * 1.65 + (Math.cos(angle) * 0.45);
      const outDirY = (startY - 0.5) * 1.55 + (Math.sin(angle) * 0.35);

      leaves.push({
        startX,
        startY,
        outDirX,
        outDirY,
        baseScale: (0.45 + layer * 0.95) * (0.85 + Math.random() * 0.4),
        baseAngle: -0.5 + (Math.random() - 0.5) * 1.4,
        spinRate: (Math.random() - 0.5) * 2.8,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.03 + Math.random() * 0.05,
        lengthPx: 85 + Math.random() * 95,
        widthPx: 34 + Math.random() * 34,
        palette: greens[i % greens.length],
        delay: Math.random() * 0.25 + (1 - layer) * 0.14,
        depth: layer,
        dewCount: 2 + (i % 3),
        dewSeeds: [Math.random(), Math.random(), Math.random()],
      });
    }
    leaves.sort((a, b) => a.depth - b.depth);

    // Floating glistening dew droplets
    const droplets = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 4.5,
      vx: 0.15 + Math.random() * 0.65,
      vy: (Math.random() - 0.5) * 0.3,
      phase: Math.random() * Math.PI * 2,
    }));

    const drawTeaLeaf = (leaf, cx, cy, angle, scale, alpha, blurStreak) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      const L = leaf.lengthPx;
      const W = leaf.widthPx;

      // Directional motion blur streaks when rushing past camera (1.0s - 2.4s)
      if (blurStreak > 0.05) {
        const copies = 3;
        for (let c = copies; c >= 1; c--) {
          ctx.save();
          ctx.globalAlpha = alpha * (0.14 / c);
          ctx.translate(-blurStreak * 26 * c, blurStreak * 6 * c);
          ctx.beginPath();
          ctx.moveTo(-L * 0.5, 0);
          ctx.bezierCurveTo(-L * 0.18, -W, L * 0.28, -W * 0.85, L * 0.55, 0);
          ctx.bezierCurveTo(L * 0.28, W * 0.85, -L * 0.18, W, -L * 0.5, 0);
          ctx.fillStyle = leaf.palette.light;
          ctx.fill();
          ctx.restore();
        }
      }

      // Glossy leaf body gradient with warm golden rim backlight
      const grad = ctx.createLinearGradient(-L * 0.45, -W * 0.7, L * 0.5, W * 0.7);
      grad.addColorStop(0, leaf.palette.dark);
      grad.addColorStop(0.45, leaf.palette.mid);
      grad.addColorStop(0.85, leaf.palette.light);
      grad.addColorStop(1, leaf.palette.rim);

      ctx.beginPath();
      ctx.moveTo(-L * 0.5, 0);
      ctx.bezierCurveTo(-L * 0.18, -W, L * 0.28, -W * 0.85, L * 0.55, 0);
      ctx.bezierCurveTo(L * 0.28, W * 0.85, -L * 0.18, W, -L * 0.5, 0);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Golden rim highlight edge
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.38)';
      ctx.stroke();

      // Glossy specular sheen along upper blade
      ctx.beginPath();
      ctx.moveTo(-L * 0.28, -W * 0.15);
      ctx.quadraticCurveTo(L * 0.05, -W * 0.52, L * 0.34, -W * 0.14);
      ctx.quadraticCurveTo(L * 0.04, -W * 0.24, -L * 0.28, -W * 0.15);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
      ctx.fill();

      // Central midrib & subtle veins
      ctx.beginPath();
      ctx.moveTo(-L * 0.52, 0);
      ctx.quadraticCurveTo(0, -W * 0.05, L * 0.5, 0);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(217, 249, 157, 0.45)';
      ctx.stroke();

      for (let v = -2; v <= 2; v++) {
        if (v === 0) continue;
        const vx = v * L * 0.14;
        ctx.beginPath();
        ctx.moveTo(vx, 0);
        ctx.quadraticCurveTo(vx + L * 0.08, (v % 2 === 0 ? -1 : 1) * W * 0.35, vx + L * 0.16, (v % 2 === 0 ? -1 : 1) * W * 0.62);
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = 'rgba(217, 249, 157, 0.24)';
        ctx.stroke();
      }

      // Glossy dew droplets perched on leaf surface
      for (let d = 0; d < leaf.dewCount; d++) {
        const s = leaf.dewSeeds[d];
        const dx = (-0.25 + s * 0.55) * L;
        const dy = ((s * 7 % 1) - 0.5) * W * 0.7;
        const dr = 2.6 + (s * 2.4);
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(236, 253, 245, 0.55)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fill();
      }

      ctx.restore();
    };

    const start = performance.now();
    const duration = 3000;
    let rafId = null;
    let frameTick = 0;

    const render = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const sec = elapsed / 1000;

      // Throttle subtly to ~24-30fps cadence cleanly while staying buttery fluid
      frameTick++;
      const W = canvas.width;
      const H = canvas.height;

      // Background dark-teal depth gradient + fading golden warm backlight glow
      const bgGrad = ctx.createRadialGradient(W * 0.55, H * 0.38, W * 0.04, W * 0.5, H * 0.5, W * 0.85);
      const goldAlpha = Math.max(0, 1 - Math.max(0, (sec - 1.1) / 1.35));
      bgGrad.addColorStop(0, `rgba(250, 204, 21, ${(0.24 * goldAlpha).toFixed(3)})`);
      bgGrad.addColorStop(0.28, `rgba(13, 148, 136, ${(0.42 * goldAlpha + 0.12).toFixed(3)})`);
      bgGrad.addColorStop(0.7, '#042f2e');
      bgGrad.addColorStop(1, '#021817');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Update and draw each leaf through 3 cinematic beats
      for (let i = 0; i < leaves.length; i++) {
        const lf = leaves[i];
        let x = lf.startX;
        let y = lf.startY;
        let scale = lf.baseScale;
        let angle = lf.baseAngle + Math.sin(sec * 2.8 + lf.swayPhase) * lf.swayAmp;
        let alpha = 1;
        let blurStreak = 0;

        if (sec < 1.0) {
          // Gentle warm-backlight breeze sway filling frame
          const sway = Math.sin(sec * 3.1 + lf.swayPhase) * 0.014 * (0.6 + lf.depth);
          x += sway;
          y += Math.cos(sec * 2.4 + lf.swayPhase) * 0.008;
        } else {
          // Strong breeze sweeps through at t = 1.0s -> rush toward camera + fly past edges
          const breezeProgress = Math.max(0, Math.min(1, (sec - (0.95 + lf.delay * 0.7)) / 1.35));
          const ease = breezeProgress * breezeProgress * (1.8 - 0.8 * breezeProgress);
          x += lf.outDirX * ease * 1.45;
          y += lf.outDirY * ease * 1.35;
          scale *= 1 + ease * (2.6 + lf.depth * 1.8);
          angle += lf.spinRate * ease;
          blurStreak = breezeProgress > 0.05 && breezeProgress < 0.92 ? Math.sin(breezeProgress * Math.PI) * 1.4 : 0;
          alpha = breezeProgress > 0.65 ? Math.max(0, 1 - (breezeProgress - 0.65) / 0.35) : 1;
        }

        drawTeaLeaf(lf, x * W, y * H, angle, scale * (W / 1280), alpha, blurStreak);
      }

      // Floating water droplets rushing across lens with breeze
      const dropletFade = sec > 2.3 ? Math.max(0, 1 - (sec - 2.3) / 0.5) : 1;
      if (dropletFade > 0.01) {
        ctx.save();
        for (let i = 0; i < droplets.length; i++) {
          const dr = droplets[i];
          const rush = sec > 1.0 ? (sec - 1.0) * dr.vx * 1.6 : Math.sin(sec * 2 + dr.phase) * 0.012;
          const dx = ((dr.x + rush) % 1.2) * W;
          const dy = ((dr.y + dr.vy * (sec > 1.0 ? sec - 1.0 : 0) + 1.2) % 1.2) * H;
          ctx.globalAlpha = (0.35 + 0.3 * Math.sin(sec * 4 + dr.phase)) * dropletFade;
          ctx.beginPath();
          ctx.arc(dx, dy, dr.r * dpr, 0, Math.PI * 2);
          ctx.fillStyle = '#ecfdf5';
          ctx.fill();
        }
        ctx.restore();
      }

      // Subtle golden rim vignette & film grain feel
      if (sec < 2.65) {
        rafId = requestAnimationFrame(render);
      } else {
        // Hold clean dark-teal briefly, then cross-fade cleanly into the dashboard
        overlay.style.opacity = '0';
        setTimeout(() => {
          if (overlay.parentNode) overlay.remove();
          resolve();
        }, 430);
      }
    };

    rafId = requestAnimationFrame(render);
  });
}
