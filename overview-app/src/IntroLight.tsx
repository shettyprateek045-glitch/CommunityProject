/**
 * ============================================================================
 * IntroLight.tsx — Landing Hero WebGL Shader + Half-Res Bloom + GSAP Timeline
 * ============================================================================
 * Effect progression (~6.0s on first session visit, then eternal Silver Idle):
 *   1. 0.0 - 2.2s : Expanding circular cyan-white light rings (every 0.3s @ 300px/s)
 *   2. 1.2 - 3.4s : 8 swirling spiral light arms (5 on mobile), contracting back
 *   3. 3.0 - 4.8s : Brushed conic-gradient metallic SILVER shape grows + flash
 *   4. 4.8 - 6.0s : Settles to ~40% viewport height behind heading; UI reveals staggered
 *   5. 6.0s+      : Gentle float (+/-6px), 20s turn rotation, 3 silver orbit rings,
 *                   dust particles, and +/-10px mouse parallax.
 *
 * HOW TO CUSTOMIZE:
 *   - Shape : Change `INTRO_LIGHT_CONFIG.shape` to 'disc', 'sphere', or 'ring'.
 *   - Speed : Change `INTRO_LIGHT_CONFIG.durationScale` (<1 faster, >1 slower).
 *   - Colors: Edit `bgHex`, `coreColor`, `glowColor`, and `silverTint`.
 */

import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export type IntroShapeType = 'disc' | 'sphere' | 'ring';

