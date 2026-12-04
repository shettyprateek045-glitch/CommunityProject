import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AtmosphericSpores, TextSprite3D } from './scenePrimitives';

export type FarmCameraFocus = 'aerial' | 'plot' | 'budget';

export interface FarmProfile3DData {
  landAcres: number;
  budgetInr: number;
  irrigation: string;
  season: string;
}

export interface FarmProfile3DSceneProps {
  data: FarmProfile3DData;
  focus: FarmCameraFocus;
  reducedMotion: boolean;
}

const SEASON_CONFIG: Record<string, { label: string; months: string[]; indices: number[] }> = {
  Kharif: { label: 'KHARIF — Monsoon · Jun – Oct', months: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct'], indices: [5, 6, 7, 8, 9] },
  Rabi: { label: 'RABI — Winter · Nov – Feb', months: ['Nov', 'Dec', 'Jan', 'Feb'], indices: [10, 11, 0, 1] },
  Zaid: { label: 'ZAID — Summer · Mar – May', months: ['Mar', 'Apr', 'May'], indices: [2, 3, 4] },
};

const ALL_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatIrrigationTitle(irr: string): string {
  const s = (irr || 'drip').toLowerCase();
  if (s.includes('canal')) return 'Canal';
  if (s.includes('sprinkler')) return 'Sprinkler';
  if (s.includes('borewell')) return 'Borewell';
  if (s.includes('rainfed')) return 'Rainfed';
  return 'Drip';
}

const RollingEmeraldHills: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(54, 46, 64, 48);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // Keep center parcel zone flat so the farm plot and canal rest cleanly
      const distCenter = Math.hypot((x + 0.5) * 0.65, z * 0.85);
      const blend = Math.min(1, Math.max(0, (distCenter - 4.4) / 5.2));
      const hills =
        Math.sin(x * 0.22) * 1.4 +
        Math.cos(z * 0.28 + 0.8) * 1.15 +
        Math.sin((x + z) * 0.14) * 0.9;
      pos.setY(i, (hills + 1.1) * blend - 0.08);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial color="#0b351d" roughness={0.92} metalness={0.04} />
    </mesh>
  );
};

const FarmParcelAndCropRows: React.FC<{
  landAcres: number;
  irrigation: string;
  reducedMotion: boolean;
}> = ({ landAcres, irrigation, reducedMotion }) => {
  const cropMeshRef = useRef<THREE.InstancedMesh>(null);
  const waterStreamRef = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const startRef = useRef<number | null>(null);

  const scaleFactor = useMemo(() => {
    const clamped = Math.min(12, Math.max(0.5, Number(landAcres) || 2));
    return 0.78 + (clamped / 12) * 0.36;
  }, [landAcres]);

  const width = 6.2 * scaleFactor;
  const depth = 4.4 * scaleFactor;

  const cropSpots = useMemo(() => {
    const cols = 13;
    const rows = 8;
    const arr: Array<{ x: number; z: number; idx: number }> = [];
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const x = -width * 0.43 + (c / (cols - 1)) * (width * 0.86);
        const z = -depth * 0.4 + (r / (rows - 1)) * (depth * 0.8);
        arr.push({ x, z, idx: c * rows + r });
      }
    }
    return arr;
  }, [width, depth]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (startRef.current === null) startRef.current = t;
    const elapsed = t - startRef.current;

    const mesh = cropMeshRef.current;
    if (mesh) {
      cropSpots.forEach((pt, i) => {
        const colDelay = (i % 13) * 0.045;
        const grow = reducedMotion ? 1 : Math.min(1, Math.max(0.05, (elapsed - colDelay) / 0.75));
        const sway = reducedMotion ? 0 : Math.sin(t * 2.2 + pt.x * 1.4 + pt.z * 0.9) * 0.09;
        dummy.position.set(pt.x, 0.05, pt.z);
        dummy.rotation.set(sway * 0.5, 0, sway);
        dummy.scale.set(1, Math.max(0.05, grow), 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }

    if (waterStreamRef.current && !reducedMotion) {
      waterStreamRef.current.position.z = Math.sin(t * 2.4) * 0.14;
    }
  });

  const irrLabel = formatIrrigationTitle(irrigation);
  const irrColor = irrLabel === 'Rainfed' ? '#60a5fa' : '#38bdf8';

  return (
    <group position={[-1.4, 0, 0.3]}>
      {/* Soil Farm Plot Bed */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[width, 0.08, depth]} />
        <meshStandardMaterial color="#4a311f" roughness={0.88} />
      </mesh>

      {/* Glowing Gold Perimeter Fence Rails */}
      {[
        { pos: [0, 0.24, depth / 2] as [number, number, number], args: [width + 0.08, 0.05, 0.05] as [number, number, number] },
        { pos: [0, 0.24, -depth / 2] as [number, number, number], args: [width + 0.08, 0.05, 0.05] as [number, number, number] },
        { pos: [width / 2, 0.24, 0] as [number, number, number], args: [0.05, 0.05, depth + 0.08] as [number, number, number] },
        { pos: [-width / 2, 0.24, 0] as [number, number, number], args: [0.05, 0.05, depth + 0.08] as [number, number, number] },
      ].map((rail, i) => (
        <mesh key={i} position={rail.pos}>
          <boxGeometry args={rail.args} />
          <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.65} />
        </mesh>
      ))}

      {/* Corner Fence Posts */}
      {[
        [-width / 2, 0.22, -depth / 2],
        [width / 2, 0.22, -depth / 2],
        [-width / 2, 0.22, depth / 2],
        [width / 2, 0.22, depth / 2],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]}>
          <cylinderGeometry args={[0.065, 0.075, 0.5, 8]} />
          <meshStandardMaterial color="#facc15" emissive="#ca8a04" emissiveIntensity={0.35} />
        </mesh>
      ))}

      {/* Front Land Size Label */}
      <TextSprite3D
        text={`◀ ${landAcres} Acres ▶`}
        position={[0, 0.14, depth / 2 + 0.65]}
        scale={[2.6, 0.56, 1]}
        color="#ffffff"
        fontSize={38}
        fontWeight="800"
      />

      {/* Instanced Swaying Crop Rows */}
      <instancedMesh ref={cropMeshRef} args={[undefined, undefined, cropSpots.length]}>
        <coneGeometry args={[0.11, 0.52, 5]} />
        <meshStandardMaterial color="#22c55e" emissive="#15803d" emissiveIntensity={0.22} roughness={0.65} />
      </instancedMesh>

      {/* Left Edge Stone Irrigation Canal & Flowing Glow Water */}
      <group position={[-width / 2 - 0.85, 0, 0]}>
        <mesh position={[-0.48, 0.14, 0]}>
          <boxGeometry args={[0.16, 0.34, depth + 1.0]} />
          <meshStandardMaterial color="#475569" roughness={0.9} />
        </mesh>
        <mesh position={[0.48, 0.14, 0]}>
          <boxGeometry args={[0.16, 0.34, depth + 1.0]} />
          <meshStandardMaterial color="#475569" roughness={0.9} />
        </mesh>
        <mesh ref={waterStreamRef} position={[0, 0.12, 0]}>
          <boxGeometry args={[0.78, 0.14, depth + 0.9]} />
          <meshPhysicalMaterial
            color={irrColor}
            emissive="#0284c7"
            emissiveIntensity={0.55}
            roughness={0.12}
            clearcoat={1}
          />
        </mesh>
        <TextSprite3D
          text={`💧 ${irrLabel}`}
          position={[0, 0.72, -depth * 0.25]}
          scale={[1.85, 0.48, 1]}
          color="#bae6fd"
          bg="rgba(6, 26, 40, 0.85)"
          borderColor="#38bdf8"
          fontSize={34}
          fontWeight="800"
        />
      </group>
    </group>
  );
};

