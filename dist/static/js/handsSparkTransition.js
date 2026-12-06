/**
 * 1.5-second Two-Hands Wireframe Spark Transition (Overview -> Login)
 * Displays faceted geometric wireframe hands reaching together with a
 * glowing fingertip spark and particle trail for 1.5s before navigating.
 */
(function () {
  var DURATION_MS = 1500;
  var active = false;

  function buildHandGeometry(cx, cy, scale, mirror) {
    // Stylized low-poly hand silhouette vertices (pointing toward (0,0) fingertip)
    var pts = [
      [0, 0],           // 0: index tip
      [-26, 22],        // 1: index mid top
      [-58, 38],        // 2: index knuckle
      [-92, 48],        // 3: wrist top
      [-145, 72],       // 4: arm top
      [-160, 128],      // 5: arm bottom
      [-105, 112],      // 6: palm heel
      [-62, 108],       // 7: thumb base
      [-34, 96],        // 8: thumb mid
      [-18, 82],        // 9: thumb tip
      [-52, 74],        // 10: palm center
      [-80, 78],        // 11: inner palm
      [-40, 52],        // 12: index-middle web
      [-28, 36],        // 13: index inner
      [-118, 88]        // 14: forearm center
    ];
    var tris = [
      [0, 1, 13], [1, 2, 12], [1, 12, 13], [2, 3, 10], [2, 10, 12],
      [3, 4, 14], [3, 14, 11], [3, 11, 10], [4, 5, 14], [5, 6, 14],
      [6, 11, 14], [6, 7, 11], [7, 10, 11], [7, 8, 10], [8, 9, 10],
      [10, 12, 13]
    ];

    var angle = mirror ? Math.PI - 0.42 : -0.42;
    var cos = Math.cos(angle);
    var sin = Math.sin(angle);

    var mapped = pts.map(function (p) {
      var px = p[0] * scale;
      var py = (mirror ? -p[1] : p[1]) * scale;
      var rx = px * cos - py * sin;
      var ry = px * sin + py * cos;
      return [cx + rx, cy + ry];
    });
    return { pts: mapped, tris: tris };
  }

  function playHandsSparkTransition(targetUrl) {
    if (active) return;
    active = true;

    var overlay = document.createElement('div');
    overlay.id = 'hands-spark-transition';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:#05090A;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity 180ms ease;';

    var canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:100%;height:100%;display:block;';
    overlay.appendChild(canvas);
    document.body.appendChild(overlay);

    requestAnimationFrame(function () {
      overlay.style.opacity = '1';
    });

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth;
    var h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var particles = [];
    for (var i = 0; i < 110; i++) {
      var along = (Math.random() - 0.5) * Math.max(w, h) * 0.95;
      var spread = (Math.random() - 0.5) * 140;
      particles.push({
        along: along,
        spread: spread,
        size: 0.8 + Math.random() * 2.1,
        alpha: 0.25 + Math.random() * 0.75,
        speed: (Math.random() - 0.5) * 0.45,
        lime: Math.random() > 0.55
      });
    }

    var start = performance.now();

    function drawFrame(now) {
      var elapsed = now - start;
      var t = Math.min(1, elapsed / DURATION_MS);
      var ease = 1 - Math.pow(1 - Math.min(1, t / 0.58), 3);
      var sparkProgress = Math.max(0, Math.min(1, (t - 0.42) / 0.45));

      ctx.fillStyle = '#05090A';
      ctx.fillRect(0, 0, w, h);

      var cx = w * 0.5;
      var cy = h * 0.5;
      var scale = Math.min(w, h) / 460;

      // Subtle diagonal cosmic glow
      var bgGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(w, h) * 0.55);
      bgGrad.addColorStop(0, 'rgba(163, 230, 53, ' + (0.14 + 0.16 * sparkProgress) + ')');
      bgGrad.addColorStop(0.35, 'rgba(30, 64, 175, 0.12)');
      bgGrad.addColorStop(1, 'rgba(5, 9, 10, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Diagonal particle stream
      var streamCos = Math.cos(-0.42);
      var streamSin = Math.sin(-0.42);
      for (var pIdx = 0; pIdx < particles.length; pIdx++) {
        var pt = particles[pIdx];
        var dist = pt.along + pt.speed * elapsed * 0.06;
        var px = cx + dist * streamCos - pt.spread * streamSin;
        var py = cy + dist * streamSin + pt.spread * streamCos;
        ctx.beginPath();
        ctx.arc(px, py, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = pt.lime
          ? 'rgba(163, 230, 53, ' + (pt.alpha * (0.35 + 0.65 * ease)) + ')'
          : 'rgba(191, 219, 254, ' + (pt.alpha * (0.35 + 0.65 * ease)) + ')';
        ctx.fill();
      }

      // Left & Right faceted wireframe hands converging at center
      var gap = (1 - ease) * Math.min(w, h) * 0.18 + 3;
      var dx = gap * Math.cos(-0.42);
      var dy = gap * Math.sin(-0.42);

      var leftHand = buildHandGeometry(cx - dx, cy - dy, scale, false);
      var rightHand = buildHandGeometry(cx + dx, cy + dy, scale, true);

      [leftHand, rightHand].forEach(function (hand) {
        for (var k = 0; k < hand.tris.length; k++) {
          var tr = hand.tris[k];
          var a = hand.pts[tr[0]];
          var b = hand.pts[tr[1]];
          var c = hand.pts[tr[2]];
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.lineTo(c[0], c[1]);
          ctx.closePath();
          ctx.fillStyle = k % 3 === 0 ? 'rgba(163, 230, 53, 0.10)' : 'rgba(59, 130, 246, 0.10)';
          ctx.fill();
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = k % 2 === 0 ? 'rgba(226, 232, 240, 0.78)' : 'rgba(163, 230, 53, 0.65)';
          ctx.stroke();
        }
      });

      // Central fingertip spark flare
      if (sparkProgress > 0) {
        var r = 28 + sparkProgress * 65;
        var flare = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
        flare.addColorStop(0, 'rgba(255, 255, 255, ' + (0.95 * sparkProgress) + ')');
        flare.addColorStop(0.28, 'rgba(163, 230, 53, ' + (0.72 * sparkProgress) + ')');
        flare.addColorStop(0.65, 'rgba(59, 130, 246, ' + (0.28 * sparkProgress) + ')');
        flare.addColorStop(1, 'rgba(5, 9, 10, 0)');
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (elapsed < DURATION_MS) {
        requestAnimationFrame(drawFrame);
      } else {
        window.location.assign(targetUrl);
      }
    }

    requestAnimationFrame(drawFrame);
  }

  window.playHandsSparkTransition = playHandsSparkTransition;
})();