export const INTRO_LIGHT_CONFIG = {
  /** Select silver hero geometry: 'disc' | 'sphere' | 'ring' */
  shape: 'disc' as IntroShapeType,
  /** Multiplier for 6.0s timeline pacing (1.0 = exact 6s, 0.7 = faster) */
  durationScale: 1.0,
  /** Background night-950 color */
  bgHex: '#05090A',
  /** Core highlight color */
  coreColor: '#ffffff',
  /** Bloom glow color during circular & swirling phases (lime-400) */
  glowColor: '#A3E635',
  /** Green-silver metallic multiplier tint [R, G, B] */
  silverTint: [0.78, 0.98, 0.42] as [number, number, number],
  /** Ring cadence count (emitted every 0.3s in 0.0-2.2s window) */
  ringCount: 7,
  /** Spiral arms count (8 desktop, reduced to 5 on <=768px mobile) */
  armCountDesktop: 8,
  armCountMobile: 5,
  /** Cap devicePixelRatio for high-FPS thermal efficiency */
  maxDpr: 2,
  /** sessionStorage flag so full intro plays once per session */
  sessionKey: 'agroprofit_intro_light_seen_v1',
};

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform vec2 uCenterPx;
  uniform float uTimelineTime;   // 0.0 -> 6.0s during intro, 6.0+ afterwards
  uniform float uClockTime;      // Continuous time for shimmer/orbit/reflection
  uniform float uArmCount;       // 8 desktop, 5 mobile
  uniform int uShapeType;        // 0 = disc, 1 = sphere, 2 = ring
  uniform vec2 uMouseOffsetPx;   // +/- 10px parallax
  uniform vec3 uCoreColor;
  uniform vec3 uGlowColor;
  uniform vec3 uSilverTint;

  #define PI 3.14159265359
  #define TAU 6.28318530718

  float shortestAngleDiff(float a, float b) {
    float d = mod(a - b + PI, TAU) - PI;
    return abs(d);
  }

  void main() {
    vec2 fragPx = vUv * uResolution;
    float floatY = (uTimelineTime >= 4.8)
      ? sin(uClockTime * 1.45) * 6.0 * smoothstep(4.8, 6.0, uTimelineTime)
      : 0.0;

    vec2 center = uCenterPx + uMouseOffsetPx + vec2(0.0, floatY);
    vec2 delta = fragPx - center;
    float d = length(delta);
    float theta = atan(delta.y, delta.x);
    float maxRadius = length(uResolution) * 0.72;

    vec3 col = vec3(0.0);

    // ------------------------------------------------------------------------
    // PHASE 1 (0.0 - 2.2s): Circular Light Rings @ 300 px/s every 0.3s
    // ------------------------------------------------------------------------
    if (uTimelineTime < 3.6) {
      float phaseFade = 1.0 - smoothstep(2.05, 3.25, uTimelineTime);
      for (int k = 0; k < 8; k++) {
        float emitTime = float(k) * 0.3;
        float age = uTimelineTime - emitTime;
        if (age > 0.0 && age < 2.2) {
          float r_k = age * 300.0;
          float width = mix(4.5, 11.0, clamp(age / 2.2, 0.0, 1.0));
          float ringCore = exp(-pow((d - r_k) / width, 2.0));
          float ringBloom = exp(-pow((d - r_k) / (width * 3.4), 2.0)) * 0.55;
          float fadeOut = (1.0 - smoothstep(0.35, 2.2, age));
          col += (uCoreColor * ringCore * 1.2 + uGlowColor * ringBloom * 1.15) * fadeOut * phaseFade;
        }
      }
    }

    // ------------------------------------------------------------------------
    // PHASE 2 (1.2 - 3.4s): Swirling Light Arms, then contract back & brighten
    // ------------------------------------------------------------------------
    if (uTimelineTime >= 1.1 && uTimelineTime <= 3.7) {
      float appear = smoothstep(1.2, 1.75, uTimelineTime);
      float contract = smoothstep(2.45, 3.4, uTimelineTime);
      float armFade = 1.0 - smoothstep(3.32, 3.65, uTimelineTime);
      float reach = mix(maxRadius * 0.78, 12.0, contract) * appear;
      float width = 5.0 + 0.025 * d;
      float count = max(1.0, uArmCount);

      for (int i = 0; i < 8; i++) {
        if (float(i) < count) {
          float a_i = (float(i) / count) * TAU;
          float targetAngle = a_i + 2.4 * log(1.0 + d / 70.0) + 1.8 * uTimelineTime;
          float angDiff = shortestAngleDiff(theta, targetAngle);
          float armIntensity = exp(-pow((angDiff * d) / width, 2.0));
          float shimmer = 0.7 + 0.3 * sin(d * 0.045 - uClockTime * 9.0 + float(i));
          float radialMask = (1.0 - smoothstep(reach * 0.65, max(16.0, reach), d)) * smoothstep(2.0, 14.0, d);
          float brighten = mix(1.0, 1.95, contract);
          vec3 armCol = mix(uGlowColor, uCoreColor, smoothstep(0.35, 0.95, armIntensity));
          col += armCol * armIntensity * radialMask * shimmer * brighten * appear * armFade * 1.15;
        }
      }

      // Bright condensing core pinch at end of swirl
      float pinch = exp(-pow(d / mix(36.0, 14.0, contract), 2.0)) * contract * armFade * 1.45;
      col += mix(uGlowColor, uCoreColor, 0.75) * pinch;
    }

    // Ensure ZERO cyan remains cleanly once silver dominates (t >= 3.4s)
    float cyanSuppress = 1.0 - smoothstep(3.15, 3.65, uTimelineTime);
    col *= cyanSuppress;

    // ------------------------------------------------------------------------
    // PHASE 3, 4 & IDLE (3.0s+): Polished Brushed Conic Metallic Silver Shape
    // ------------------------------------------------------------------------
    if (uTimelineTime >= 2.95) {
      float growP = smoothstep(3.0, 4.55, uTimelineTime);
      float settleP = smoothstep(4.8, 6.0, uTimelineTime);

      float fullGrowRadius = min(uResolution.x, uResolution.y) * 0.36;
      float settledRadius = uResolution.y * 0.20; // Diameter ~40% viewport height
      float radius = mix(10.0, fullGrowRadius, growP);
      radius = mix(radius, settledRadius, settleP);

      // Slow idle rotation (~20s per turn = TAU / 20 rad/s)
      float rotTheta = theta + (uClockTime * (TAU / 20.0));

      // Exact brushed conic-gradient silver equation
      float v = 0.70 + 0.22 * sin(2.0 * rotTheta + 0.9) + 0.08 * sin(7.0 * rotTheta - 0.8 * uClockTime);
      // Subtle slow moving sheen highlight
      float sweepWave = 0.14 * exp(-pow(sin(rotTheta - uClockTime * 0.55), 2.0) / 0.18);
      vec3 silverCol = (v + sweepWave) * uSilverTint;

      float shapeMask = 0.0;
      float rimGlow = 0.0;

      if (uShapeType == 1) {
        // Sphere shading (radial spherical normal + brushed specular highlights)
        float normR = clamp(d / max(1.0, radius), 0.0, 1.0);
        float zN = sqrt(max(0.0, 1.0 - normR * normR));
        float keyLight = clamp(dot(normalize(vec3(delta / max(1.0, radius), zN)), normalize(vec3(-0.35, 0.45, 0.82))), 0.0, 1.0);
        silverCol *= (0.48 + 0.65 * keyLight);
        shapeMask = 1.0 - smoothstep(radius - 1.5, radius + 1.5, d);
        rimGlow = exp(-pow((d - radius) / 5.0, 2.0)) * (1.2 - 0.65 * settleP);
      } else if (uShapeType == 2) {
        // Brushed Metallic Ring
        float innerR = radius * 0.62;
        shapeMask = (1.0 - smoothstep(radius - 1.5, radius + 1.5, d)) * smoothstep(innerR - 1.5, innerR + 1.5, d);
        rimGlow = (exp(-pow((d - radius) / 4.5, 2.0)) + exp(-pow((d - innerR) / 4.0, 2.0))) * 0.9;
      } else {
        // Default: Brushed Conic Metallic Silver Disc
        shapeMask = 1.0 - smoothstep(radius - 1.5, radius + 1.5, d);
        float edgeBand = exp(-pow((d - radius) / 5.5, 2.0));
        float innerBevel = 0.86 + 0.14 * smoothstep(radius * 0.82, radius, d);
        silverCol *= innerBevel;
        rimGlow = edgeBand * mix(1.45, 0.52, settleP);
      }

      float appearAlpha = smoothstep(2.98, 3.25, uTimelineTime);
      col = mix(col, silverCol * appearAlpha, shapeMask * appearAlpha);
      col += vec3(0.95, 0.97, 1.0) * rimGlow * appearAlpha;

      // Soft cool-white flash at completion of silver expansion (~4.55 - 4.85s)
      float flashWindow = exp(-pow((uTimelineTime - 4.66) / 0.12, 2.0)) * 0.72;
      col += vec3(0.95, 0.97, 1.0) * flashWindow;
    }

    // Output opaque over #030a14 navy backdrop in canvas buffer so alpha compositing stays clean
    vec3 finalRgb = clamp(col, 0.0, 1.5);
    float luminance = max(finalRgb.r, max(finalRgb.g, finalRgb.b));
    gl_FragColor = vec4(finalRgb, clamp(luminance * 1.15, 0.0, 1.0));
  }