const GoldCoinBudgetStack: React.FC<{
  budgetInr: number;
  reducedMotion: boolean;
}> = ({ budgetInr, reducedMotion }) => {
  const coinCount = useMemo(() => {
    const normalized = Math.min(28, Math.max(6, Math.round((Number(budgetInr) || 65000) / 8000)));
    return normalized;
  }, [budgetInr]);

  const coinsRef = useRef<Array<THREE.Group | null>>([]);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
  }, [coinCount]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (startRef.current === null) startRef.current = t;
    const elapsed = t - startRef.current;

    for (let i = 0; i < coinCount; i++) {
      const grp = coinsRef.current[i];
      if (!grp) continue;
      const targetY = 0.08 + i * 0.14;
      if (reducedMotion) {
        grp.position.y = targetY;
      } else {
        const p = Math.min(1, Math.max(0, (elapsed - i * 0.04) / 0.35));
        const eased = 1 - Math.pow(1 - p, 3);
        grp.position.y = targetY + (1 - eased) * 1.9;
        grp.rotation.y = t * 0.45 + i * 0.1;
      }
    }
  });

  const formattedBudget = `₹${Math.round(Number(budgetInr) || 0).toLocaleString('en-IN')}`;
  const topY = 0.2 + coinCount * 0.14;

  return (
    <group position={[4.15, 0, 0.1]}>
      {Array.from({ length: coinCount }, (_, i) => (
        <group
          key={i}
          ref={(el) => {
            coinsRef.current[i] = el;
          }}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.72, 0.72, 0.11, 28]} />
            <meshStandardMaterial color="#facc15" emissive="#ca8a04" emissiveIntensity={0.28} metalness={0.78} roughness={0.22} />
          </mesh>
        </group>
      ))}

      <TextSprite3D
        text={formattedBudget}
        position={[0, topY + 0.55, 0.2]}
        scale={[3.2, 0.78, 1]}
        color="#ffffff"
        fontSize={52}
        fontWeight="900"
      />
      <TextSprite3D
        text="CULTIVATION BUDGET"
        position={[0, topY + 0.12, 0.2]}
        scale={[2.6, 0.4, 1]}
        color="#fde047"
        fontSize={28}
        fontWeight="800"
      />
    </group>
  );
};

