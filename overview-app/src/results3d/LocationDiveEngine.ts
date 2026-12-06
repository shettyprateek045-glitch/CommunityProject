/**
 * ============================================================================
 * LocationDiveEngine.ts — Step 1 3D Earth Dive -> Light -> Silver Iris ->
 * 3D Satellite Terrain Location View (Three.js + UnrealBloomPass + GSAP)
 * ============================================================================
 * MASTER GSAP TIMELINE (~9.0s, skippable via Click/Esc & reversible on Return):
 *   1. 0.0 - 2.5s : Rotate 3D Earth to lat/lon + exponential dive + thicken haze
 *   2. 2.5 - 5.0s : Dim backdrop 30% + cyan-white rings + 8 spiral arms (desktop)
 *                   then contract all light back to screen center
 *   3. 5.0 - 6.5s : Brushed conic silver disc grows full-screen + bright rim + flash
 *   4. 6.5 - 8.5s : Circular iris opens with glowing white-silver rim revealing terrain
 *   5. 6.5 - 9.0s+: 3D tilted satellite terrain (top-down -> 55 deg tilt + 14 deg yaw),
 *                   horizon fog, pulsing green target rings & bouncing 3D pin.
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const AET_SUN_DIRECTION = new THREE.Vector3(6.5, 2.2, 4.2).normalize();

function createCosmicNebulaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export const TILE_PROVIDER_CONFIG = {
  /** Zero-key default high-res satellite tiles (Esri World Imagery) */
  satelliteTemplate:
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  /** Zero-key CORS-enabled Terrarium DEM elevation tiles (AWS Open Data) */
  terrainTemplate:
    'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{y}/{x}.png',
  /** Optional API Keys: set either token to switch satellite/terrain tiles */
  mapboxAccessToken: '',
  maptilerApiKey: '',
  satelliteZoom: 16,
  terrainZoom: 13,
};