`;

export interface IntroLightHandle {
  skipToIdle: () => void;
  replay: () => void;
}

interface IntroLightProps {
  onPhaseChange?: (settled: boolean) => void;
  onSettledStaggerTrigger?: () => void;
}

export const IntroLight = React.forwardRef<IntroLightHandle, IntroLightProps>(
  ({ onPhaseChange, onSettledStaggerTrigger }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const tlRef = useRef<gsap.core.Timeline | null>(null);
    const stateRef = useRef({ timelineTime: 0 });
    const skippedRef = useRef(false);
    const staggerFiredRef = useRef(false);

    useImperativeHandle(ref, () => ({
      skipToIdle: () => {
        if (tlRef.current && !skippedRef.current) {
          skippedRef.current = true;
          tlRef.current.progress(1);
          if (!staggerFiredRef.current) {
            staggerFiredRef.current = true;
            onSettledStaggerTrigger?.();
          }
          onPhaseChange?.(true);
        }
      },
      replay: () => {
        try {
          sessionStorage.removeItem(INTRO_LIGHT_CONFIG.sessionKey);
        } catch {
          // ignore
        }
        skippedRef.current = false;
        staggerFiredRef.current = false;
        onPhaseChange?.(false);
        if (tlRef.current) {
          tlRef.current.restart(true);
        }
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      let alreadySeen = false;
      try {
        alreadySeen = sessionStorage.getItem(INTRO_LIGHT_CONFIG.sessionKey) === '1';
      } catch {
        alreadySeen = false;
      }

      const isMobile = typeof window !== 'undefined' ? window.innerWidth < 768 : false;
      const dpr = Math.min(window.devicePixelRatio || 1, INTRO_LIGHT_CONFIG.maxDpr);
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      renderer.setClearColor(new THREE.Color(INTRO_LIGHT_CONFIG.bgHex), 1);
      renderer.domElement.style.pointerEvents = 'none';
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(INTRO_LIGHT_CONFIG.bgHex);
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.z = 5;

      // Orthographic fullscreen shader scene overlaid before bloom
      const shaderScene = new THREE.Scene();
      const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const coreC = new THREE.Color(INTRO_LIGHT_CONFIG.coreColor);
      const glowC = new THREE.Color(INTRO_LIGHT_CONFIG.glowColor);
      const shapeMap: Record<IntroShapeType, number> = { disc: 0, sphere: 1, ring: 2 };

      const uniforms = {
        uResolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
        uCenterPx: { value: new THREE.Vector2(width * dpr * 0.5, height * dpr * 0.54) },
        uTimelineTime: { value: 0 },
        uClockTime: { value: 0 },
        uArmCount: {
          value: isMobile
            ? INTRO_LIGHT_CONFIG.armCountMobile
            : INTRO_LIGHT_CONFIG.armCountDesktop,
        },
        uShapeType: { value: shapeMap[INTRO_LIGHT_CONFIG.shape] ?? 0 },
        uMouseOffsetPx: { value: new THREE.Vector2(0, 0) },
        uCoreColor: { value: new THREE.Vector3(coreC.r, coreC.g, coreC.b) },
        uGlowColor: { value: new THREE.Vector3(glowC.r, glowC.g, glowC.b) },
        uSilverTint: {
          value: new THREE.Vector3(...INTRO_LIGHT_CONFIG.silverTint),
        },
      };

      const quadGeo = new THREE.PlaneGeometry(2, 2);
      const quadMat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const quadMesh = new THREE.Mesh(quadGeo, quadMat);
      shaderScene.add(quadMesh);

      // Faint Star/Dust Particle Field in #030a14 Backdrop
      const dustCount = isMobile ? 75 : 140;
      const dustPositions = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dustPositions[i * 3] = (Math.random() - 0.5) * 14;
        dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 8;
        dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 4;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
      const dustMat = new THREE.PointsMaterial({
        color: '#dbeafe',
        size: 0.032,
        transparent: true,
        opacity: 0.36,
      });
      const dustPoints = new THREE.Points(dustGeo, dustMat);
      scene.add(dustPoints);

      // 2-3 Thin Silver Orbit Rings during Idle Loop (skipped on mobile for GPU budget)
      const orbitRingsGroup = new THREE.Group();
      orbitRingsGroup.visible = false;
      const orbitMeshes: Array<{ mesh: THREE.Mesh; rx: number; ry: number; rz: number }> = [];
      if (!isMobile) {
        const ringSpecs = [
          { r: 1.48, tube: 0.008, tiltX: 1.15, tiltY: 0.35, speed: 0.34 },
          { r: 1.72, tube: 0.006, tiltX: -0.95, tiltY: 0.65, speed: -0.24 },
          { r: 1.96, tube: 0.005, tiltX: 0.68, tiltY: -0.82, speed: 0.18 },
        ];
        for (const sp of ringSpecs) {
          const g = new THREE.TorusGeometry(sp.r, sp.tube, 8, 96);
          const m = new THREE.MeshBasicMaterial({
            color: '#e2e8f0',
            transparent: true,
            opacity: 0.38,
          });
          const mesh = new THREE.Mesh(g, m);
          mesh.rotation.set(sp.tiltX, sp.tiltY, 0);
          orbitRingsGroup.add(mesh);
          orbitMeshes.push({ mesh, rx: sp.speed * 0.25, ry: sp.speed, rz: sp.speed * 0.4 });
        }
      }
      scene.add(orbitRingsGroup);

      // Half-resolution UnrealBloomPass for clean cyan/silver bloom
      const composer = new EffectComposer(renderer);
      const basePass = new RenderPass(scene, camera);
      const shaderPass = new RenderPass(shaderScene, orthoCam);
      shaderPass.clear = false;
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.58,
        0.52,
        0.72
      );
      composer.addPass(basePass);
      composer.addPass(shaderPass);
      composer.addPass(bloomPass);

      // Master 6.0s GSAP Intro Timeline
      const finishIntro = () => {
        try {
          sessionStorage.setItem(INTRO_LIGHT_CONFIG.sessionKey, '1');
        } catch {
          // ignore
        }
        orbitRingsGroup.visible = !isMobile;
        if (!staggerFiredRef.current) {
          staggerFiredRef.current = true;
          onSettledStaggerTrigger?.();
        }
        onPhaseChange?.(true);
      };

      const tl = gsap.timeline({
        paused: reducedMotion || alreadySeen,
        onUpdate: () => {
          const t = stateRef.current.timelineTime;
          uniforms.uTimelineTime.value = t;
          if (t >= 4.8 && !staggerFiredRef.current) {
            staggerFiredRef.current = true;
            onSettledStaggerTrigger?.();
          }
          if (t >= 5.2 && !isMobile) {
            orbitRingsGroup.visible = true;
          }
        },
        onComplete: finishIntro,
      });

      tl.to(stateRef.current, {
        timelineTime: 6.0,
        duration: 6.0 * INTRO_LIGHT_CONFIG.durationScale,
        ease: 'none',
      });
      tlRef.current = tl;

      if (reducedMotion || alreadySeen) {
        stateRef.current.timelineTime = 6.0;
        uniforms.uTimelineTime.value = 6.0;
        skippedRef.current = true;
        finishIntro();
      } else {
        tl.play(0);
      }

      // Skip interaction: click, Esc, or scroll jumps straight to idle
      const handleSkip = () => {
        if (!skippedRef.current && tlRef.current && tlRef.current.progress() < 1) {
          skippedRef.current = true;
          tlRef.current.progress(1);
        }
      };
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') handleSkip();
      };
      window.addEventListener('click', handleSkip, { passive: true });
      window.addEventListener('scroll', handleSkip, { passive: true });
      window.addEventListener('keydown', handleKeyDown);

      // Subtle mouse parallax (+/- 10px max)
      const targetMouse = { x: 0, y: 0 };
      const curMouse = { x: 0, y: 0 };
      const handleMouseMove = (e: MouseEvent) => {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        targetMouse.x = Math.max(-10, Math.min(10, nx * 10)) * dpr;
        targetMouse.y = Math.max(-10, Math.min(10, -ny * 10)) * dpr;
      };
      window.addEventListener('mousemove', handleMouseMove, { passive: true });

      // Pause loop when tab is hidden or hero scrolled off-screen
      let isTabHidden = document.hidden;
      let isInViewport = true;
      const handleVisChange = () => {
        isTabHidden = document.hidden;
      };
      document.addEventListener('visibilitychange', handleVisChange);

      const io = new IntersectionObserver(
        (entries) => {
          isInViewport = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.02 }
      );
      io.observe(container);

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const nextDpr = Math.min(window.devicePixelRatio || 1, INTRO_LIGHT_CONFIG.maxDpr);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(nextDpr);
        renderer.setSize(w, h);
        composer.setSize(w, h);
        bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
        uniforms.uResolution.value.set(w * nextDpr, h * nextDpr);
        uniforms.uCenterPx.value.set(w * nextDpr * 0.5, h * nextDpr * 0.54);
        uniforms.uArmCount.value =
          w < 768 ? INTRO_LIGHT_CONFIG.armCountMobile : INTRO_LIGHT_CONFIG.armCountDesktop;
      };
      window.addEventListener('resize', handleResize);

      let rafId = 0;
      const startMs = performance.now();

      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (isTabHidden || !isInViewport) return;

        const nowSec = (performance.now() - startMs) * 0.001;
        if (!reducedMotion) {
          uniforms.uClockTime.value = nowSec;
          curMouse.x += (targetMouse.x - curMouse.x) * 0.07;
          curMouse.y += (targetMouse.y - curMouse.y) * 0.07;
          uniforms.uMouseOffsetPx.value.set(curMouse.x, curMouse.y);
          dustPoints.rotation.y = nowSec * 0.015;
          for (const om of orbitMeshes) {
            om.mesh.rotation.x += om.rx * 0.012;
            om.mesh.rotation.y += om.ry * 0.012;
          }
          orbitRingsGroup.position.x = (curMouse.x / Math.max(1, dpr)) * 0.005;
          orbitRingsGroup.position.y =
            Math.sin(nowSec * 1.45) * 0.03 + (curMouse.y / Math.max(1, dpr)) * 0.005;
        }

        composer.render();
      };
      animate();

      return () => {
        cancelAnimationFrame(rafId);
        tl.kill();
        io.disconnect();
        document.removeEventListener('visibilitychange', handleVisChange);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('click', handleSkip);
        window.removeEventListener('scroll', handleSkip);
        window.removeEventListener('keydown', handleKeyDown);
        quadGeo.dispose();
        quadMat.dispose();
        dustGeo.dispose();
        dustMat.dispose();
        orbitMeshes.forEach((o) => {
          o.mesh.geometry.dispose();
          (o.mesh.material as THREE.Material).dispose();
        });
        composer.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [onPhaseChange, onSettledStaggerTrigger]);

    return (
      <div
        ref={containerRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
        style={{ background: INTRO_LIGHT_CONFIG.bgHex }}
      />
    );
  }
);

export default IntroLight;
