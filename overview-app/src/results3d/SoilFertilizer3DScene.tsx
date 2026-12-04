import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getSoilPalette } from './cropScoring';
import { AtmosphericSpores, EmeraldFloorGrid, TextSprite3D } from './scenePrimitives';

export type SoilFocusMode = 'tour' | 'soil' | 'npk' | 'fertilizer';

export interface SoilFertilizer3DData {
  lat: number;
  lon: number;
  soilType: string;
  soilPh: number;
  soilN: number;
  soilP: number;
  soilK: number;
  sandPct: number;
  clayPct: number;
  orgCarbon: number;
  soilGridsClass: string;
  acres: number;
  targetCrop: string;
  ureaBags: number;
  dapBags: number;
  mopBags: number;
  fymTons: number;
  dropSeq: number;
}

export interface SoilFertilizer3DSceneProps {
  data: SoilFertilizer3DData;
  focusMode: SoilFocusMode;
  reducedMotion: boolean;
}

function createBagLabelTexture(title: string, subtitle: string, bgHex: string, accentHex: string, textHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 320);

    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 256, 46);
    ctx.fillRect(0, 274, 256, 46);

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 232, 296);

    ctx.fillStyle = textHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 54px Barlow, system-ui, sans-serif';
    ctx.fillText(title, 128, 140);

    ctx.font = '700 22px Barlow, system-ui, sans-serif';
    ctx.fillText(subtitle, 128, 198);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const RotatingSoilCutaway: React.FC<{
  soilType: string;
  reducedMotion: boolean;
}> = ({ soilType, reducedMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const scanBeamRef = useRef<THREE.Mesh>(null);
  const sproutsRef = useRef<THREE.Group>(null);

  const palette = useMemo(() => getSoilPalette(soilType), [soilType]);

  const sproutPositions: [number, number, number][] = useMemo(
    () => [
      [-0.85, 1.48, -0.55],
      [-0.35, 1.48, 0.45],
      [0.15, 1.48, -0.35],
      [0.65, 1.48, 0.55],
      [0.85, 1.48, -0.65],
      [-0.55, 1.48, -0.1],
      [0.35, 1.48, 0.15],
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!reducedMotion && groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.42) * 0.28;
    }
    if (!reducedMotion && scanBeamRef.current) {
      scanBeamRef.current.position.z = Math.sin(t * 2.1) * 1.15;
    }
    if (!reducedMotion && sproutsRef.current) {
      sproutsRef.current.children.forEach((child, idx) => {
        child.rotation.z = Math.sin(t * 2.4 + idx) * 0.08;
      });
    }
  });

  const frontTitle = (soilType || 'Clay Loam').toUpperCase();

  return (
    <group position={[-2.9, 0.12, -0.5]} ref={groupRef}>
      {/* Four Horizon Layers */}
      {/* Layer 4 (Bottom Bedrock) */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.36, 2.55]} />
        <meshStandardMaterial color={palette.rock} roughness={0.92} />
      </mesh>
      {/* Layer 3 (Deep Mineral Clay) */}
      <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.36, 2.55]} />
        <meshStandardMaterial color={palette.subsoil} roughness={0.86} />
      </mesh>
      {/* Layer 2 (Subsoil Horizon) */}
      <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.4, 2.55]} />
        <meshStandardMaterial color="#513624" roughness={0.84} />
      </mesh>
      {/* Layer 1 (Topsoil Organic Surface) */}
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.58, 0.36, 2.58]} />
        <meshStandardMaterial color={palette.topsoil} roughness={0.78} />
      </mesh>

      {/* Subtle Green Soil Perimeter Plate */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.95, 2.08, 48]} />
        <meshBasicMaterial color="#4ade80" transparent opacity={0.45} />
      </mesh>

      {/* Small Green Sprouts */}
      <group ref={sproutsRef}>
        {sproutPositions.map((pos, idx) => (
          <group key={idx} position={pos}>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.018, 0.024, 0.28, 5]} />
              <meshStandardMaterial color="#4ade80" emissive="#16a34a" emissiveIntensity={0.25} />
            </mesh>
            <mesh position={[-0.07, 0.25, 0]} rotation={[0, 0, 0.55]}>
              <coneGeometry args={[0.045, 0.14, 4]} />
              <meshStandardMaterial color="#84cc16" emissive="#4ade80" emissiveIntensity={0.2} />
            </mesh>
            <mesh position={[0.07, 0.25, 0]} rotation={[0, 0, -0.55]}>
              <coneGeometry args={[0.045, 0.14, 4]} />
              <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={0.2} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Green Vision AI Laser Scan Beam sweeping across topsoil */}
      <mesh ref={scanBeamRef} position={[0, 1.54, 0]}>
        <boxGeometry args={[2.68, 0.06, 0.14]} />
        <meshBasicMaterial color="#4ade80" transparent opacity={0.78} />
      </mesh>

      {/* Front Etched Label */}
      <TextSprite3D
        text={frontTitle}
        position={[0, 0.74, 1.72]}
        scale={[1.85, 0.45, 1]}
        color="#ffffff"
        bg="rgba(6, 26, 16, 0.9)"
        borderColor="#4ade80"
        fontSize={34}
        fontWeight="800"
      />

      {/* Floating Glowing Soil Vision AI Tag */}
      <TextSprite3D
        text="📷 Soil Vision AI"
        position={[0, 2.45, 0]}
        scale={[2.65, 0.62, 1]}
        color="#ffffff"
        bg="rgba(11, 46, 26, 0.88)"
        borderColor="#a3e635"
        fontSize={38}
        fontWeight="800"
      />
    </group>
  );
};

