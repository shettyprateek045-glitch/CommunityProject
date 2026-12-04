import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AtmosphericSpores, EmeraldFloorGrid } from './scenePrimitives';

export interface RotationCropOption {
  key: string;
  name: string;
  icon: string;
}

export interface LastCrop3DSceneProps {
  crops: RotationCropOption[];
  selectedCropKey: string;
  onSelectCrop: (cropKey: string) => void;
  reducedMotion: boolean;
}

function createCropCardTexture(crop: RotationCropOption, isSelected: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 260;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 360, 260);
    const r = 28;
    ctx.fillStyle = isSelected ? 'rgba(13, 56, 33, 0.96)' : 'rgba(9, 28, 19, 0.9)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 344, 244, r);
    ctx.fill();

    ctx.strokeStyle = isSelected ? '#a3e635' : 'rgba(74, 222, 128, 0.45)';
    ctx.lineWidth = isSelected ? 7 : 3;
    ctx.stroke();

    // Subtle glowing radial disc behind emoji
    const grad = ctx.createRadialGradient(180, 102, 10, 180, 102, 64);
    grad.addColorStop(0, isSelected ? 'rgba(163, 230, 53, 0.34)' : 'rgba(255, 255, 255, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(180, 102, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '82px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.fillText(crop.icon, 180, 105);

    ctx.fillStyle = isSelected ? '#ffffff' : '#d1fae5';
    ctx.font = '800 30px Barlow, system-ui, sans-serif';
    ctx.fillText(crop.name, 180, 198);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const CropGlassCardMesh: React.FC<{
  crop: RotationCropOption;
  basePos: [number, number, number];
  rotY: number;
  isSelected: boolean;
  onSelect: () => void;
  reducedMotion: boolean;
}> = ({ crop, basePos, rotY, isSelected, onSelect, reducedMotion }) => {
  const grpRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const burstRef = useRef<THREE.Points>(null);

  const texture = useMemo(() => createCropCardTexture(crop, isSelected), [crop, isSelected]);
  useEffect(() => () => texture.dispose(), [texture]);

  const burstGeo = useMemo(() => {
    const count = 48;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rad = 1.25 + (i % 4) * 0.22;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = Math.sin(a) * rad * 0.82;
      pos[i * 3 + 2] = ((i % 5) - 2) * 0.08;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useEffect(() => () => burstGeo.dispose(), [burstGeo]);

  useFrame(({ clock }, delta) => {
    const grp = grpRef.current;
    if (!grp) return;
    const dirX = Math.sin(rotY);
    const dirZ = Math.cos(rotY);
    const lift = isSelected ? 1.55 : -0.15;
    const targetX = basePos[0] + dirX * lift;
    const targetY = basePos[1] + (isSelected ? 0.12 : 0);
    const targetZ = basePos[2] + dirZ * lift;
    const scaleTarget = isSelected ? 1.22 : 0.94;

    if (reducedMotion) {
      grp.position.set(targetX, targetY, targetZ);
      grp.scale.setScalar(scaleTarget);
    } else {
      const f = 1 - Math.exp(-delta * 6);
      grp.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), f);
      const s = THREE.MathUtils.lerp(grp.scale.x, scaleTarget, f);
      grp.scale.setScalar(s);
    }

    if (ringRef.current && isSelected && !reducedMotion) {
      ringRef.current.rotation.z = clock.getElapsedTime() * 0.9;
    }
    if (burstRef.current && isSelected && !reducedMotion) {
      burstRef.current.rotation.z = -clock.getElapsedTime() * 0.45;
    }
  });

  return (
    <group
      ref={grpRef}
      position={basePos}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <mesh>
        <boxGeometry args={[1.95, 1.38, 0.08]} />
        <meshPhysicalMaterial
          color={isSelected ? '#14532d' : '#092215'}
          transparent
          opacity={isSelected ? 0.95 : 0.48}
          roughness={0.2}
          clearcoat={0.8}
        />
      </mesh>
      <mesh position={[0, 0, 0.048]}>
        <planeGeometry args={[1.9, 1.34]} />
        <meshBasicMaterial map={texture} transparent opacity={isSelected ? 1 : 0.56} />
      </mesh>

      {isSelected && (
        <>
          <mesh ref={ringRef} position={[0, 0, 0.06]}>
            <torusGeometry args={[1.32, 0.042, 12, 56]} />
            <meshStandardMaterial color="#a3e635" emissive="#4ade80" emissiveIntensity={1.4} />
          </mesh>
          <points ref={burstRef} geometry={burstGeo} position={[0, 0, 0.09]}>
            <pointsMaterial color="#bef264" size={0.075} transparent opacity={0.85} />
          </points>
        </>
      )}
    </group>
  );
};

const RotationCameraRig: React.FC<{
  targetX: number;
  targetY: number;
  reducedMotion: boolean;
}> = ({ targetX, targetY, reducedMotion }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const posVec = useMemo(() => new THREE.Vector3(), []);
  const lookVec = useMemo(() => new THREE.Vector3(), []);
  const interacting = useRef(false);

  useEffect(() => {
    interacting.current = false;
  }, [targetX, targetY]);

  useFrame((_, delta) => {
    if (interacting.current) return;
    posVec.set(targetX * 0.45, 2.15 + (targetY - 1.65) * 0.25, 7.6);
    lookVec.set(targetX * 0.6, targetY, -1.8);
    const f = reducedMotion ? 1 : 1 - Math.exp(-delta * 3.2);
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
      maxDistance={13}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI / 2.05}
      onStart={() => {
        interacting.current = true;
      }}
    />
  );
};

export const LastCrop3DScene: React.FC<LastCrop3DSceneProps> = ({
  crops,
  selectedCropKey,
  onSelectCrop,
  reducedMotion,
}) => {
  const layout = useMemo(() => {
    const radius = 6.2;
    return crops.map((crop, idx) => {
      const row = idx < 5 ? 0 : 1;
      const col = idx % 5;
      const angle = ((col - 2) / 2) * 0.62;
      const x = Math.sin(angle) * radius;
      const z = -Math.cos(angle) * radius + 3.4;
      const y = row === 0 ? 2.55 : 1.0;
      return {
        crop,
        basePos: [x, y, z] as [number, number, number],
        rotY: -angle * 0.85,
      };
    });
  }, [crops]);

  const activeItem = layout.find((item) => item.crop.key === selectedCropKey) || layout[0];

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 2.25, 7.8], fov: 44, near: 0.1, far: 70 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', background: '#031109' }}
    >
      <color attach="background" args={['#031109']} />
      <fog attach="fog" args={['#031109', 12, 34]} />

      <ambientLight intensity={0.8} color="#dcfce7" />
      <directionalLight position={[4, 10, 8]} intensity={1.3} color="#ffffff" />
      <pointLight position={[0, 3, 2]} intensity={1.2} color="#4ade80" />

      <EmeraldFloorGrid width={30} depth={26} y={0} />
      <AtmosphericSpores count={150} reducedMotion={reducedMotion} />

      {layout.map((item) => (
        <CropGlassCardMesh
          key={item.crop.key}
          crop={item.crop}
          basePos={item.basePos}
          rotY={item.rotY}
          isSelected={item.crop.key === selectedCropKey}
          onSelect={() => onSelectCrop(item.crop.key)}
          reducedMotion={reducedMotion}
        />
      ))}

      <RotationCameraRig
        targetX={activeItem ? activeItem.basePos[0] : 0}
        targetY={activeItem ? activeItem.basePos[1] : 1.75}
        reducedMotion={reducedMotion}
      />
    </Canvas>
  );
};

export default LastCrop3DScene;
