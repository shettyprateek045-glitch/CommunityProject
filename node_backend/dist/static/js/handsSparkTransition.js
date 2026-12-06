/**
 * 2.5-second Single-Point Cluster -> Exact Reference Image Transition (Overview -> Login)
 * Preloads /static/images/hands-spark-art.jpg, samples its bright wireframe/spark pixels,
 * animates ~2,200 single points converging from clusters into the exact image coordinates,
 * and cross-fades into the crisp real image before navigating to /login.
 */
(function () {
  var DURATION_MS = 2500;
  var IMG_SRC = '/static/images/hands-spark-art.jpg';
  var active = false;
  var preloadedImg = new Image();
  preloadedImg.crossOrigin = 'anonymous';
  preloadedImg.src = IMG_SRC;

  function sampleImageParticles(img, drawX, drawY, drawW, drawH) {
    var off = document.createElement('canvas');
    var sw = 180;
    var sh = Math.max(120, Math.round((img.height / img.width) * sw));
    off.width = sw;
    off.height = sh;
    var octx = off.getContext('2d');
    octx.drawImage(img, 0, 0, sw, sh);

    var data = octx.getImageData(0, 0, sw, sh).data;
    var candidates = [];
    for (var y = 0; y < sh; y += 2) {
      for (var x = 0; x < sw; x += 2) {
        var idx = (y * sw + x) * 4;
        var r = data[idx];
        var g = data[idx + 1];
        var b = data[idx + 2];
        var lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 28) {
          candidates.push({
            tx: drawX + (x / sw) * drawW,
            ty: drawY + (y / sh) * drawH,
            r: r,
            g: g,
            b: b,
            lum: lum
          });
        }
      }
    }

    // Subsample if > 2200 points for 60fps smoothness
    var step = Math.max(1, Math.floor(candidates.length / 2200));
    var pts = [];
    var clusterCenters = [
      [drawX + drawW * 0.22, drawY + drawH * 0.72],
      [drawX + drawW * 0.78, drawY + drawH * 0.28],
      [drawX + drawW * 0.50, drawY + drawH * 0.50],
      [drawX + drawW * 0.18, drawY + drawH * 0.25],
      [drawX + drawW * 0.82, drawY + drawH * 0.75]
    ];

    for (var i = 0; i < candidates.length; i += step) {
      var c = candidates[i];
      var cc = clusterCenters[i % clusterCenters.length];
      var angle = Math.random() * Math.PI * 2;
      var rad = 20 + Math.random() * Math.max(drawW, drawH) * 0.42;
      pts.push({
        sx: cc[0] + Math.cos(angle) * rad,
        sy: cc[1] + Math.sin(angle) * rad,
        tx: c.tx,
        ty: c.ty,
        color: 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')',
        size: c.lum > 180 ? 2.1 : 1.4,
        delay: Math.random() * 0.22
      });
    }
    return pts;
  }

  function playHandsSparkTransition(targetUrl) {
    if (active) return;
    active = true;

    var overlay = document.createElement('div');
    overlay.id = 'hands-spark-transition';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:#04050e;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity 160ms ease;';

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

    var particles = null;
    var drawBox = { x: 0, y: 0, w: w, h: h };

    function prepareParticles(img) {
      var imgRatio = img.width / img.height;
      var viewRatio = w / h;
      var dw, dh;
      if (viewRatio > imgRatio) {
        dh = Math.min(h * 0.88, 720);
        dw = dh * imgRatio;
      } else {
        dw = Math.min(w * 0.92, 640);
        dh = dw / imgRatio;
      }
      drawBox = {
        x: (w - dw) * 0.5,
        y: (h - dh) * 0.5,
        w: dw,
        h: dh
      };
      particles = sampleImageParticles(img, drawBox.x, drawBox.y, drawBox.w, drawBox.h);
    }

    if (preloadedImg.complete && preloadedImg.naturalWidth > 0) {
      prepareParticles(preloadedImg);
    } else {
      preloadedImg.onload = function () {
        prepareParticles(preloadedImg);
      };
    }

    var start = performance.now();

    function drawFrame(now) {
      var elapsed = now - start;
      var t = Math.min(1, elapsed / DURATION_MS);

      ctx.fillStyle = '#04050e';
      ctx.fillRect(0, 0, w, h);

      if (particles && particles.length > 0) {
        // Points converge from clusters over 0.0 -> 0.62 (0s -> 1.55s)
        var pointAlpha = 1 - Math.max(0, (t - 0.65) / 0.35);
        if (pointAlpha > 0.01) {
          ctx.globalAlpha = pointAlpha;
          for (var i = 0; i < particles.length; i++) {
            var p = particles[i];
            var lt = Math.max(0, Math.min(1, (t - p.delay) / 0.54));
            var ease = 1 - Math.pow(1 - lt, 3);
            var x = p.sx + (p.tx - p.sx) * ease;
            var y = p.sy + (p.ty - p.sy) * ease;
            ctx.fillStyle = p.color;
            ctx.fillRect(x, y, p.size, p.size);
          }
          ctx.globalAlpha = 1;
        }

        // Cross-fade into the exact cropped reference photo (1.35s -> 2.15s)
        var imgAlpha = Math.max(0, Math.min(1, (t - 0.54) / 0.32));
        if (imgAlpha > 0 && preloadedImg.complete && preloadedImg.naturalWidth > 0) {
          ctx.save();
          ctx.globalAlpha = imgAlpha;
          ctx.drawImage(preloadedImg, drawBox.x, drawBox.y, drawBox.w, drawBox.h);
          // Soft edge vignette so image blends seamlessly into #04050e
          var vig = ctx.createRadialGradient(
            w * 0.5, h * 0.5, Math.min(drawBox.w, drawBox.h) * 0.36,
            w * 0.5, h * 0.5, Math.max(drawBox.w, drawBox.h) * 0.62
          );
          vig.addColorStop(0, 'rgba(4, 5, 14, 0)');
          vig.addColorStop(1, 'rgba(4, 5, 14, 0.92)');
          ctx.fillStyle = vig;
          ctx.fillRect(drawBox.x - 2, drawBox.y - 2, drawBox.w + 4, drawBox.h + 4);
          ctx.restore();
        }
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