const NpkTestTubesGroup: React.FC<{
  nVal: number;
  pVal: number;
  kVal: number;
  phVal: number;
  soilType: string;
  reducedMotion: boolean;
}> = ({ nVal, pVal, kVal, phVal, soilType, reducedMotion }) => {
  const tubes = useMemo(
    () => [
      { key: 'N', name: 'Nitrogen', val: nVal, max: 160, color: '#4ade80', x: -1.1 },
      { key: 'P', name: 'Phosphorus', val: pVal, max: 100, color: '#fde047', x: 0.0 },
      { key: 'K', name: 'Potassium', val: kVal, max: 140, color: '#f472b6', x: 1.1 },
    ],
    [nVal, pVal, kVal]
  );

  const liquidRefs = useRef<Array<THREE.Mesh | null>>([]);
  const startRef = useRef<number | null>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (startRef.current === null) startRef.current = t;
    const elapsed = t - startRef.current;

    tubes.forEach((tb, idx) => {
      const mesh = liquidRefs.current[idx];
      if (!mesh) return;
      const ratio = Math.min(0.95, Math.max(0.12, (Number(tb.val) || 0) / tb.max));
      const targetH = ratio * 2.35;
      if (reducedMotion) {
        mesh.scale.y = targetH;
      } else {
        const p = Math.min(1, Math.max(0.05, (elapsed - idx * 0.18) / 0.85));
        const eased = 1 - Math.pow(1 - p, 3);
        const ripple = 1 + Math.sin(t * 2.5 + idx) * 0.015;
        mesh.scale.y = Math.max(0.1, targetH * eased * ripple);
      }
    });
  });

  const liquidGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.28, 0.28, 1, 24);
    g.translate(0, 0.5, 0);
    return g;
  }, []);

  useEffect(() => () => liquidGeo.dispose(), [liquidGeo]);

  return (
    <group position={[3.1, 0.05, -1.1]}>
      <TextSprite3D
        text={`Soil Health Card (kg/ha) · pH ${phVal.toFixed(1)} · Identified: ${soilType || 'Clay Loam'}`}
        position={[0, 3.25, 0]}
        scale={[5.2, 0.58, 1]}
        color="#ffffff"
        bg="rgba(6, 26, 16, 0.85)"
        borderColor="#34d399"
        fontSize={30}
        fontWeight="700"
      />

      {tubes.map((tb, idx) => {
        const ratio = Math.min(0.95, Math.max(0.12, (Number(tb.val) || 0) / tb.max));
        const labelY = ratio * 2.35 + 0.5;
        return (
          <group key={tb.key} position={[tb.x, 0, 0]}>
            {/* Pedestal Base */}
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.42, 0.46, 0.16, 24]} />
              <meshStandardMaterial color="#0f291c" metalness={0.5} roughness={0.3} />
            </mesh>

            {/* Glowing Liquid Cylinder */}
            <mesh
              ref={(el) => {
                liquidRefs.current[idx] = el;
              }}
              geometry={liquidGeo}
              position={[0, 0.16, 0]}
            >
              <meshStandardMaterial
                color={tb.color}
                emissive={tb.color}
                emissiveIntensity={0.62}
                roughness={0.2}
                transparent
                opacity={0.88}
              />
            </mesh>

            {/* Outer Frosted Glass Cylinder */}
            <mesh position={[0, 1.46, 0]}>
              <cylinderGeometry args={[0.33, 0.33, 2.6, 28]} />
              <meshPhysicalMaterial
                color="#e2f8ec"
                transparent
                opacity={0.2}
                roughness={0.08}
                metalness={0.05}
                clearcoat={1}
              />
            </mesh>

            {/* Top Glass Rim */}
            <mesh position={[0, 2.76, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.33, 0.028, 10, 28]} />
              <meshStandardMaterial color="#bbf7d0" roughness={0.15} metalness={0.3} />
            </mesh>

            {/* Floating Value */}
            <TextSprite3D
              text={`${Math.round(tb.val)}`}
              position={[0, labelY, 0.4]}
              scale={[1.05, 0.45, 1]}
              color="#ffffff"
              fontSize={44}
              fontWeight="800"
            />
            <TextSprite3D
              text={tb.name}
              position={[0, -0.22, 0.55]}
              scale={[1.3, 0.4, 1]}
              color="#d1fae5"
              fontSize={30}
              fontWeight="700"
            />
          </group>
        );
      })}
    </group>
  );
};

