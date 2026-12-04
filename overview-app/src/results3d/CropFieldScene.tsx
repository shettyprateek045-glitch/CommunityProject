import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getSoilPalette, SupportedCropId } from './cropScoring';

interface CropFieldSceneProps {
  cropId: SupportedCropId;
  soilType: string | null;
  rainfallMm: number | null;
  temperatureC: number | null;
  reducedMotion: boolean;
}

function paintGeo(geo: THREE.BufferGeometry, hexColor: string): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  nonIndexed.deleteAttribute('uv');
  nonIndexed.computeVertexNormals();
  const count = nonIndexed.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const c = new THREE.Color(hexColor);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return nonIndexed;
}

function buildCropGeometry(cropId: SupportedCropId): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  if (cropId === 'rice') {
    // Clustered paddy shoots with lush blades and subtle grain tips
    const shoots = 6;
    for (let i = 0; i < shoots; i++) {
      const angle = (i / shoots) * Math.PI * 2;
      const g = new THREE.ConeGeometry(0.032, 0.42 + (i % 2) * 0.08, 4);
      g.translate(0, 0.21, 0);
      g.rotateZ(Math.cos(angle) * 0.24);
      g.rotateX(Math.sin(angle) * 0.24);
      g.translate(Math.cos(angle) * 0.04, 0, Math.sin(angle) * 0.04);
      parts.push(paintGeo(g, i % 3 === 0 ? '#84cc16' : '#22c55e'));
    }
    const tip = new THREE.ConeGeometry(0.025, 0.12, 4);
    tip.translate(0.03, 0.46, 0);
    tip.rotateZ(-0.35);
    parts.push(paintGeo(tip, '#bef264'));
  } else if (cropId === 'cotton') {
    // Woody stem + dense bushy green canopy + fluffy white cotton bolls
    const stem = new THREE.CylinderGeometry(0.022, 0.03, 0.24, 5);
    stem.translate(0, 0.12, 0);
    parts.push(paintGeo(stem, '#4d3b2b'));

    const bush1 = new THREE.DodecahedronGeometry(0.15, 0);
    bush1.translate(0, 0.26, 0);
    parts.push(paintGeo(bush1, '#16a34a'));

    const bush2 = new THREE.DodecahedronGeometry(0.11, 0);
    bush2.translate(0.07, 0.31, -0.04);
    parts.push(paintGeo(bush2, '#15803d'));

    const bollOffsets: [number, number, number][] = [
      [-0.08, 0.34, 0.08],
      [0.09, 0.36, 0.06],
      [0.01, 0.39, -0.07],
      [-0.05, 0.28, -0.09],
    ];
    for (const [bx, by, bz] of bollOffsets) {
      const boll = new THREE.IcosahedronGeometry(0.045, 0);
      boll.translate(bx, by, bz);
      parts.push(paintGeo(boll, '#f8fafc'));
    }
  } else if (cropId === 'wheat') {
    // Slender upright golden stalks + plump bearded wheat spikes
    const offsets = [
      [-0.04, 0.03],
      [0.04, -0.02],
      [0, -0.05],
      [0.02, 0.05],
    ];
    offsets.forEach(([ox, oz], idx) => {
      const stalk = new THREE.CylinderGeometry(0.014, 0.018, 0.42, 4);
      stalk.translate(ox, 0.21, oz);
      parts.push(paintGeo(stalk, '#84a942'));

      const ear = new THREE.CylinderGeometry(0.026, 0.016, 0.14, 5);
      ear.translate(ox, 0.46 + (idx % 2) * 0.03, oz);
      parts.push(paintGeo(ear, '#eab308'));
    });
  } else if (cropId === 'maize') {
    // Tall sturdy corn stalk + broad arching leaves + golden cob
    const stalk = new THREE.CylinderGeometry(0.024, 0.034, 0.62, 5);
    stalk.translate(0, 0.31, 0);
    parts.push(paintGeo(stalk, '#16a34a'));

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const leaf = new THREE.ConeGeometry(0.05, 0.26, 4);
      leaf.rotateZ(Math.PI * 0.35);
      leaf.rotateY(angle);
      leaf.translate(Math.cos(angle) * 0.09, 0.24 + i * 0.06, -Math.sin(angle) * 0.09);
      parts.push(paintGeo(leaf, '#22c55e'));
    }

    const cob = new THREE.CylinderGeometry(0.026, 0.022, 0.13, 5);
    cob.rotateZ(-0.28);
    cob.translate(0.055, 0.36, 0);
    parts.push(paintGeo(cob, '#facc15'));

    const tassel = new THREE.ConeGeometry(0.03, 0.10, 4);
    tassel.translate(0, 0.66, 0);
    parts.push(paintGeo(tassel, '#fde047'));
  } else if (cropId === 'ragi') {
    // Finger Millet: 3 clustered stalks topped with radiating reddish-amber finger ears
    const stemOffsets = [[-0.03, 0.02], [0.03, -0.02], [0, 0.04]];
    stemOffsets.forEach(([ox, oz], idx) => {
      const h = 0.44 + idx * 0.04;
      const stalk = new THREE.CylinderGeometry(0.015, 0.02, h, 4);
      stalk.translate(ox, h * 0.5, oz);
      parts.push(paintGeo(stalk, '#65a30d'));

      for (let f = 0; f < 4; f++) {
        const ang = (f / 4) * Math.PI * 2 + idx;
        const finger = new THREE.CylinderGeometry(0.012, 0.015, 0.09, 4);
        finger.rotateZ(0.45);
        finger.rotateY(ang);
        finger.translate(ox + Math.cos(ang) * 0.025, h + 0.02, oz - Math.sin(ang) * 0.025);
        parts.push(paintGeo(finger, '#b45309'));
      }
    });
  } else if (cropId === 'chickpea') {
    // Bushy legume stems + emerald foliage clusters + golden chick-pea pods
    const stem = new THREE.CylinderGeometry(0.016, 0.024, 0.22, 4);
    stem.translate(0, 0.11, 0);
    parts.push(paintGeo(stem, '#4d7c0f'));

    const crown = new THREE.DodecahedronGeometry(0.14, 0);
    crown.translate(0, 0.25, 0);
    parts.push(paintGeo(crown, '#22c55e'));

    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pod = new THREE.SphereGeometry(0.03, 5, 4);
      pod.scale(1.4, 0.85, 0.85);
      pod.translate(Math.cos(a) * 0.09, 0.22 + (p % 2) * 0.05, Math.sin(a) * 0.09);
      parts.push(paintGeo(pod, '#eab308'));
    }
  } else if (cropId === 'groundnut') {
    // Low spreading trifoliate foliage mound close to topsoil
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.SphereGeometry(0.075, 5, 4);
      leaf.scale(1.2, 0.5, 1.0);
      leaf.translate(Math.cos(a) * 0.075, 0.08 + (i % 2) * 0.03, Math.sin(a) * 0.075);
      parts.push(paintGeo(leaf, i % 2 === 0 ? '#16a34a' : '#4ade80'));
    }
    const centerShoot = new THREE.ConeGeometry(0.04, 0.12, 4);
    centerShoot.translate(0, 0.11, 0);
    parts.push(paintGeo(centerShoot, '#84cc16'));
  } else if (cropId === 'banana') {
    // Sturdy tropical pseudostem + 4 arched broad paddle leaves + golden bunch tip
    const stem = new THREE.CylinderGeometry(0.035, 0.05, 0.5, 6);
    stem.translate(0, 0.25, 0);
    parts.push(paintGeo(stem, '#4d7c0f'));

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const paddle = new THREE.BoxGeometry(0.28, 0.02, 0.11);
      paddle.rotateZ(-0.35);
      paddle.rotateY(a);
      paddle.translate(Math.cos(a) * 0.13, 0.50 + (i % 2) * 0.04, -Math.sin(a) * 0.13);
      parts.push(paintGeo(paddle, i % 2 === 0 ? '#22c55e' : '#16a34a'));
    }
    const bunch = new THREE.ConeGeometry(0.04, 0.11, 5);
    bunch.rotateX(Math.PI);
    bunch.translate(0.05, 0.41, 0);
    parts.push(paintGeo(bunch, '#facc15'));
  } else if (cropId === 'tomato') {
    // Staked leafy vegetable bush with glossy bright red tomato fruits
    const stake = new THREE.CylinderGeometry(0.012, 0.014, 0.48, 4);
    stake.translate(0, 0.24, 0);
    parts.push(paintGeo(stake, '#78350f'));

    const bush = new THREE.DodecahedronGeometry(0.15, 0);
    bush.translate(0, 0.26, 0);
    parts.push(paintGeo(bush, '#15803d'));

    const fruits: [number, number, number][] = [
      [-0.08, 0.27, 0.09],
      [0.09, 0.31, 0.06],
      [-0.04, 0.34, -0.09],
      [0.07, 0.21, -0.08],
    ];
    for (const [fx, fy, fz] of fruits) {
      const fruit = new THREE.IcosahedronGeometry(0.035, 0);
      fruit.translate(fx, fy, fz);
      parts.push(paintGeo(fruit, '#ef4444'));
    }
  } else {
    // Sugarcane: clusters of tall segmented stalks + top leafy plumes
    const caneOffsets = [
      [-0.04, -0.03],
      [0.05, 0.02],
      [-0.01, 0.05],
    ];
    caneOffsets.forEach(([cx, cz], idx) => {
      const h = 0.68 + idx * 0.06;
      const cane = new THREE.CylinderGeometry(0.026, 0.030, h, 5);
      cane.translate(cx, h * 0.5, cz);
      parts.push(paintGeo(cane, idx % 2 === 0 ? '#65a30d' : '#4d7c0f'));

      for (let b = 0; b < 3; b++) {
        const ang = b * 2.1 + idx;
        const plume = new THREE.ConeGeometry(0.035, 0.24, 4);
        plume.rotateZ(0.75);
        plume.rotateY(ang);
        plume.translate(cx + Math.cos(ang) * 0.08, h + 0.04, cz - Math.sin(ang) * 0.08);
        parts.push(paintGeo(plume, '#84cc16'));
      }
    });
  }

  return mergeGeometries(parts, false) || parts[0];
}

