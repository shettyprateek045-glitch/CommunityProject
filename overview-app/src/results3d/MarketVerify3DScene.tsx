import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AtmosphericSpores, EmeraldFloorGrid, TextSprite3D } from './scenePrimitives';

export interface Step7CropPriceDatum {
  name?: string;
  display_name: string;
  price_1m_ago_inr: number;
  current_price_inr: number;
  diff_inr: number;
  change_pct: number;
  direction: string;
}

export type MarketCameraFocus = 'all' | 'market' | 'ai';

export interface MarketVerify3DSceneProps {
  crop: Step7CropPriceDatum;
  mandiName: string;
  focus: MarketCameraFocus;
  reducedMotion: boolean;
}

const MandiPriceTowers: React.FC<{
  crop: Step7CropPriceDatum;
  mandiName: string;
  reducedMotion: boolean;
}> = ({ crop, mandiName, reducedMotion }) => {
  const tower1Ref = useRef<THREE.Mesh>(null);
  const tower2Ref = useRef<THREE.Mesh>(null);
  const coinsGroupRef = useRef<THREE.Group>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
  }, [crop.display_name, crop.current_price_inr]);

  const p1 = Number(crop.price_1m_ago_inr) || 5078;
  const p2 = Number(crop.current_price_inr) || 5367;
  const maxP = Math.max(p1, p2, 1000);
  const h1 = Math.max(1.15, (p1 / maxP) * 2.55);
  const h2 = Math.max(1.15, (p2 / maxP) * 2.85);
  const isUp = crop.direction !== 'down' && p2 >= p1;
  const diffStr = `${crop.diff_inr >= 0 ? '+' : ''}₹${Math.round(crop.diff_inr)}/qtl`;
  const pctBadge = `${isUp ? '📈 +' : '📉 '}${Number(crop.change_pct || 0).toFixed(1)}% (30d)`;

  const arcGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.15, h1 + 0.72, 0),
      new THREE.Vector3(0.0, Math.max(h1, h2) + 1.38, 0),
      new THREE.Vector3(1.15, h2 + 0.76, 0)
    );
    return new THREE.TubeGeometry(curve, 36, 0.052, 8, false);
  }, [h1, h2]);

  const unitTowerGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.92, 1, 0.92);
    g.translate(0, 0.5, 0);
    return g;
  }, []);

  useEffect(() => () => {
    arcGeo.dispose();
    unitTowerGeo.dispose();
  }, [arcGeo, unitTowerGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (startRef.current === null) startRef.current = t;
    const elapsed = t - startRef.current;

    if (tower1Ref.current) {
      const s1 = reducedMotion ? 1 : Math.min(1, Math.max(0.06, elapsed / 0.65));
      tower1Ref.current.scale.y = h1 * (1 - Math.pow(1 - s1, 3));
    }
    if (tower2Ref.current) {
      const s2 = reducedMotion ? 1 : Math.min(1, Math.max(0.06, (elapsed - 0.16) / 0.72));
      tower2Ref.current.scale.y = h2 * (1 - Math.pow(1 - s2, 3));
    }
    if (coinsGroupRef.current && !reducedMotion) {
      coinsGroupRef.current.rotation.y = t * 1.1;
    }
  });

  const coinAngles = [0, 1.05, 2.1, 3.15, 4.2, 5.25];
  const shortMandi = mandiName.length > 48 ? mandiName.slice(0, 48) + '...' : mandiName;

  return (
    <group position={[-2.5, 0, 0.2]}>
      {/* Pedestal Bases */}
      <mesh position={[-1.15, 0.06, 0]}>
        <cylinderGeometry args={[0.72, 0.78, 0.12, 28]} />
        <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[1.15, 0.06, 0]}>
        <cylinderGeometry args={[0.72, 0.78, 0.12, 28]} />
        <meshStandardMaterial color="#064e3b" metalness={0.5} roughness={0.35} />
      </mesh>

      {/* Tower 1: 1 Month Ago (Amber) */}
      <mesh ref={tower1Ref} position={[-1.15, 0.12, 0]} geometry={unitTowerGeo}>
        <meshPhysicalMaterial
          color="#f59e0b"
          emissive="#b45309"
          emissiveIntensity={0.28}
          roughness={0.22}
          clearcoat={0.75}
        />
      </mesh>

      {/* Tower 2: Current Day (Emerald / Rose) */}
      <mesh ref={tower2Ref} position={[1.15, 0.12, 0]} geometry={unitTowerGeo}>
        <meshPhysicalMaterial
          color={isUp ? '#22c55e' : '#f43f5e'}
          emissive={isUp ? '#15803d' : '#be123c'}
          emissiveIntensity={0.35}
          roughness={0.2}
          clearcoat={0.8}
        />
      </mesh>

      {/* Orbiting Gold Rupee Coins around Current Day Tower */}
      <group ref={coinsGroupRef} position={[1.15, h2 * 0.52 + 0.2, 0]}>
        {coinAngles.map((a, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(a) * 0.92, (idx % 3 - 1) * 0.42, Math.sin(a) * 0.92]}
            rotation={[Math.PI / 2, 0, a]}
          >
            <cylinderGeometry args={[0.16, 0.16, 0.045, 16]} />
            <meshStandardMaterial color="#facc15" emissive="#ca8a04" emissiveIntensity={0.38} metalness={0.82} roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Glowing Arcing Growth Arrow */}
      <mesh geometry={arcGeo}>
        <meshStandardMaterial
          color={isUp ? '#4ade80' : '#fb7185'}
          emissive={isUp ? '#22c55e' : '#e11d48'}
          emissiveIntensity={0.95}
        />
      </mesh>
      <mesh position={[1.15, h2 + 0.76, 0]} rotation={[0, 0, -2.5]}>
        <coneGeometry args={[0.13, 0.32, 8]} />
        <meshStandardMaterial color={isUp ? '#a3e635' : '#fb7185'} emissive={isUp ? '#4ade80' : '#e11d48'} emissiveIntensity={1} />
      </mesh>

      {/* Floating Labels */}
      <TextSprite3D
        text={`₹${p1.toLocaleString('en-IN')}`}
        position={[-1.15, h1 + 0.56, 0.15]}
        scale={[1.8, 0.52, 1]}
        color="#ffffff"
        fontSize={44}
        fontWeight="900"
      />
      <TextSprite3D
        text="1 MONTH AGO · per qtl"
        position={[-1.15, h1 + 0.24, 0.15]}
        scale={[1.95, 0.32, 1]}
        color="#fde68a"
        fontSize={23}
        fontWeight="700"
      />

      <TextSprite3D
        text={`₹${p2.toLocaleString('en-IN')}`}
        position={[1.15, h2 + 0.6, 0.15]}
        scale={[1.85, 0.54, 1]}
        color="#a3e635"
        fontSize={46}
        fontWeight="900"
      />
      <TextSprite3D
        text={`CURRENT DAY · ${diffStr}`}
        position={[1.15, h2 + 0.26, 0.15]}
        scale={[2.15, 0.32, 1]}
        color="#d1fae5"
        fontSize={23}
        fontWeight="700"
      />

      <TextSprite3D
        text={pctBadge}
        position={[0, Math.max(h1, h2) + 1.48, 0.1]}
        scale={[2.25, 0.48, 1]}
        color="#ffffff"
        bg={isUp ? 'rgba(6, 54, 29, 0.92)' : 'rgba(76, 15, 31, 0.92)'}
        borderColor={isUp ? '#4ade80' : '#fb7185'}
        fontSize={32}
        fontWeight="800"
      />

      <TextSprite3D
        text={crop.display_name}
        position={[-2.85, 1.35, 0]}
        scale={[2.1, 0.5, 1]}
        color="#ffffff"
        fontSize={36}
        fontWeight="800"
      />

      <TextSprite3D
        text={`Benchmark APMC: ${shortMandi}`}
        position={[0, 0.16, 1.55]}
        scale={[5.2, 0.44, 1]}
        color="#d1fae5"
        bg="rgba(6, 26, 16, 0.88)"
        borderColor="#34d399"
        fontSize={24}
        fontWeight="700"
      />
    </group>
  );
};

