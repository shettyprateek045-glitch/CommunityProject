import * as THREE from 'three';
import rough from 'roughjs';

export const PAPER_COLOR = '#F4F1E6';
export const GRAPHITE_COLOR = '#2B2B2B';
export const LIME_ACCENT = '#A3E635';
export const DEEP_GREEN = '#166534';

/**
 * Creates a repeating hand-drawn plank wooden floor texture using rough.js hatch lines.
 */
export function createWoodFloorTexture(lampNight = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = lampNight ? '#24201B' : '#EAE4D3';
  ctx.fillRect(0, 0, 512, 512);

  const rc = rough.canvas(canvas);
  const stroke = lampNight ? '#A8A29E' : GRAPHITE_COLOR;

  // 4 horizontal/vertical planks with hand-drawn hatch lines
  const plankWidth = 128;
  for (let i = 0; i < 4; i++) {
    const x = i * plankWidth;
    rc.rectangle(x + 2, 2, plankWidth - 4, 508, {
      stroke,
      strokeWidth: 1.6,
      roughness: 1.5,
      fill: lampNight ? '#2C2620' : '#EFEAD8',
      fillStyle: 'hachure',
      hachureAngle: 78 + (i % 2) * 12,
      hachureGap: 18,
      fillWeight: 0.6,
    });
    // Cross plank seam
    const seamY = ((i * 190) % 420) + 45;
    rc.line(x + 4, seamY, x + plankWidth - 4, seamY, {
      stroke,
      strokeWidth: 1.8,
      roughness: 1.2,
    });
    // Nail dots
    rc.circle(x + 14, seamY - 10, 4, { stroke, fill: stroke, fillStyle: 'solid', roughness: 0.6 });
    rc.circle(x + plankWidth - 14, seamY - 10, 4, { stroke, fill: stroke, fillStyle: 'solid', roughness: 0.6 });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a sketchy paper/plaster wall texture with subtle pencil cross-hatching.
 */
export function createSketchWallTexture(lampNight = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = lampNight ? '#1D1B18' : PAPER_COLOR;
  ctx.fillRect(0, 0, 512, 512);

  const rc = rough.canvas(canvas);
  const stroke = lampNight ? 'rgba(214,211,209,0.24)' : 'rgba(43,43,43,0.18)';

  // Subtle vertical wainscot & pencil hatching lines
  rc.line(0, 140, 512, 140, { stroke, strokeWidth: 2, roughness: 1.6 });
  for (let i = 0; i < 8; i++) {
    const x = i * 64 + 12;
    rc.line(x, 145, x, 506, { stroke, strokeWidth: 1, roughness: 2.1 });
  }
  // Light organic sketch scribbles near baseboard
  for (let i = 0; i < 14; i++) {
    const x = (i * 39) % 490;
    const y = 440 + ((i * 17) % 55);
    rc.line(x, y, x + 22, y - 6, { stroke, strokeWidth: 0.9, roughness: 2.2 });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(10, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a hand-drawn door texture with Rough.js panels, handle, and optional tick stamp.
 */
export function createDoorTexture(opts: {
  completed: boolean;
  isNext: boolean;
  locked: boolean;
  lampNight: boolean;
}): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts.lampNight ? '#292524' : '#FAF8F0';
  ctx.fillRect(0, 0, 256, 512);

  const rc = rough.canvas(canvas);
  const stroke = opts.lampNight ? '#E7E5E4' : GRAPHITE_COLOR;

  // Outer door frame
  rc.rectangle(10, 10, 236, 492, {
    stroke,
    strokeWidth: 3.2,
    roughness: 1.8,
    fill: opts.isNext ? 'rgba(163, 230, 53, 0.14)' : undefined,
    fillStyle: 'solid',
  });

  // Top panel
  rc.rectangle(32, 34, 192, 180, {
    stroke,
    strokeWidth: 2.2,
    roughness: 1.5,
    fill: opts.lampNight ? 'rgba(255,255,255,0.04)' : 'rgba(43,43,43,0.04)',
    fillStyle: 'hachure',
    hachureGap: 14,
  });

  // Bottom panel
  rc.rectangle(32, 250, 192, 218, {
    stroke,
    strokeWidth: 2.2,
    roughness: 1.5,
    fill: opts.lampNight ? 'rgba(255,255,255,0.04)' : 'rgba(43,43,43,0.04)',
    fillStyle: 'hachure',
    hachureGap: 14,
  });

  // Brass / Graphite Door Knob
  rc.circle(206, 265, 22, {
    stroke,
    strokeWidth: 2.4,
    fill: opts.isNext ? LIME_ACCENT : '#D6D3C4',
    fillStyle: 'solid',
    roughness: 1.1,
  });

  // Completed Green Tick Stamp
  if (opts.completed) {
    rc.circle(128, 124, 92, {
      stroke: DEEP_GREEN,
      strokeWidth: 4,
      fill: LIME_ACCENT,
      fillStyle: 'solid',
      roughness: 1.6,
    });
    ctx.strokeStyle = DEEP_GREEN;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(96, 126);
    ctx.lineTo(118, 150);
    ctx.lineTo(162, 100);
    ctx.stroke();
  }

  // Locked Padlock badge
  if (opts.locked) {
    rc.rectangle(94, 95, 68, 56, {
      stroke,
      strokeWidth: 3,
      fill: opts.lampNight ? '#44403C' : '#E5E0D0',
      fillStyle: 'solid',
      roughness: 1.2,
    });
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 95, 20, Math.PI, 0, false);
    ctx.stroke();
    rc.circle(128, 122, 10, { stroke, fill: stroke, fillStyle: 'solid' });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a wooden hand-lettered sign texture above each door showing the step title.
 */
export function createSignTexture(title: string, badge: string, opts: {
  isNext: boolean;
  completed: boolean;
  lampNight: boolean;
}): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts.lampNight ? '#2E261E' : '#FBF7EA';
  ctx.fillRect(0, 0, 512, 140);

  const rc = rough.canvas(canvas);
  const stroke = opts.isNext ? DEEP_GREEN : opts.lampNight ? '#E7E5E4' : GRAPHITE_COLOR;

  rc.rectangle(8, 8, 496, 124, {
    stroke,
    strokeWidth: opts.isNext ? 4.5 : 3,
    roughness: 1.7,
    fill: opts.isNext ? 'rgba(163, 230, 53, 0.22)' : opts.completed ? 'rgba(163, 230, 53, 0.12)' : undefined,
    fillStyle: 'solid',
  });

  ctx.fillStyle = opts.isNext ? DEEP_GREEN : opts.lampNight ? '#A3E635' : DEEP_GREEN;
  ctx.font = 'bold 24px "Patrick Hand", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 256, 44);

  ctx.fillStyle = opts.lampNight ? '#FAF8F0' : GRAPHITE_COLOR;
  ctx.font = 'bold 34px "Caveat Brush", "Patrick Hand", sans-serif';
  const cleanTitle = title.length > 28 ? `${title.slice(0, 26)}…` : title;
  ctx.fillText(cleanTitle, 256, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