const GRID_SIDE = 9;
const INSTANCE_COUNT = GRID_SIDE * GRID_SIDE;

const CropGridInstanced: React.FC<{ cropId: SupportedCropId; reducedMotion: boolean }> = ({
  cropId,
  reducedMotion,
}) => {
  const [displayedCrop, setDisplayedCrop] = useState<SupportedCropId>(cropId);
  const animPhaseRef = useRef<'growing' | 'shrinking' | 'idle'>(reducedMotion ? 'idle' : 'growing');
  const phaseStartRef = useRef<number>(0);
  const pendingCropRef = useRef<SupportedCropId | null>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const geometry = useMemo(() => buildCropGeometry(displayedCrop), [displayedCrop]);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.62,
        metalness: 0.04,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  // Trigger smooth shrink -> swap -> staggered grow transition when user clicks a different crop
  useEffect(() => {
    if (cropId === displayedCrop) return;
    if (reducedMotion) {
      setDisplayedCrop(cropId);
      animPhaseRef.current = 'idle';
      return;
    }
    pendingCropRef.current = cropId;
    animPhaseRef.current = 'shrinking';
    phaseStartRef.current = performance.now();
  }, [cropId, displayedCrop, reducedMotion]);

  const gridMeta = useMemo(() => {
    const items: { x: number; z: number; stagger: number; swayPhase: number }[] = [];
    const span = 4.1;
    for (let r = 0; r < GRID_SIDE; r++) {
      for (let c = 0; c < GRID_SIDE; c++) {
        const x = -span / 2 + (c / (GRID_SIDE - 1)) * span;
        const z = -span / 2 + (r / (GRID_SIDE - 1)) * span;
        const stagger = ((r + c) / (2 * (GRID_SIDE - 1))) * 0.45 + ((r * 7 + c * 3) % 5) * 0.03;
        items.push({ x, z, stagger, swayPhase: r * 0.55 + c * 0.42 });
      }
    }
    return items;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const nowMs = performance.now();
    const t = state.clock.elapsedTime;

    if (phaseStartRef.current === 0) {
      phaseStartRef.current = nowMs;
    }

    let globalProgress = 1;
    const elapsedPhase = (nowMs - phaseStartRef.current) / 1000;

    if (!reducedMotion && animPhaseRef.current === 'shrinking') {
      const shrinkProg = Math.min(1, elapsedPhase / 0.28);
      globalProgress = 1 - shrinkProg;
      if (shrinkProg >= 1 && pendingCropRef.current) {
        const nextCrop = pendingCropRef.current;
        pendingCropRef.current = null;
        setDisplayedCrop(nextCrop);
        animPhaseRef.current = 'growing';
        phaseStartRef.current = nowMs;
      }
    } else if (!reducedMotion && animPhaseRef.current === 'growing') {
      if (elapsedPhase >= 1.2) {
        animPhaseRef.current = 'idle';
      }
    }

    for (let i = 0; i < INSTANCE_COUNT; i++) {
      const meta = gridMeta[i];
      let scaleY = 1;
      if (!reducedMotion) {
        if (animPhaseRef.current === 'shrinking') {
          scaleY = Math.max(0.001, globalProgress);
        } else if (animPhaseRef.current === 'growing') {
          const localT = Math.max(0, Math.min(1, (elapsedPhase - meta.stagger) / 0.55));
          // Smooth overshoot elastic settle
          scaleY = Math.max(0.001, 1 - Math.pow(1 - localT, 3));
        }
      }

      const swayZ = reducedMotion ? 0 : Math.sin(t * 2.1 + meta.swayPhase) * 0.055;
      const swayX = reducedMotion ? 0 : Math.cos(t * 1.6 + meta.swayPhase) * 0.03;

      dummy.position.set(meta.x, 0.06, meta.z);
      dummy.rotation.set(swayX, (i % 4) * 0.45, swayZ);
      dummy.scale.set(Math.max(0.001, scaleY), Math.max(0.001, scaleY), Math.max(0.001, scaleY));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geometry, material, INSTANCE_COUNT]} castShadow receiveShadow />;
};

const WeatherAtmosphere: React.FC<{
  rainfallMm: number;
  temperatureC: number;
  reducedMotion: boolean;
}> = ({ rainfallMm, temperatureC, reducedMotion }) => {
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const dropCount = useMemo(() => Math.min(260, Math.max(12, Math.round((rainfallMm / 1800) * 240))), [rainfallMm]);
  const cloudCount = useMemo(() => Math.min(6, Math.max(1, Math.round(rainfallMm / 340))), [rainfallMm]);

  const rainGeo = useMemo(() => new THREE.CylinderGeometry(0.012, 0.012, 0.28, 4), []);
  const rainMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: Math.min(0.65, 0.18 + (rainfallMm / 2000) * 0.48),
      }),
    [rainfallMm]
  );

  useEffect(() => () => { rainGeo.dispose(); rainMat.dispose(); }, [rainGeo, rainMat]);

  const drops = useMemo(
    () =>
      Array.from({ length: 260 }, (_, i) => ({
        x: (((i * 73) % 100) / 100 - 0.5) * 6.2,
        y: ((i * 37) % 100) / 20,
        z: (((i * 53) % 100) / 100 - 0.5) * 6.2,
        speed: 4.5 + (i % 5) * 0.65,
      })),
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    const mesh = rainRef.current;
    if (!mesh) return;
    for (let i = 0; i < dropCount; i++) {
      const d = drops[i];
      if (!reducedMotion) {
        d.y -= d.speed * Math.min(delta, 0.05);
        if (d.y < 0.08) d.y = 4.6;
      }
      dummy.position.set(d.x, d.y, d.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  // Sun warmth intensity scaled to real temperature (14°C -> cool, 34°C+ -> bright golden sun)
  const tempNorm = Math.max(0.15, Math.min(1, (temperatureC - 14) / 20));
  const sunScale = 0.45 + tempNorm * 0.65;
  const sunColor = tempNorm > 0.6 ? '#fde047' : '#fef08a';

  return (
    <group>
      {/* Sun Glow Overhead */}
      <group position={[-1.4, 4.3, -2.2]}>
        <mesh scale={sunScale}>
          <sphereGeometry args={[0.45, 20, 20]} />
          <meshBasicMaterial color={sunColor} />
        </mesh>
        <mesh scale={sunScale * 1.9}>
          <sphereGeometry args={[0.45, 20, 20]} />
          <meshBasicMaterial color={sunColor} transparent opacity={0.14 + tempNorm * 0.20} />
        </mesh>
        <pointLight color={sunColor} intensity={1.2 + tempNorm * 2.2} distance={14} />
      </group>

      {/* Low-poly Cloud Cluster scaled by rainfall */}
      {Array.from({ length: cloudCount }).map((_, idx) => {
        const cx = -1.8 + idx * 0.85;
        const cz = -0.9 + (idx % 2) * 1.1;
        return (
          <group key={idx} position={[cx, 3.6 + (idx % 2) * 0.25, cz]}>
            <mesh>
              <dodecahedronGeometry args={[0.38, 0]} />
              <meshStandardMaterial color="#cbd5e1" transparent opacity={0.45} roughness={0.95} />
            </mesh>
            <mesh position={[0.28, -0.05, 0.08]}>
              <dodecahedronGeometry args={[0.28, 0]} />
              <meshStandardMaterial color="#e2e8f0" transparent opacity={0.42} roughness={0.95} />
            </mesh>
          </group>
        );
      })}

      {/* Instanced Rainfall Streaks */}
      {rainfallMm > 250 && (
        <instancedMesh ref={rainRef} args={[rainGeo, rainMat, dropCount]} />
      )}
    </group>
  );
};

const CutawaySoilBlock: React.FC<{ soilType: string | null }> = ({ soilType }) => {
  const palette = useMemo(() => getSoilPalette(soilType), [soilType]);

  return (
    <group>
      {/* Topsoil layer matching detected soil type */}
      <mesh position={[0, -0.04, 0]} receiveShadow>
        <boxGeometry args={[4.8, 0.20, 4.8]} />
        <meshStandardMaterial color={palette.topsoil} roughness={0.94} metalness={0.02} />
      </mesh>
      {/* Subsoil layer */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[4.8, 0.22, 4.8]} />
        <meshStandardMaterial color={palette.subsoil} roughness={0.96} />
      </mesh>
      {/* Bedrock / rock layer */}
      <mesh position={[0, -0.45, 0]} receiveShadow>
        <boxGeometry args={[4.8, 0.18, 4.8]} />
        <meshStandardMaterial color={palette.rock} roughness={0.98} />
      </mesh>
      {/* Signature #A3E635 lime orbital perimeter ring on floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]}>
        <ringGeometry args={[3.95, 4.02, 72]} />
        <meshBasicMaterial color="#A3E635" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export const CropFieldScene: React.FC<CropFieldSceneProps> = ({
  cropId,
  soilType,
  rainfallMm,
  temperatureC,
  reducedMotion,
}) => {
  const rainVal = rainfallMm ?? 900;
  const tempVal = temperatureC ?? 26;

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [5.4, 3.8, 5.4], fov: 40, near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', background: 'radial-gradient(ellipse at 50% 25%, #07190e 0%, #020804 75%, #000000 100%)' }}
    >
      <ambientLight intensity={0.62} />
      <directionalLight position={[6, 9, 5]} intensity={1.35} color="#fff7ed" />
      <directionalLight position={[-5, 4, -4]} intensity={0.45} color="#a3e635" />

      <group position={[0, -0.15, 0]}>
        <CutawaySoilBlock soilType={soilType} />
        <CropGridInstanced cropId={cropId} reducedMotion={reducedMotion} />
        <WeatherAtmosphere rainfallMm={rainVal} temperatureC={tempVal} reducedMotion={reducedMotion} />
      </group>

      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.55}
        minDistance={4.8}
        maxDistance={12.5}
        maxPolarAngle={Math.PI * 0.47}
        target={[0, 0.15, 0]}
      />
    </Canvas>
  );
};