const OVERLAY_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const OVERLAY_FRAG = `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uSeqTime;      // Master sequence time (0.0 -> 9.0s)
  uniform float uClockTime;
  uniform float uEnableArms;   // 1.0 desktop, 0.0 mobile/low-end
  uniform float uReducedFade;  // 0..1 smooth fade when prefers-reduced-motion active
  uniform float uUseReduced;   // 1.0 if prefers-reduced-motion

  #define PI 3.14159265359
  #define TAU 6.28318530718

  float shortAng(float a, float b) {
    float d = mod(a - b + PI, TAU) - PI;
    return abs(d);
  }

  void main() {
    if (uUseReduced > 0.5) {
      // Accessibility: simple silver-tinted fade transition instead of flashing rings/iris
      float alpha = sin(clamp(uReducedFade, 0.0, 1.0) * PI) * 0.88;
      gl_FragColor = vec4(vec3(0.88, 0.91, 0.97) * alpha, alpha);
      return;
    }

    vec2 fragPx = vUv * uResolution;
    vec2 center = uResolution * 0.5;
    vec2 delta = fragPx - center;
    float d = length(delta);
    float theta = atan(delta.y, delta.x);
    float fullScreenR = length(uResolution) * 0.58;

    vec3 glowRgb = vec3(0.0);
    float outAlpha = 0.0;

    // Atmosphere blue-white haze buildup at end of Earth dive (1.6 - 2.6s)
    float diveHaze = smoothstep(1.5, 2.48, uSeqTime) * (1.0 - smoothstep(2.55, 3.1, uSeqTime));
    if (diveHaze > 0.001) {
      vec3 hazeCol = mix(vec3(0.15, 0.55, 0.95), vec3(0.75, 0.9, 1.0), smoothstep(0.0, 1.0, diveHaze));
      glowRgb += hazeCol * diveHaze * 0.68;
      outAlpha = max(outAlpha, diveHaze * 0.52);
    }

    // Dim backdrop to ~30% (alpha 0.70 dark navy scrim) during Circular Light (2.5 - 5.1s)
    float dimWindow = smoothstep(2.4, 2.75, uSeqTime) * (1.0 - smoothstep(5.0, 5.4, uSeqTime));
    if (dimWindow > 0.001) {
      outAlpha = max(outAlpha, dimWindow * 0.70);
    }

    // Phase 3a: Expanding Cyan-White Rings every 0.3s (2.5 - 5.0s)
    if (uSeqTime >= 2.48 && uSeqTime <= 5.2) {
      float localT = uSeqTime - 2.5;
      float ringFadeOut = 1.0 - smoothstep(4.5, 5.1, uSeqTime);
      for (int k = 0; k < 8; k++) {
        float age = localT - float(k) * 0.3;
        if (age > 0.0 && age < 2.2) {
          float r_k = age * 330.0;
          float width = mix(4.5, 11.5, clamp(age / 2.2, 0.0, 1.0));
          float intensity = exp(-pow((d - r_k) / width, 2.0));
          float bloom = exp(-pow((d - r_k) / (width * 3.0), 2.0)) * 0.55;
          float fOut = 1.0 - smoothstep(0.4, 2.2, age);
          vec3 ringCol = vec3(1.0) * intensity * 1.25 + vec3(0.15, 0.63, 1.0) * bloom;
          glowRgb += ringCol * fOut * ringFadeOut;
          outAlpha = max(outAlpha, (intensity * 0.9 + bloom * 0.5) * fOut * ringFadeOut);
        }
      }

      // Phase 3b: 8 Swirling Light Arms, then pull all light back to center (3.1 - 5.0s)
      if (uEnableArms > 0.5 && uSeqTime >= 3.0 && uSeqTime <= 5.1) {
        float armAppear = smoothstep(3.05, 3.45, uSeqTime);
        float pullBack = smoothstep(4.25, 5.0, uSeqTime);
        float reach = mix(fullScreenR * 0.95, 10.0, pullBack) * armAppear;
        float width = 5.0 + 0.025 * d;
        for (int i = 0; i < 8; i++) {
          float a_i = (float(i) / 8.0) * TAU;
          float angle = a_i + 2.4 * log(1.0 + d / 70.0) + 1.8 * (uSeqTime - 2.5);
          float angularDiff = shortAng(theta, angle);
          float armIntensity = exp(-pow((angularDiff * d) / width, 2.0));
          float shimmer = 0.72 + 0.28 * sin(d * 0.05 - uClockTime * 9.5 + float(i));
          float radialMask = (1.0 - smoothstep(reach * 0.65, max(16.0, reach), d)) * smoothstep(2.0, 14.0, d);
          vec3 armCol = mix(vec3(0.15, 0.63, 1.0), vec3(1.0), smoothstep(0.35, 0.92, armIntensity));
          float amt = armIntensity * radialMask * shimmer * armAppear * mix(1.0, 1.8, pullBack);
          glowRgb += armCol * amt;
          outAlpha = max(outAlpha, amt * 0.85);
        }
        float centerCondense = exp(-pow(d / mix(34.0, 12.0, pullBack), 2.0)) * pullBack;
        glowRgb += vec3(0.75, 0.93, 1.0) * centerCondense * 1.4;
      }
    }

    // Phase 4 (5.0 - 6.5s) & Phase 5 Iris Reveal (6.5 - 8.5s): Brushed Conic Metallic Silver
    if (uSeqTime >= 4.95 && uSeqTime <= 8.55) {
      float silverGrow = smoothstep(5.0, 6.32, uSeqTime);
      float silverR = mix(4.0, fullScreenR * 1.08, pow(silverGrow, 1.15));

      float irisP = smoothstep(6.5, 8.5, uSeqTime);
      float holeR = mix(0.0, fullScreenR * 1.08, pow(irisP, 1.12));

      float v = 0.70 + 0.22 * sin(2.0 * theta + 0.9) + 0.08 * sin(7.0 * theta - 0.8 * uClockTime);
      float sheen = 0.14 * exp(-pow(sin(theta - uClockTime * 0.4), 2.0) / 0.2);
      vec3 silverCol = (v + sheen) * vec3(0.93, 0.95, 1.0);

      // Soft white full-screen flash right at completion of Silver growth (~6.3 - 6.55s)
      float flash = exp(-pow((uSeqTime - 6.42) / 0.11, 2.0)) * 0.75;
      silverCol += vec3(flash);

      float outerMask = 1.0 - smoothstep(silverR - 2.0, silverR + 2.0, d);
      float holeMask = (irisP > 0.001) ? smoothstep(holeR - 2.0, holeR + 2.0, d) : 1.0;
      float discAlpha = outerMask * holeMask;

      // Bright white glowing edge on expanding Silver rim (5.0-6.5s) and opening Iris rim (6.5-8.5s)
      float growingRim = exp(-pow((d - silverR) / 7.5, 2.0)) * (1.0 - smoothstep(6.25, 6.5, uSeqTime)) * 1.5;
      float irisRim = (irisP > 0.002 && irisP < 0.998) ? exp(-pow((d - holeR) / 9.0, 2.0)) * 1.65 : 0.0;
      vec3 rimCol = vec3(0.97, 0.98, 1.0) * (growingRim + irisRim);

      glowRgb = mix(glowRgb, silverCol, discAlpha) + rimCol;
      outAlpha = clamp(max(outAlpha, discAlpha + growingRim * 0.9 + irisRim * 0.9), 0.0, 1.0);
    }

    gl_FragColor = vec4(glowRgb, clamp(outAlpha, 0.0, 1.0));
  }
`;

const ATMOS_VERT = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMOS_FRAG = `
  varying vec3 vNormal;
  uniform float uIntensity;
  void main() {
    float rim = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
    vec3 col = mix(vec3(0.16, 0.62, 1.0), vec3(0.85, 0.96, 1.0), clamp(uIntensity * 0.35, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(rim * uIntensity, 0.0, 0.95));
  }
`;

