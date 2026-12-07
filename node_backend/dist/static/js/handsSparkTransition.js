/**
 * 3.5-second Multi-Cluster Single-Point -> Exact Reference Image Transition (Overview -> Login)
 * Preloads /static/images/hands-spark-art.jpg, samples ~4,800 bright pixels,
 * scatters them into 14 distinct point clusters across the canvas, animates
 * every single point swirling and converging into its exact pixel coordinate
 * over 3.5s, and cross-fades cleanly into the exact reference photo.
 */
(function () {
  var DURATION_MS = 3500;
  var IMG_SRC = '/static/images/hands-spark-art.jpg';
  var active = false;
  var preloadedImg = new Image();
  preloadedImg.crossOrigin = 'anonymous';
  preloadedImg.src = IMG_SRC;

  function sampleImageParticles(img, drawX, drawY, drawW, drawH, viewW, viewH) {
    var off = document.createElement('canvas');
    var sw = 240;
    var sh = Math.max(160, Math.round((img.height / img.width) * sw));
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
        if (lum > 22) {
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

    var step = Math.max(1, Math.floor(candidates.length / 4800));
    var pts = [];

    // 14 distinct spatial point clusters across the viewport
    var clusterCenters = [];
    for (var c = 0; c < 14; c++) {
      var ang = (c / 14) * Math.PI * 2 + 0.35;
      var dist = (0.18 + (c % 3) * 0.12) * Math.min(viewW, viewH);
      clusterCenters.push([
        viewW * 0.5 + Math.cos(ang) * dist,
        viewH * 0.5 + Math.sin(ang) * dist
      ]);
    }

    for (var i = 0; i < candidates.length; i += step) {
      var cand = candidates[i];
      var cc = clusterCenters[i % clusterCenters.length];
      var pAng = Math.random() * Math.PI * 2;
      var pRad = Math.random() * Math.min(viewW, viewH) * 0.085;
      pts.push({
        sx: cc[0] + Math.cos(pAng) * pRad,
        sy: cc[1] + Math.sin(pAng) * pRad,
        tx: cand.tx,
        ty: cand.ty,
        color: 'rgb(' + cand.r + ',' + cand.g + ',' + cand.b + ')',
        size: cand.lum > 185 ? 2.1 : 1.35,
        delay: (i % clusterCenters.length) * 0.014 + Math.random() * 0.14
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
      'position:fixed;inset:0;z-index:99999;background:#04050e;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity 140ms ease;';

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
      particles = sampleImageParticles(img, drawBox.x, drawBox.y, drawBox.w, drawBox.h, w, h);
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
        // Points converge from 14 clusters over 0.0 -> 0.68 (0s -> 2.38s)
        var pointAlpha = 1 - Math.max(0, (t - 0.72) / 0.28);
        if (pointAlpha > 0.01) {
          ctx.globalAlpha = pointAlpha;
          for (var i = 0; i < particles.length; i++) {
            var p = particles[i];
            var lt = Math.max(0, Math.min(1, (t - p.delay) / 0.56));
            var ease = 1 - Math.pow(1 - lt, 3);
            var x = p.sx + (p.tx - p.sx) * ease;
            var y = p.sy + (p.ty - p.sy) * ease;
            ctx.fillStyle = p.color;
            ctx.fillRect(x, y, p.size, p.size);
          }
          ctx.globalAlpha = 1;
        }

        // Cross-fade into the exact cropped reference photo (2.05s -> 3.05s)
        var imgAlpha = Math.max(0, Math.min(1, (t - 0.58) / 0.29));
        if (imgAlpha > 0 && preloadedImg.complete && preloadedImg.naturalWidth > 0) {
          ctx.save();
          ctx.globalAlpha = imgAlpha;
          ctx.drawImage(preloadedImg, drawBox.x, drawBox.y, drawBox.w, drawBox.h);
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