const SeasonDial3D: React.FC<{
  season: string;
  budgetInr: number;
  reducedMotion: boolean;
}> = ({ season, budgetInr, reducedMotion }) => {
  const dialRef = useRef<THREE.Group>(null);
  const key = season in SEASON_CONFIG ? season : 'Rabi';
  const cfg = SEASON_CONFIG[key];
  const coinTopY = 0.2 + Math.min(28, Math.max(6, Math.round((Number(budgetInr) || 65000) / 8000))) * 0.14;

  useFrame(({ clock }) => {
    if (!reducedMotion && dialRef.current) {
      dialRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.55) * 0.04;
    }
  });

  return (
    <group position={[4.15, Math.max(3.6, coinTopY + 1.95), -0.4]}>
      <group ref={dialRef}>
        <mesh>
          <torusGeometry args={[1.15, 0.09, 12, 48]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.3} />
        </mesh>

        {ALL_MONTHS.map((m, idx) => {
          const angle = Math.PI / 2 - (idx / 12) * Math.PI * 2;
          const active = cfg.indices.includes(idx);
          const x = Math.cos(angle) * 1.15;
          const y = Math.sin(angle) * 1.15;
          return (
            <group key={m} position={[x, y, 0]}>
              <mesh>
                <sphereGeometry args={[active ? 0.15 : 0.08, 12, 12]} />
                <meshStandardMaterial
                  color={active ? '#38bdf8' : '#475569'}
                  emissive={active ? '#0ea5e9' : '#000000'}
                  emissiveIntensity={active ? 1.1 : 0}
                />
              </mesh>
              <TextSprite3D
                text={m}
                position={[Math.cos(angle) * 0.34, Math.sin(angle) * 0.34, 0.08]}
                scale={[0.72, 0.3, 1]}
                color={active ? '#bae6fd' : '#94a3b8'}
                fontSize={28}
                fontWeight={active ? '800' : '600'}
              />
            </group>
          );
        })}
      </group>

      <TextSprite3D
        text={cfg.label.split(' — ')[0]}
        position={[0, 0.14, 0.18]}
        scale={[1.7, 0.52, 1]}
        color="#ffffff"
        fontSize={44}
        fontWeight="900"
      />
      <TextSprite3D
        text={cfg.label.split(' — ')[1] || ''}
        position={[0, -0.22, 0.18]}
        scale={[1.8, 0.34, 1]}
        color="#7dd3fc"
        fontSize={24}
        fontWeight="700"
      />
    </group>
  );
};

const FarmCameraRig: React.FC<{
  focus: FarmCameraFocus;
  reducedMotion: boolean;
}> = ({ focus, reducedMotion }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const posVec = useMemo(() => new THREE.Vector3(), []);
  const lookVec = useMemo(() => new THREE.Vector3(), []);
  const interacting = useRef(false);
  const lastFocus = useRef<FarmCameraFocus | null>(null);

  useEffect(() => {
    if (lastFocus.current !== focus) {
      lastFocus.current = focus;
      interacting.current = false;
    }
  }, [focus]);

  useFrame(({ clock }, delta) => {
    if (interacting.current) return;
    const t = clock.getElapsedTime();
    if (focus === 'aerial') {
      const sweep = reducedMotion ? 0 : Math.sin(t * 0.35) * 1.4;
      posVec.set(-1.2 + sweep, 5.2, 10.6);
      lookVec.set(0.6, 1.45, 0);
    } else if (focus === 'plot') {
      posVec.set(-2.5, 4.1, 7.2);
      lookVec.set(-1.6, 0.4, 0.2);
    } else {
      posVec.set(3.2, 4.3, 7.6);
      lookVec.set(3.8, 2.3, 0);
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
      minDistance={5}
      maxDistance={18}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2.1}
      onStart={() => {
        interacting.current = true;
      }}
    />
  );
};

export const FarmProfile3DScene: React.FC<FarmProfile3DSceneProps> = ({
  data,
  focus,
  reducedMotion,
}) => {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [-1.4, 5.4, 10.8], fov: 44, near: 0.1, far: 90 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', background: '#031109' }}
    >
      <color attach="background" args={['#031109']} />
      <fog attach="fog" args={['#031109', 15, 44]} />

      <ambientLight intensity={0.75} color="#dcfce7" />
      <directionalLight position={[8, 12, 9]} intensity={1.35} color="#ffffff" />
      <pointLight position={[-4, 5, 4]} intensity={1.0} color="#4ade80" />
      <pointLight position={[5, 6, 4]} intensity={1.1} color="#facc15" />

      <RollingEmeraldHills />
      <AtmosphericSpores count={150} reducedMotion={reducedMotion} />

      <FarmParcelAndCropRows
        landAcres={data.landAcres}
        irrigation={data.irrigation}
        reducedMotion={reducedMotion}
      />

      <GoldCoinBudgetStack budgetInr={data.budgetInr} reducedMotion={reducedMotion} />
      <SeasonDial3D season={data.season} budgetInr={data.budgetInr} reducedMotion={reducedMotion} />

      <FarmCameraRig focus={focus} reducedMotion={reducedMotion} />
    </Canvas>
  );
};

export default FarmProfile3DScene;