function latLonToTile(lat: number, lon: number, zoom: number): { x: number; y: number } {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lon + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

function getSatelliteTileUrl(x: number, y: number, z: number): string {
  if (TILE_PROVIDER_CONFIG.mapboxAccessToken) {
    return `https://api.mapbox.com/v4/mapbox.satellite/${z}/${x}/${y}@2x.jpg90?access_token=${TILE_PROVIDER_CONFIG.mapboxAccessToken}`;
  }
  if (TILE_PROVIDER_CONFIG.maptilerApiKey) {
    return `https://api.maptiler.com/tiles/satellite-v2/${z}/${x}/${y}.jpg?key=${TILE_PROVIDER_CONFIG.maptilerApiKey}`;
  }
  return TILE_PROVIDER_CONFIG.satelliteTemplate
    .replace('{z}', String(z))
    .replace('{x}', String(x))
    .replace('{y}', String(y));
}

function getTerrainTileUrl(x: number, y: number, z: number): string {
  if (TILE_PROVIDER_CONFIG.mapboxAccessToken) {
    return `https://api.mapbox.com/v4/mapbox.terrain-rgb/${z}/${x}/${y}.pngraw?access_token=${TILE_PROVIDER_CONFIG.mapboxAccessToken}`;
  }
  if (TILE_PROVIDER_CONFIG.maptilerApiKey) {
    return `https://api.maptiler.com/tiles/terrain-rgb-v2/${z}/${x}/${y}.webp?key=${TILE_PROVIDER_CONFIG.maptilerApiKey}`;
  }
  return TILE_PROVIDER_CONFIG.terrainTemplate
    .replace('{z}', String(z))
    .replace('{x}', String(x))
    .replace('{y}', String(y));
}

function drawProceduralSatelliteMosaic(canvas: HTMLCanvasElement, lat: number, lon: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#1d3822';
  ctx.fillRect(0, 0, w, h);

  // Subtle agricultural parcel patchwork + rural road lines so terrain stays crisp offline
  const palette = ['#24462a', '#2e5732', '#1d3c25', '#3b5f2b', '#4d6535', '#524933'];
  const seed = Math.abs(Math.sin(lat * 12.9898 + lon * 78.233)) * 1000;
  let k = 0;
  for (let gx = 0; gx < 10; gx++) {
    for (let gy = 0; gy < 10; gy++) {
      k++;
      const cIdx = Math.floor((seed + k * 7) % palette.length);
      ctx.fillStyle = palette[cIdx];
      ctx.fillRect(gx * (w / 10) + 3, gy * (h / 10) + 3, w / 10 - 6, h / 10 - 6);
    }
  }
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.52);
  ctx.bezierCurveTo(w * 0.35, h * 0.45, w * 0.65, h * 0.58, w, h * 0.48);
  ctx.stroke();
}

export interface DiveStageCallbacks {
  onPhaseLabel?: (label: string) => void;
  onDiveStart?: () => void;
  onLanded3DView?: () => void;
  onReturnedToGlobe?: () => void;
}

export class LocationDiveEngine {
  private container: HTMLElement;
  private callbacks: DiveStageCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;

  // Background Scene A: 3D Globe
  private globeScene: THREE.Scene;
  private globeCamera: THREE.PerspectiveCamera;
  private earthGroup: THREE.Group;
  private cloudMesh?: THREE.Mesh;
  private atmosMat!: THREE.ShaderMaterial;
  private starShaderMat?: THREE.ShaderMaterial;
  private farStarGroup?: THREE.Group;
  private nearStarGroup?: THREE.Group;
  private envTex?: THREE.Texture;
  private beaconRing!: THREE.Mesh;
  private beaconGroup!: THREE.Group;
  private globeDragging = false;
  private prevMouse = { x: 0, y: 0 };

  // Background Scene B: 3D Tilted Satellite Terrain
  private terrainScene: THREE.Scene;
  private terrainCamera: THREE.PerspectiveCamera;
  private terrainControls: OrbitControls;
  private terrainMesh!: THREE.Mesh;
  private satelliteTex!: THREE.CanvasTexture;
  private satelliteCanvas: HTMLCanvasElement;
  private outerRingMesh!: THREE.Mesh;
  private pinGroup!: THREE.Group;

  // Foreground Fullscreen Shader Quad Scene (Dive haze -> Rings -> Arms -> Silver -> Iris)
  private overlayScene: THREE.Scene;
  private overlayCamera: THREE.OrthographicCamera;
  private overlayUniforms: {
    uResolution: { value: THREE.Vector2 };
    uSeqTime: { value: number };
    uClockTime: { value: number };
    uEnableArms: { value: number };
    uReducedFade: { value: number };
    uUseReduced: { value: number };
  };
  private basePass: RenderPass;

  private masterTl: gsap.core.Timeline | null = null;
  private seqState = { t: 0, reducedFade: 0 };
  private isTerrainActive = false;
  private isPlaying = false;
  private isReversed = false;
  private targetLat = 12.9029;
  private targetLon = 77.5198;
  private fastMode = false;
  private rafId = 0;
  private destroyed = false;
  private dpr = 1;
  private startQuaternion = new THREE.Quaternion();
  private endQuaternion = new THREE.Quaternion();
  private readonly reducedMotion: boolean;