const DroppingFertilizerBags: React.FC<{
  ureaBags: number;
  dapBags: number;
  mopBags: number;
  fymTons: number;
  acres: number;
  targetCrop: string;
  dropSeq: number;
  reducedMotion: boolean;
}> = ({ ureaBags, dapBags, mopBags, fymTons, acres, targetCrop, dropSeq, reducedMotion }) => {
  const bagRefs = useRef<Array<THREE.Group | null>>([]);
  const dropStartRef = useRef<number | null>(null);

  useEffect(() => {
    dropStartRef.current = null;
  }, [dropSeq]);

  const bagTextures = useMemo(() => {
    return [
      {
        id: 'UREA',
        bodyColor: '#e2e8f0',
        qty: `${ureaBags} bags`,
        x: -2.1,
        tex: createBagLabelTexture('UREA', 'FERTILIZER', '#f1f5f9', '#0f766e', '#0f172a'),
      },
      {
        id: 'DAP',
        bodyColor: '#059669',
        qty: `${dapBags} bags`,
        x: -0.7,
        tex: createBagLabelTexture('DAP', 'FERTILIZER', '#10b981', '#065f46', '#ffffff'),
      },
      {
        id: 'MOP',
        bodyColor: '#dc2626',
        qty: `${mopBags} bags`,
        x: 0.7,
        tex: createBagLabelTexture('MOP', 'FERTILIZER', '#ef4444', '#991b1b', '#ffffff'),
      },
      {
        id: 'FYM',
        bodyColor: '#8b6840',
        qty: `${fymTons} tons`,
        x: 2.1,
        tex: createBagLabelTexture('FYM', 'FERTILIZER', '#a17a4d', '#71512d', '#ffffff'),
      },
    ];
  }, [ureaBags, dapBags, mopBags, fymTons]);

  useEffect(() => {
    return () => bagTextures.forEach((b) => b.tex.dispose());
  }, [bagTextures]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (dropStartRef.current === null) dropStartRef.current = t;
    const elapsed = t - dropStartRef.current;

    bagTextures.forEach((_b, idx) => {
      const grp = bagRefs.current[idx];
      if (!grp) return;
      if (reducedMotion) {
        grp.position.y = 0.62;
        return;
      }
      const localT = Math.max(0, elapsed - idx * 0.14);
      const p = Math.min(1, localT / 0.85);
      // Simple bounce-out easing from y = 4.2 down to resting y = 0.62
      let bounce = 0;
      const n1 = 7.5625;
      const d1 = 2.75;
      if (p < 1 / d1) {
        bounce = n1 * p * p;
      } else if (p < 2 / d1) {
        const q = p - 1.5 / d1;
        bounce = n1 * q * q + 0.75;
      } else if (p < 2.5 / d1) {
        const q = p - 2.25 / d1;
        bounce = n1 * q * q + 0.9375;
      } else {
        const q = p - 2.625 / d1;
        bounce = n1 * q * q + 0.984375;
      }
      grp.position.y = 4.2 - 3.58 * bounce;
    });
  });

  return (
    <group position={[1.45, 0, 2.55]}>
      <TextSprite3D
        text={`INTERACTIVE FERTILIZER PLAN — ${acres.toFixed(1)} Acres · Target crop: ${targetCrop}`}
        position={[0, 1.62, 0.25]}
        scale={[4.75, 0.45, 1]}
        color="#a3e635"
        bg="rgba(6, 26, 16, 0.9)"
        borderColor="#4ade80"
        fontSize={28}
        fontWeight="800"
      />

      {bagTextures.map((b, idx) => (
        <group
          key={b.id}
          position={[b.x, 0.62, 0]}
          ref={(el) => {
            bagRefs.current[idx] = el;
          }}
        >
          {/* Rounded Pillow Fertilizer Bag */}
          <mesh castShadow receiveShadow scale={[1, 1.24, 0.52]}>
            <sphereGeometry args={[0.56, 20, 16]} />
            <meshStandardMaterial color={b.bodyColor} roughness={0.62} />
          </mesh>
          {/* Front Flat Label Plate for Razor-Sharp Text */}
          <mesh position={[0, 0.02, 0.31]}>
            <planeGeometry args={[0.76, 0.95]} />
            <meshBasicMaterial map={b.tex} />
          </mesh>
          <TextSprite3D
            text={b.qty}
            position={[0, -0.78, 0.38]}
            scale={[1.15, 0.38, 1]}
            color="#fde047"
            fontSize={30}
            fontWeight="800"
          />
        </group>
      ))}
    </group>
  );
};