const AIVerificationCore: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const sphereRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const streamRef = useRef<THREE.Points>(null);

  const streamData = useMemo(() => {
    const count = 42;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const p = i / count;
      pos[i * 3] = p * 2.1;
      pos[i * 3 + 1] = Math.sin(p * Math.PI) * 0.45;
      pos[i * 3 + 2] = Math.cos(p * Math.PI * 2) * 0.16;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useEffect(() => () => streamData.dispose(), [streamData]);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (sphereRef.current) {
      sphereRef.current.rotation.y = t * 0.45;
      sphereRef.current.rotation.x = Math.sin(t * 0.35) * 0.25;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = t * 0.65;
      ring1Ref.current.rotation.y = t * 0.4;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * 0.72;
      ring2Ref.current.rotation.z = t * 0.35;
    }
    if (streamRef.current) {
      streamRef.current.position.x = Math.sin(t * 1.8) * 0.12;
    }
  });

  return (
    <group position={[2.65, 2.05, 0.2]}>
      {/* Glowing Core Sphere */}
      <mesh ref={sphereRef}>
        <icosahedronGeometry args={[0.72, 2]} />
        <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={0.85} wireframe />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.45, 24, 24]} />
        <meshStandardMaterial color="#a3e635" emissive="#65a30d" emissiveIntensity={1.2} />
      </mesh>

      {/* Golden Gimbal Rings */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.05, 0.032, 12, 48]} />
        <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.8} />
      </mesh>
      <mesh ref={ring2Ref}>
        <torusGeometry args={[1.25, 0.026, 12, 48]} />
        <meshStandardMaterial color="#fde047" emissive="#ca8a04" emissiveIntensity={0.75} />
      </mesh>

      {/* Particle Stream toward Holographic Panel */}
      <points ref={streamRef} geometry={streamData} position={[0.7, 0.1, 0]}>
        <pointsMaterial color="#a3e635" size={0.095} transparent opacity={0.9} />
      </points>

      <TextSprite3D
        text="AI Verification Core"
        position={[0, -1.55, 0]}
        scale={[2.25, 0.44, 1]}
        color="#fde047"
        fontSize={30}
        fontWeight="800"
      />
    </group>
  );
};