  constructor(
    container: HTMLElement,
    initialLat: number,
    initialLon: number,
    callbacks: DiveStageCallbacks = {}
  ) {
    this.container = container;
    this.targetLat = initialLat;
    this.targetLon = initialLon;
    this.callbacks = callbacks;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 560;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    // 1. Setup 3D Earth Globe Scene
    this.globeScene = new THREE.Scene();
    this.globeScene.background = new THREE.Color('#020712');
    this.globeCamera = new THREE.PerspectiveCamera(44, w / h, 0.05, 100);
    this.globeCamera.position.set(0, 0.06, 3.25);
    this.earthGroup = new THREE.Group();
    this.globeScene.add(this.earthGroup);
    this.buildGlobeScene(initialLat, initialLon);

    // 2. Setup 3D Satellite Location Terrain Scene
    this.terrainScene = new THREE.Scene();
    this.terrainScene.background = new THREE.Color('#06120b');
    this.terrainScene.fog = new THREE.FogExp2('#06120b', 0.028);
    this.terrainCamera = new THREE.PerspectiveCamera(48, w / h, 0.1, 140);
    this.terrainCamera.position.set(0, 18, 0.5);
    this.terrainControls = new OrbitControls(this.terrainCamera, this.renderer.domElement);
    this.terrainControls.enabled = false;
    this.terrainControls.enableDamping = true;
    this.terrainControls.dampingFactor = 0.07;
    this.terrainControls.maxPolarAngle = Math.PI / 2.08;
    this.terrainControls.minDistance = 4.5;
    this.terrainControls.maxDistance = 26;

    this.satelliteCanvas = document.createElement('canvas');
    this.satelliteCanvas.width = 768;
    this.satelliteCanvas.height = 768;
    drawProceduralSatelliteMosaic(this.satelliteCanvas, initialLat, initialLon);
    this.satelliteTex = new THREE.CanvasTexture(this.satelliteCanvas);
    this.satelliteTex.colorSpace = THREE.SRGBColorSpace;
    this.buildTerrainScene();

    // 3. Setup Fullscreen Light-Rings / Arms / Silver / Iris Overlay Quad
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 768 : false;
    this.overlayScene = new THREE.Scene();
    this.overlayCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.overlayUniforms = {
      uResolution: { value: new THREE.Vector2(w * this.dpr, h * this.dpr) },
      uSeqTime: { value: 0 },
      uClockTime: { value: 0 },
      uEnableArms: { value: isMobile ? 0.0 : 1.0 },
      uReducedFade: { value: 0.0 },
      uUseReduced: { value: this.reducedMotion ? 1.0 : 0.0 },
    };
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({
      uniforms: this.overlayUniforms,
      vertexShader: OVERLAY_VERT,
      fragmentShader: OVERLAY_FRAG,
      transparent: true,
      depthWrite: false,
    });
    this.overlayScene.add(new THREE.Mesh(quadGeo, quadMat));

    // Half-resolution UnrealBloomPass Composer
    this.composer = new EffectComposer(this.renderer);
    this.basePass = new RenderPass(this.globeScene, this.globeCamera);
    const overlayPass = new RenderPass(this.overlayScene, this.overlayCamera);
    overlayPass.clear = false;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
      0.24,
      0.42,
      0.88
    );
    this.composer.addPass(this.basePass);
    this.composer.addPass(overlayPass);
    this.composer.addPass(this.bloomPass);