const SoilCameraDirector: React.FC<{
  focusMode: SoilFocusMode;
  reducedMotion: boolean;
}> = ({ focusMode, reducedMotion }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const posVec = useMemo(() => new THREE.Vector3(), []);
  const lookVec = useMemo(() => new THREE.Vector3(), []);
  const userInteracting = useRef(false);
  const lastMode = useRef<SoilFocusMode | null>(null);
  const tourStart = useRef<number | null>(null);

  useEffect(() => {
    if (lastMode.current !== focusMode) {
      lastMode.current = focusMode;
      userInteracting.current = false;
      tourStart.current = null;
    }
  }, [focusMode]);

  useFrame(({ clock }, delta) => {
    if (userInteracting.current && focusMode !== 'tour') return;
    const t = clock.getElapsedTime();
    if (tourStart.current === null) tourStart.current = t;
    const elapsed = t - tourStart.current;

    let stage: 'soil' | 'npk' | 'fertilizer' = 'soil';
    if (focusMode === 'tour' && !reducedMotion) {
      const cycle = elapsed % 12;
      stage = cycle < 4.2 ? 'soil' : cycle < 8.2 ? 'npk' : 'fertilizer';
    } else if (focusMode === 'npk' || focusMode === 'fertilizer' || focusMode === 'soil') {
      stage = focusMode;
    }

    if (stage === 'soil') {
      posVec.set(-2.3, 3.0, 6.4);
      lookVec.set(-2.3, 1.15, -0.4);
    } else if (stage === 'npk') {
      posVec.set(3.05, 2.55, 3.6);
      lookVec.set(3.05, 1.5, -1.1);
    } else {
      posVec.set(1.45, 2.3, 7.8);
      lookVec.set(1.45, 0.9, 2.35);
    }

    const f = reducedMotion ? 1 : 1 - Math.exp(-delta * 2.5);
    camera.position.lerp(posVec, f);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(lookVec, f);
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={3.5}
      maxDistance={15}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2.08}
      onStart={() => {
        userInteracting.current = true;
      }}
    />
  );
};

export const SoilFertilizer3DScene: React.FC<SoilFertilizer3DSceneProps> = ({
  data,
  focusMode,
  reducedMotion,
}) => {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [-1.5, 3.1, 7.6], fov: 42, near: 0.1, far: 70 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', background: '#031109' }}
    >
      <color attach="background" args={['#031109']} />
      <fog attach="fog" args={['#031109', 12, 34]} />

      <ambientLight intensity={0.78} color="#dcfce7" />
      <directionalLight position={[6, 10, 8]} intensity={1.35} color="#ffffff" />
      <pointLight position={[-3, 4.5, 2]} intensity={1.15} color="#4ade80" />
      <pointLight position={[3, 4.5, 2]} intensity={1.0} color="#fde047" />

      <EmeraldFloorGrid width={32} depth={32} y={0} />
      <AtmosphericSpores count={140} reducedMotion={reducedMotion} />

      <RotatingSoilCutaway soilType={data.soilType} reducedMotion={reducedMotion} />

      <NpkTestTubesGroup
        nVal={data.soilN}
        pVal={data.soilP}
        kVal={data.soilK}
        phVal={data.soilPh}
        soilType={data.soilType}
        reducedMotion={reducedMotion}
      />

      <DroppingFertilizerBags
        ureaBags={data.ureaBags}
        dapBags={data.dapBags}
        mopBags={data.mopBags}
        fymTons={data.fymTons}
        acres={data.acres}
        targetCrop={data.targetCrop}
        dropSeq={data.dropSeq}
        reducedMotion={reducedMotion}
      />

      <SoilCameraDirector focusMode={focusMode} reducedMotion={reducedMotion} />
    </Canvas>
  );
};

export default SoilFertilizer3DScene;