const MarketCameraRig: React.FC<{
  focus: MarketCameraFocus;
  reducedMotion: boolean;
}> = ({ focus, reducedMotion }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const posVec = useMemo(() => new THREE.Vector3(), []);
  const lookVec = useMemo(() => new THREE.Vector3(), []);
  const interacting = useRef(false);
  const lastFocus = useRef<MarketCameraFocus | null>(null);

  useEffect(() => {
    if (lastFocus.current !== focus) {
      lastFocus.current = focus;
      interacting.current = false;
    }
  }, [focus]);

  useFrame(({ clock }, delta) => {
    if (interacting.current) return;
    const t = clock.getElapsedTime();
    if (focus === 'all') {
      const sweep = reducedMotion ? 0 : Math.sin(t * 0.35) * 0.6;
      posVec.set(sweep, 3.2, 10.6);
      lookVec.set(0.4, 1.9, 0);
    } else if (focus === 'market') {
      posVec.set(-2.3, 2.85, 7.6);
      lookVec.set(-2.4, 1.85, 0.2);
    } else {
      posVec.set(2.85, 2.6, 6.8);
      lookVec.set(3.25, 1.95, 0.2);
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
      minDistance={4.5}
      maxDistance={16}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2.08}
      onStart={() => {
        interacting.current = true;
      }}
    />
  );
};

export const MarketVerify3DScene: React.FC<MarketVerify3DSceneProps> = ({
  crop,
  mandiName,
  focus,
  reducedMotion,
}) => {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 3.15, 9.6], fov: 44, near: 0.1, far: 80 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', background: '#031109' }}
    >
      <color attach="background" args={['#031109']} />
      <fog attach="fog" args={['#031109', 14, 38]} />

      <ambientLight intensity={0.78} color="#dcfce7" />
      <directionalLight position={[6, 10, 8]} intensity={1.35} color="#ffffff" />
      <pointLight position={[-2.5, 5, 3]} intensity={1.1} color="#4ade80" />
      <pointLight position={[2.5, 4, 3]} intensity={1.15} color="#facc15" />

      <EmeraldFloorGrid width={34} depth={30} y={0} />
      <AtmosphericSpores count={150} reducedMotion={reducedMotion} />

      <MandiPriceTowers crop={crop} mandiName={mandiName} reducedMotion={reducedMotion} />
      <AIVerificationCore reducedMotion={reducedMotion} />

      <MarketCameraRig focus={focus} reducedMotion={reducedMotion} />
    </Canvas>
  );
};

export default MarketVerify3DScene;