    this.bindInteractionListeners();
    this.startRenderLoop();
  }

  private latLonToVec3(lat: number, lon: number, radius = 1): THREE.Vector3 {
    const phi = ((90 - lat) * Math.PI) / 180;
    const theta = ((lon + 180) * Math.PI) / 180;
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  private calcTargetQuat(lat: number, lon: number): THREE.Quaternion {
    const p = this.latLonToVec3(lat, lon, 1).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(p, new THREE.Vector3(0, 0, 1));
    return q;
  }

  private buildGlobeScene(lat: number, lon: number): void {
    const loader = new THREE.TextureLoader();

    // Natural space sunlight without studio RoomEnvironment white glare
    const ambient = new THREE.AmbientLight('#9fb4d9', 0.36);
    const sun = new THREE.DirectionalLight('#fff8eb', 1.75);
    sun.position.set(6.5, 2.2, 4.2);
    const rim = new THREE.DirectionalLight('#38bdf8', 0.22);
    rim.position.set(-5.0, -1.5, -4.0);
    this.globeScene.add(ambient, sun, rim);

    // AET Multi-layered Deep Space Twinkling Starfield + Spiral Galaxy + Burgundy/Violet Nebula
    const createStarLayer = (count: number, minR: number, maxR: number, minSize: number, maxSize: number) => {
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const phases = new Float32Array(count);
      const palette = [
        new THREE.Color('#cfe5ff'),
        new THREE.Color('#f8fafc'),
        new THREE.Color('#fff1d6'),
        new THREE.Color('#ffd6a5'),
        new THREE.Color('#f5d0fe'),
      ];
      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const rawCosPhi = 2 * v - 1;
        const galacticBias = i % 3 === 0 ? rawCosPhi * 0.35 : rawCosPhi;
        const phi = Math.acos(THREE.MathUtils.clamp(galacticBias, -1, 1));
        const r = minR + Math.random() * (maxR - minR);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi);
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        const c = palette[i % palette.length];
        const brightness = 0.52 + Math.random() * 0.48;
        colors[i * 3] = c.r * brightness;
        colors[i * 3 + 1] = c.g * brightness;
        colors[i * 3 + 2] = c.b * brightness;
        sizes[i] = minSize + Math.pow(Math.random(), 2.4) * (maxSize - minSize);
        phases[i] = Math.random() * Math.PI * 2;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      return geo;
    };

    this.starShaderMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = aColor;
          vTwinkle = 0.72 + 0.28 * sin(uTime * 1.15 + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (26.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec2 cxy = 2.0 * gl_PointCoord - 1.0;
          float r2 = dot(cxy, cxy);
          if (r2 > 1.0) discard;
          float alpha = exp(-r2 * 5.8) * vTwinkle;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
    });

    const farStars = createStarLayer(3200, 38, 72, 1.3, 3.2);
    const midStars = createStarLayer(1100, 22, 38, 1.8, 4.4);
    const galaxyCluster = createStarLayer(360, 42, 54, 1.1, 2.4);

    // Subtle burgundy/violet cosmic nebula wisps
    const nebTex = createCosmicNebulaTexture();
    const nebCount = 42;
    const nebPos = new Float32Array(nebCount * 3);
    const nebCol = new Float32Array(nebCount * 3);
    const nebPalette = [
      new THREE.Color('#6b1031'),
      new THREE.Color('#4c1d95'),
      new THREE.Color('#831843'),
      new THREE.Color('#1e1b4b'),
    ];
    for (let i = 0; i < nebCount; i++) {
      const t = (i / nebCount) * Math.PI * 2;
      const bandTilt = Math.sin(t * 2.0) * 8.5;
      const radius = 34 + (i % 7) * 2.8;
      nebPos[i * 3] = Math.cos(t) * radius;
      nebPos[i * 3 + 1] = bandTilt + ((i % 5) - 2) * 3.2;
      nebPos[i * 3 + 2] = Math.sin(t) * radius - 10;
      const nc = nebPalette[i % nebPalette.length];
      nebCol[i * 3] = nc.r;
      nebCol[i * 3 + 1] = nc.g;
      nebCol[i * 3 + 2] = nc.b;
    }
    const nebGeo = new THREE.BufferGeometry();
    nebGeo.setAttribute('position', new THREE.BufferAttribute(nebPos, 3));
    nebGeo.setAttribute('color', new THREE.BufferAttribute(nebCol, 3));
    const nebMat = new THREE.PointsMaterial({
      map: nebTex,
      size: 24,
      vertexColors: true,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    this.farStarGroup = new THREE.Group();
    this.farStarGroup.rotation.set(0.28, 0.4, -0.35);
    this.farStarGroup.add(new THREE.Points(farStars, this.starShaderMat));
    this.farStarGroup.add(new THREE.Points(nebGeo, nebMat));
    const galaxyGroup = new THREE.Group();
    galaxyGroup.position.set(-12, 7.5, -26);
    galaxyGroup.rotation.set(0.9, 0.3, 0.4);
    galaxyGroup.scale.set(0.45, 0.18, 0.45);
    galaxyGroup.add(new THREE.Points(galaxyCluster, this.starShaderMat));
    this.farStarGroup.add(galaxyGroup);

    this.nearStarGroup = new THREE.Group();
    this.nearStarGroup.add(new THREE.Points(midStars, this.starShaderMat));
    this.globeScene.add(this.farStarGroup, this.nearStarGroup);

    // Real Earth Surface (Natural Matte Continents & Oceans + Night Terminator City Lights)
    const dayTex = loader.load('/static/img/earth_day.jpg');
    dayTex.colorSpace = THREE.SRGBColorSpace;
    const nightTex = loader.load('/static/img/earth_lights.png');
    nightTex.colorSpace = THREE.SRGBColorSpace;
    const earthGeo = new THREE.SphereGeometry(1, 72, 72);
    const earthMat = new THREE.MeshStandardMaterial({
      map: dayTex,
      bumpMap: dayTex,
      bumpScale: 0.018,
      emissive: new THREE.Color('#ffbe6b'),
      emissiveMap: nightTex,
      emissiveIntensity: 1.15,
      roughness: 0.86,
      metalness: 0.02,
    });
    earthMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunDir = { value: AET_SUN_DIRECTION };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vEarthWorldNormal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEarthWorldNormal = normalize(mat3(modelMatrix) * normal);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;\nvarying vec3 vEarthWorldNormal;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           float earthSunDot = dot(normalize(vEarthWorldNormal), normalize(uSunDir));
           float earthNightMask = smoothstep(0.14, -0.22, earthSunDot);
           totalEmissiveRadiance *= earthNightMask;`
        );
    };
    this.earthGroup.add(new THREE.Mesh(earthGeo, earthMat));

    // Cloud shell & front-face translucent haze removed for crystal-clear real Earth surface

    // Clean Limb-Only Atmospheric Blue Halo (BackSide only, never covers Earth face)
    const atmosGeo = new THREE.SphereGeometry(1.06, 64, 64);
    this.atmosMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: AET_SUN_DIRECTION },
        uIntensity: { value: 0.95 },
      },
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vWorldNormal;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform float uIntensity;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vWorldNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormalView, -vViewDir), 4.0);
          float sunDot = dot(normalize(vWorldNormal), normalize(uSunDir));
          float dayFactor = smoothstep(-0.4, 0.6, sunDot);
          vec3 outerBlue = vec3(0.32, 0.66, 1.0);
          vec3 outerViolet = vec3(0.45, 0.22, 0.58);
          vec3 col = mix(outerViolet, outerBlue, 0.45 + dayFactor * 0.55);
          gl_FragColor = vec4(col, clamp(intensity * (0.28 + dayFactor * 0.58) * uIntensity, 0.0, 0.72));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.globeScene.add(new THREE.Mesh(atmosGeo, this.atmosMat));

    // Coordinate Beacon on Globe Surface
    this.beaconGroup = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 12, 12),
      new THREE.MeshBasicMaterial({ color: '#a3e635' })
    );
    this.beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(0.024, 0.036, 28),
      new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.beaconGroup.add(core, this.beaconRing);
    this.earthGroup.add(this.beaconGroup);
    this.updateBeacon(lat, lon);
    this.earthGroup.quaternion.copy(this.calcTargetQuat(lat, lon));
  }

  private buildTerrainScene(): void {
    const amb = new THREE.AmbientLight('#f1f5f9', 1.15);
    const dir = new THREE.DirectionalLight('#ffffff', 1.1);
    dir.position.set(12, 22, 14);
    this.terrainScene.add(amb, dir);

    const geo = new THREE.PlaneGeometry(34, 34, 64, 64);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      map: this.satelliteTex,
      roughness: 0.88,
      metalness: 0.04,
    });
    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainScene.add(this.terrainMesh);

    // Glowing Green Circle + Pulsing Outer Ring on Ground
    const innerCircle = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.32, 48),
      new THREE.MeshBasicMaterial({
        color: '#22c55e',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      })
    );
    innerCircle.rotation.x = -Math.PI / 2;
    innerCircle.position.y = 0.08;

    this.outerRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.85, 48),
      new THREE.MeshBasicMaterial({
        color: '#a3e635',
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      })
    );
    this.outerRingMesh.rotation.x = -Math.PI / 2;
    this.outerRingMesh.position.y = 0.09;
    this.terrainScene.add(innerCircle, this.outerRingMesh);

    // 3D Location Pin Dropper
    this.pinGroup = new THREE.Group();
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 18, 18),
      new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#22c55e', emissiveIntensity: 0.75, roughness: 0.2 })
    );
    head.position.y = 1.05;
    const stem = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.95, 14),
      new THREE.MeshStandardMaterial({ color: '#a3e635', emissive: '#4ade80', emissiveIntensity: 0.45 })
    );
    stem.rotation.x = Math.PI;
    stem.position.y = 0.52;
    this.pinGroup.add(head, stem);
    this.pinGroup.position.set(0, 6.0, 0);
    this.terrainScene.add(this.pinGroup);
  }

  private async loadSatelliteAndTerrain(lat: number, lon: number): Promise<void> {
    drawProceduralSatelliteMosaic(this.satelliteCanvas, lat, lon);
    this.satelliteTex.needsUpdate = true;

    const zSat = TILE_PROVIDER_CONFIG.satelliteZoom;
    const centerSat = latLonToTile(lat, lon, zSat);
    const ctx = this.satelliteCanvas.getContext('2d');
    if (ctx) {
      const tileSize = this.satelliteCanvas.width / 3;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            if (this.destroyed) return;
            ctx.drawImage(img, (dx + 1) * tileSize, (dy + 1) * tileSize, tileSize, tileSize);
            this.satelliteTex.needsUpdate = true;
          };
          img.src = getSatelliteTileUrl(centerSat.x + dx, centerSat.y + dy, zSat);
        }
      }
    }

    // Attempt Terrarium/Terrain-RGB Elevation Displacement
    try {
      const zDem = TILE_PROVIDER_CONFIG.terrainZoom;
      const demTile = latLonToTile(lat, lon, zDem);
      const demImg = new Image();
      demImg.crossOrigin = 'anonymous';
      demImg.onload = () => {
        if (this.destroyed) return;
        const off = document.createElement('canvas');
        off.width = 256;
        off.height = 256;
        const octx = off.getContext('2d');
        if (!octx) return;
        octx.drawImage(demImg, 0, 0, 256, 256);
        const pixels = octx.getImageData(0, 0, 256, 256).data;
        const pos = this.terrainMesh.geometry.attributes.position;
        const isMapbox = Boolean(TILE_PROVIDER_CONFIG.mapboxAccessToken);
        const centerElevIdx = (128 * 256 + 128) * 4;
        const decode = (idx: number) => {
          const r = pixels[idx];
          const g = pixels[idx + 1];
          const b = pixels[idx + 2];
          return isMapbox ? -10000 + (r * 65536 + g * 256 + b) * 0.1 : r * 256 + g + b / 256 - 32768;
        };
        const baseElev = decode(centerElevIdx);
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const px = Math.min(255, Math.max(0, Math.round(((x + 17) / 34) * 255)));
          const py = Math.min(255, Math.max(0, Math.round(((z + 17) / 34) * 255)));
          const relY = Math.max(-2.5, Math.min(4.5, (decode((py * 256 + px) * 4) - baseElev) * 0.045));
          pos.setY(i, relY);
        }
        pos.needsUpdate = true;
        this.terrainMesh.geometry.computeVertexNormals();
      };
      demImg.src = getTerrainTileUrl(demTile.x, demTile.y, zDem);
    } catch {
      // Flat fallback already ready
    }
  }

  public updateBeacon(lat: number, lon: number): void {
    this.targetLat = lat;
    this.targetLon = lon;
    if (!this.beaconGroup) return;
    const pos = this.latLonToVec3(lat, lon, 1.008);
    this.beaconGroup.position.copy(pos);
    const dummy = new THREE.Object3D();
    dummy.position.copy(pos);
    dummy.lookAt(pos.clone().multiplyScalar(2));
    this.beaconGroup.quaternion.copy(dummy.quaternion);
  }

  public setFastMode(enabled: boolean): void {
    this.fastMode = !!enabled;
    if (this.masterTl) {
      this.masterTl.timeScale(this.fastMode ? 2.8 : 1.0);
    }
  }

  public startDive(lat: number, lon: number): void {
    this.targetLat = lat;
    this.targetLon = lon;
    this.updateBeacon(lat, lon);
    this.loadSatelliteAndTerrain(lat, lon);

    if (this.masterTl) {
      this.masterTl.kill();
    }

    this.isPlaying = true;
    this.isReversed = false;
    this.isTerrainActive = false;
    this.terrainControls.enabled = false;
    this.basePass.scene = this.globeScene;
    this.basePass.camera = this.globeCamera;
    this.callbacks.onDiveStart?.();

    this.startQuaternion.copy(this.earthGroup.quaternion);
    this.endQuaternion.copy(this.calcTargetQuat(lat, lon));

    if (this.reducedMotion) {
      // Accessibility: simple 0.45s crossfade directly to 3D Location View
      this.seqState.reducedFade = 0;
      this.masterTl = gsap
        .timeline({
          onUpdate: () => {
            this.overlayUniforms.uReducedFade.value = this.seqState.reducedFade;
            if (this.seqState.reducedFade >= 0.5 && !this.isTerrainActive) {
              this.activateTerrainView();
              this.terrainCamera.position.set(2.4, 7.6, 8.8);
              this.terrainControls.target.set(0, 0, 0);
              this.pinGroup.position.y = 0;
            } else if (this.seqState.reducedFade < 0.5 && this.isTerrainActive && this.isReversed) {
              this.deactivateTerrainView();
            }
          },
          onComplete: () => {
            this.isPlaying = false;
            this.terrainControls.enabled = true;
            this.callbacks.onLanded3DView?.();
          },
          onReverseComplete: () => {
            this.isPlaying = false;
            this.isReversed = false;
            this.deactivateTerrainView();
            this.callbacks.onReturnedToGlobe?.();
          },
        })
        .to(this.seqState, { reducedFade: 1.0, duration: 0.65, ease: 'power1.inOut' });
      return;
    }

    this.seqState.t = 0;
    const camState = { z: 3.25, atmos: 0.95, cloudScale: 1.0, slerpP: 0 };
    const terrainCamState = { radius: 13.5, tiltDeg: 82, yawDeg: 0, pinY: 6.5 };

    const tl = gsap.timeline({
      onUpdate: () => {
        const seqT = this.seqState.t;
        this.overlayUniforms.uSeqTime.value = seqT;

        // Slerp globe & drive dive camera until swap at 6.5s
        if (seqT < 6.55) {
          if (this.isTerrainActive) {
            this.deactivateTerrainView();
          }
          this.earthGroup.quaternion.slerpQuaternions(
            this.startQuaternion,
            this.endQuaternion,
            camState.slerpP
          );
          this.globeCamera.position.set(0, 0.06 * (1 - camState.slerpP), camState.z);
          this.atmosMat.uniforms.uIntensity.value = camState.atmos;
          if (this.cloudMesh) this.cloudMesh.scale.setScalar(camState.cloudScale);
        } else {
          if (!this.isTerrainActive) {
            this.activateTerrainView();
          }
          const tiltRad = THREE.MathUtils.degToRad(terrainCamState.tiltDeg);
          const yawRad = THREE.MathUtils.degToRad(terrainCamState.yawDeg);
          const horiz = Math.cos(tiltRad) * terrainCamState.radius;
          const vert = Math.sin(tiltRad) * terrainCamState.radius;
          this.terrainCamera.position.set(
            Math.sin(yawRad) * horiz,
            vert,
            Math.cos(yawRad) * horiz
          );
          this.terrainCamera.lookAt(0, 0.25, 0);
          this.pinGroup.position.y = terrainCamState.pinY;
        }

        if (seqT < 2.5) this.callbacks.onPhaseLabel?.('Descending through atmosphere...');
        else if (seqT < 5.0) this.callbacks.onPhaseLabel?.('Focusing orbital light grid...');
        else if (seqT < 6.5) this.callbacks.onPhaseLabel?.('Locking coordinates...');
        else this.callbacks.onPhaseLabel?.('Revealing 3D terrain...');
      },
      onComplete: () => {
        this.isPlaying = false;
        this.overlayUniforms.uSeqTime.value = 9.0;
        this.terrainControls.enabled = true;
        this.terrainControls.target.set(0, 0.25, 0);
        this.terrainControls.update();
        this.callbacks.onLanded3DView?.();
      },
      onReverseComplete: () => {
        this.isPlaying = false;
        this.isReversed = false;
        this.overlayUniforms.uSeqTime.value = 0;
        this.deactivateTerrainView();
        this.globeCamera.position.set(0, 0.06, 3.25);
        this.atmosMat.uniforms.uIntensity.value = 0.95;
        if (this.cloudMesh) this.cloudMesh.scale.setScalar(1.0);
        this.callbacks.onReturnedToGlobe?.();
      },
    });

    // 1. 0.0-2.5s: Rotate globe + exponential ease-in dive
    tl.to(camState, { slerpP: 1, duration: 1.1, ease: 'power2.out' }, 0)
      .to(camState, { z: 1.03, duration: 2.5, ease: 'power3.in' }, 0)
      .to(camState, { atmos: 2.8, cloudScale: 1.08, duration: 2.5, ease: 'power2.in' }, 0.3)
      // Master shader clock (0.0 -> 9.0s)
      .to(this.seqState, { t: 9.0, duration: 9.0, ease: 'none' }, 0)
      // 6. 6.5-9.0s: Terrain camera descends top-down (~82 deg) -> ~55 deg + 14 deg yaw + bouncing pin drop
      .to(
        terrainCamState,
        { radius: 10.6, tiltDeg: 55, yawDeg: 14, duration: 2.5, ease: 'power2.out' },
        6.5
      )
      .to(terrainCamState, { pinY: 0, duration: 0.95, ease: 'bounce.out' }, 7.9);

    if (this.fastMode) {
      tl.timeScale(2.8);
    }
    this.masterTl = tl;
  }

  private activateTerrainView(): void {
    this.isTerrainActive = true;
    this.basePass.scene = this.terrainScene;
    this.basePass.camera = this.terrainCamera;
  }

  private deactivateTerrainView(): void {
    this.isTerrainActive = false;
    this.terrainControls.enabled = false;
    this.basePass.scene = this.globeScene;
    this.basePass.camera = this.globeCamera;
  }

  public skipDive(): void {
    if (!this.isPlaying || !this.masterTl) return;
    if (this.isReversed) {
      this.masterTl.progress(0);
    } else {
      this.masterTl.progress(1);
    }
  }

  public reverseToGlobe(): void {
    this.isTerrainActive = true;
    this.terrainControls.enabled = false;
    this.isPlaying = true;
    this.isReversed = true;
    if (this.masterTl) {
      this.masterTl.timeScale(this.fastMode ? 3.2 : 1.35);
      this.masterTl.reverse();
    } else {
      this.deactivateTerrainView();
      this.callbacks.onReturnedToGlobe?.();
    }
  }

  public resetToOrbit(): void {
    if (this.masterTl) {
      this.masterTl.kill();
      this.masterTl = null;
    }
    this.isPlaying = false;
    this.isReversed = false;
    this.seqState.t = 0;
    this.overlayUniforms.uSeqTime.value = 0;
    this.deactivateTerrainView();
    this.globeCamera.position.set(0, 0.06, 3.25);
    this.atmosMat.uniforms.uIntensity.value = 0.95;
    if (this.cloudMesh) this.cloudMesh.scale.setScalar(1);
  }

  private bindInteractionListeners(): void {
    const dom = this.renderer.domElement;
    const onDown = (e: MouseEvent) => {
      if (this.isPlaying) {
        this.skipDive();
        return;
      }
      if (!this.isTerrainActive) {
        this.globeDragging = true;
        this.prevMouse = { x: e.clientX, y: e.clientY };
      }
    };
    const onMove = (e: MouseEvent) => {
      if (!this.globeDragging || this.isTerrainActive || this.isPlaying) return;
      const dx = e.clientX - this.prevMouse.x;
      const dy = e.clientY - this.prevMouse.y;
      const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * 0.005);
      const qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * 0.005);
      this.earthGroup.quaternion.multiplyQuaternions(qy, this.earthGroup.quaternion);
      this.earthGroup.quaternion.multiplyQuaternions(qx, this.earthGroup.quaternion);
      this.prevMouse = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
      this.globeDragging = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.isPlaying) this.skipDive();
    };
    const onResize = () => {
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (!w || !h) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.globeCamera.aspect = w / h;
      this.globeCamera.updateProjectionMatrix();
      this.terrainCamera.aspect = w / h;
      this.terrainCamera.updateProjectionMatrix();
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
      this.overlayUniforms.uResolution.value.set(w * this.dpr, h * this.dpr);
      this.overlayUniforms.uEnableArms.value = window.innerWidth < 768 ? 0.0 : 1.0;
    };

    dom.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    (this as unknown as { _cleanupEvents?: () => void })._cleanupEvents = () => {
      dom.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }

  private startRenderLoop(): void {
    const startMs = performance.now();
    const tick = () => {
      if (this.destroyed) return;
      this.rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      const time = (performance.now() - startMs) * 0.001;
      this.overlayUniforms.uClockTime.value = time;

      if (!this.isTerrainActive) {
        if (this.starShaderMat) {
          this.starShaderMat.uniforms.uTime.value = time;
        }
        if (!this.reducedMotion) {
          if (this.farStarGroup) this.farStarGroup.rotation.y -= 0.00006;
          if (this.nearStarGroup) this.nearStarGroup.rotation.y -= 0.00014;
        }
        if (!this.globeDragging && !this.isPlaying && !this.fastMode && !this.reducedMotion) {
          this.earthGroup.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), 0.0015);
        }
        if (this.cloudMesh) this.cloudMesh.rotation.y += 0.0005;
        if (this.beaconRing) {
          const s = 1 + (Math.sin(time * 5.2) * 0.5 + 0.5) * 0.5;
          this.beaconRing.scale.set(s, s, 1);
        }
      } else {
        if (this.outerRingMesh && !this.reducedMotion) {
          const pulse = 1 + (Math.sin(time * 3.8) * 0.5 + 0.5) * 0.65;
          this.outerRingMesh.scale.set(pulse, pulse, 1);
          (this.outerRingMesh.material as THREE.MeshBasicMaterial).opacity =
            0.78 - ((pulse - 1) / 0.65) * 0.55;
        }
        this.terrainControls.update();
      }

      this.composer.render();
    };
    tick();
  }

  public destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    this.masterTl?.kill();
    (this as unknown as { _cleanupEvents?: () => void })._cleanupEvents?.();
    this.terrainControls.dispose();
    this.envTex?.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
