import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  PAPER_COLOR,
  LIME_ACCENT,
  createWoodFloorTexture,
  createSketchWallTexture,
  createDoorTexture,
  createSignTexture,
} from './sketchUtils';
import type { CorridorDoorMeta } from './types';

interface Corridor3DProps {
  doors: CorridorDoorMeta[];
  completedSteps: number[];
  unlockedUpTo: number;
  activeDoorId: number | null;
  focusDoorId: number | null;
  openingDoorId: number | null;
  targetZ: number;
  lampNight: boolean;
  onDoorClick: (door: CorridorDoorMeta) => void;
  onWheelWalk: (deltaY: number) => void;
}

function BreathingFog({ lampNight }: { lampNight: boolean }) {
  const fogRef = useRef<THREE.Fog>(null);
  const color = lampNight ? '#1B1917' : PAPER_COLOR;
  useFrame(({ clock }) => {
    if (fogRef.current) {
      const t = clock.getElapsedTime();
      fogRef.current.near = 6 + Math.sin(t * 0.55) * 1.4;
      fogRef.current.far = 28 + Math.cos(t * 0.45) * 2.5;
    }
  });
  return <fog ref={fogRef} attach="fog" args={[color, 6, 28]} />;
}

function DustParticles({ lampNight }: { lampNight: boolean }) {
  const count = 140;
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 4.4;
      arr[i * 3 + 1] = Math.random() * 3.8 + 0.3;
      arr[i * 3 + 2] = -Math.random() * 50;
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const t = clock.getElapsedTime();
    pointsRef.current.rotation.y = Math.sin(t * 0.08) * 0.03;
    pointsRef.current.position.y = Math.sin(t * 0.4) * 0.12;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        color={lampNight ? '#FDE68A' : '#57534E'}
        transparent
        opacity={lampNight ? 0.55 : 0.38}
        sizeAttenuation
      />
    </points>
  );
}

function SwayingCeilingLamp({ zPos, lampNight }: { zPos: number; lampNight: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.z = Math.sin(t * 1.1 + zPos * 0.4) * 0.045;
  });

  return (
    <group position={[0, 4.1, zPos]} ref={groupRef}>
      {/* Wire */}
      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.9, 6]} />
        <meshBasicMaterial color={lampNight ? '#A8A29E' : '#2B2B2B'} />
      </mesh>
      {/* Sketch cone shade */}
      <mesh position={[0, -0.95, 0]}>
        <coneGeometry args={[0.32, 0.28, 12, 1, true]} />
        <meshStandardMaterial color={lampNight ? '#44403C' : '#E7E2D3'} side={THREE.DoubleSide} />
      </mesh>
      {/* Glowing bulb */}
      <mesh position={[0, -1.04, 0]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshBasicMaterial color={lampNight ? '#FBBF24' : '#FEF08A'} />
      </mesh>
      {lampNight && <pointLight position={[0, -1.15, 0]} color="#FBBF24" intensity={2.2} distance={10} />}
    </group>
  );
}

function SwayingPlantProp({ position, lampNight }: { position: [number, number, number]; lampNight: boolean }) {
  const leafGroup = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!leafGroup.current) return;
    const t = clock.getElapsedTime();
    leafGroup.current.rotation.z = Math.sin(t * 1.4 + position[2]) * 0.06;
  });
  const stroke = lampNight ? '#D6D3D1' : '#2B2B2B';
  return (
    <group position={position}>
      {/* Sketch Pot */}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.22, 0.16, 0.42, 8]} />
        <meshStandardMaterial color={lampNight ? '#44403C' : '#D6CDB8'} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.225, 0.165, 0.43, 8]} />
        <meshBasicMaterial color={stroke} wireframe />
      </mesh>
      {/* Leaves */}
      <group ref={leafGroup} position={[0, 0.45, 0]}>
        {[-0.25, 0, 0.25].map((ang, idx) => (
          <mesh key={idx} position={[Math.sin(ang) * 0.14, 0.28, 0]} rotation={[0, 0, ang * 1.4]}>
            <coneGeometry args={[0.09, 0.48, 5]} />
            <meshStandardMaterial color="#166534" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

interface SketchDoorProps {
  door: CorridorDoorMeta;
  completed: boolean;
  isNext: boolean;
  locked: boolean;
  isOpening: boolean;
  lampNight: boolean;
  onDoorClick: (door: CorridorDoorMeta) => void;
}

function SketchDoorMesh({
  door,
  completed,
  isNext,
  locked,
  isOpening,
  lampNight,
  onDoorClick,
}: SketchDoorProps) {
  const [hovered, setHovered] = useState(false);
  const pivotRef = useRef<THREE.Group>(null);
  const arrowRef = useRef<THREE.Group>(null);

  const doorTex = useMemo(
    () => createDoorTexture({ completed, isNext, locked, lampNight }),
    [completed, isNext, locked, lampNight]
  );

  const badge = door.kind === 'tools' ? 'DOOR 10 · TOOLKIT' : `STEP ${door.id}`;
  const signTex = useMemo(
    () => createSignTexture(door.title, badge, { isNext, completed, lampNight }),
    [door.title, badge, isNext, completed, lampNight]
  );

  useEffect(() => {
    return () => {
      doorTex.dispose();
      signTex.dispose();
    };
  }, [doorTex, signTex]);

  useFrame(({ clock }, delta) => {
    if (pivotRef.current) {
      const targetRot = isOpening ? -1.25 : hovered && !locked ? -0.1 : 0;
      pivotRef.current.rotation.y = THREE.MathUtils.lerp(pivotRef.current.rotation.y, targetRot, Math.min(1, delta * 7));
    }
    if (arrowRef.current && isNext) {
      arrowRef.current.position.y = 2.95 + Math.sin(clock.getElapsedTime() * 3.2) * 0.09;
    }
  });

  const pos: [number, number, number] =
    door.side === 'left'
      ? [-2.38, 0, door.zPos]
      : door.side === 'right'
      ? [2.38, 0, door.zPos]
      : [0, 0, door.zPos];

  const rotY =
    door.side === 'left' ? Math.PI / 2 : door.side === 'right' ? -Math.PI / 2 : 0;

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Wooden Sign above door */}
      <mesh position={[0, 2.58, 0.06]}>
        <planeGeometry args={[1.65, 0.45]} />
        <meshBasicMaterial map={signTex} />
      </mesh>

      {/* Next-Door Lime Glow & Hand-Drawn Arrow */}
      {isNext && (
        <>
          <mesh position={[0, 1.15, 0.02]}>
            <planeGeometry args={[1.38, 2.38]} />
            <meshBasicMaterial color={LIME_ACCENT} transparent opacity={0.28} />
          </mesh>
          <group ref={arrowRef} position={[0, 2.95, 0.1]}>
            <mesh rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.14, 0.3, 4]} />
              <meshBasicMaterial color={LIME_ACCENT} />
            </mesh>
          </group>
        </>
      )}

      {/* Hinged Door Leaf */}
      <group position={[-0.58, 1.12, 0.05]} ref={pivotRef}>
        <mesh
          position={[0.58, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onDoorClick(door);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = locked ? 'not-allowed' : 'pointer';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <boxGeometry args={[1.16, 2.24, 0.08]} />
          <meshStandardMaterial
            map={doorTex}
            emissive={isNext ? new THREE.Color(LIME_ACCENT) : new THREE.Color('#000000')}
            emissiveIntensity={isNext ? 0.14 : 0}
          />
        </mesh>
      </group>

      {/* Locked Tooltip */}
      {locked && hovered && (
        <Html position={[0, 1.4, 0.25]} center distanceFactor={8}>
          <div className="px-2.5 py-1 rounded-lg bg-[#2B2B2B] text-[#F4F1E6] text-xs font-bold whitespace-nowrap shadow-md pointer-events-none">
            🔒 Complete Step {door.id - 1} first
          </div>
        </Html>
      )}
    </group>
  );
}

function CameraController({
  targetZ,
  focusDoor,
  openingDoor,
}: {
  targetZ: number;
  focusDoor: CorridorDoorMeta | null;
  openingDoor: CorridorDoorMeta | null;
}) {
  const { camera } = useThree();

  useFrame((_, delta) => {
    let desiredX = 0;
    let desiredY = 1.62;
    let desiredZ = targetZ;
    let lookX = 0;
    let lookY = 1.5;
    let lookZ = targetZ - 6;

    if (openingDoor) {
      if (openingDoor.side === 'left') {
        desiredX = -1.25;
        desiredZ = openingDoor.zPos;
        lookX = -2.4;
        lookZ = openingDoor.zPos;
      } else if (openingDoor.side === 'right') {
        desiredX = 1.25;
        desiredZ = openingDoor.zPos;
        lookX = 2.4;
        lookZ = openingDoor.zPos;
      } else {
        desiredX = 0;
        desiredZ = openingDoor.zPos + 1.6;
        lookX = 0;
        lookZ = openingDoor.zPos - 1;
      }
    } else if (focusDoor) {
      if (focusDoor.side === 'left') {
        desiredX = 0.25;
        desiredZ = focusDoor.zPos + 2.4;
        lookX = -1.6;
        lookY = 1.45;
        lookZ = focusDoor.zPos;
      } else if (focusDoor.side === 'right') {
        desiredX = -0.25;
        desiredZ = focusDoor.zPos + 2.4;
        lookX = 1.6;
        lookY = 1.45;
        lookZ = focusDoor.zPos;
      } else {
        desiredX = 0;
        desiredZ = focusDoor.zPos + 4.0;
        lookX = 0;
        lookY = 1.45;
        lookZ = focusDoor.zPos;
      }
    }

    const t = Math.min(1, delta * 5.5);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredX, t);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredY, t);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, t);
    camera.lookAt(lookX, lookY, lookZ);
  });

  return null;
}

function CorridorSceneContent({
  doors,
  completedSteps,
  unlockedUpTo,
  focusDoorId,
  openingDoorId,
  targetZ,
  lampNight,
  onDoorClick,
}: Omit<Corridor3DProps, 'activeDoorId' | 'onWheelWalk'>) {
  const floorTex = useMemo(() => createWoodFloorTexture(lampNight), [lampNight]);
  const wallTex = useMemo(() => createSketchWallTexture(lampNight), [lampNight]);

  useEffect(() => {
    return () => {
      floorTex.dispose();
      wallTex.dispose();
    };
  }, [floorTex, wallTex]);

  const openingDoor = useMemo(
    () => doors.find((d) => d.id === openingDoorId) || null,
    [doors, openingDoorId]
  );
  const focusDoor = useMemo(
    () => doors.find((d) => d.id === focusDoorId) || null,
    [doors, focusDoorId]
  );

  const nextDoorId = useMemo(() => {
    const firstIncomplete = doors.find((d) => !completedSteps.includes(d.id));
    return firstIncomplete ? firstIncomplete.id : 10;
  }, [doors, completedSteps]);

  return (
    <>
      <color attach="background" args={[lampNight ? '#1B1917' : PAPER_COLOR]} />
      <BreathingFog lampNight={lampNight} />
      <ambientLight intensity={lampNight ? 0.45 : 1.05} />
      <directionalLight position={[2, 6, 4]} intensity={lampNight ? 0.35 : 0.75} />

      <CameraController targetZ={targetZ} focusDoor={focusDoor} openingDoor={openingDoor} />
      <DustParticles lampNight={lampNight} />

      {/* Plank Wooden Hatch Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -24]}>
        <planeGeometry args={[5.2, 56]} />
        <meshStandardMaterial map={floorTex} />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 4.1, -24]}>
        <planeGeometry args={[5.2, 56]} />
        <meshBasicMaterial color={lampNight ? '#171513' : '#EFECE1'} />
      </mesh>

      {/* Left & Right Walls */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-2.5, 2.05, -24]}>
        <planeGeometry args={[56, 4.1]} />
        <meshStandardMaterial map={wallTex} />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[2.5, 2.05, -24]}>
        <planeGeometry args={[56, 4.1]} />
        <meshStandardMaterial map={wallTex} />
      </mesh>

      {/* End Wall */}
      <mesh position={[0, 2.05, -49.2]}>
        <planeGeometry args={[5.2, 4.1]} />
        <meshStandardMaterial map={wallTex} />
      </mesh>

      {/* Swaying Ceiling Lamps */}
      {[-4, -14, -24, -34, -44].map((z) => (
        <SwayingCeilingLamp key={z} zPos={z} lampNight={lampNight} />
      ))}

      {/* Swaying Potted Plants along corridor */}
      {[-6.5, -16.5, -26.5, -36.5].map((z, idx) => (
        <SwayingPlantProp
          key={z}
          position={[idx % 2 === 0 ? -2.05 : 2.05, 0, z]}
          lampNight={lampNight}
        />
      ))}

      {/* 9 Step Doors + 1 Tools Door at End */}
      {doors.map((door) => {
        const completed = completedSteps.includes(door.id);
        const locked = door.id > unlockedUpTo && door.kind === 'step';
        const isNext = door.id === nextDoorId && !locked;
        return (
          <SketchDoorMesh
            key={door.id}
            door={door}
            completed={completed}
            isNext={isNext}
            locked={locked}
            isOpening={openingDoorId === door.id}
            lampNight={lampNight}
            onDoorClick={onDoorClick}
          />
        );
      })}
    </>
  );
}

export const Corridor3D: React.FC<Corridor3DProps> = ({
  doors,
  completedSteps,
  unlockedUpTo,
  focusDoorId,
  openingDoorId,
  targetZ,
  lampNight,
  onDoorClick,
  onWheelWalk,
}) => {
  const touchStartY = useRef<number | null>(null);

  return (
    <div
      className="relative w-full h-full select-none touch-none"
      onWheel={(e) => {
        onWheelWalk(e.deltaY);
      }}
      onTouchStart={(e) => {
        if (e.touches.length === 1) {
          touchStartY.current = e.touches[0].clientY;
        }
      }}
      onTouchMove={(e) => {
        if (touchStartY.current !== null && e.touches.length === 1) {
          const dy = touchStartY.current - e.touches[0].clientY;
          touchStartY.current = e.touches[0].clientY;
          onWheelWalk(dy * 2.2);
        }
      }}
      onTouchEnd={() => {
        touchStartY.current = null;
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.62, 0.5], fov: 56, near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <CorridorSceneContent
          doors={doors}
          completedSteps={completedSteps}
          unlockedUpTo={unlockedUpTo}
          focusDoorId={focusDoorId}
          openingDoorId={openingDoorId}
          targetZ={targetZ}
          lampNight={lampNight}
          onDoorClick={onDoorClick}
        />
      </Canvas>
    </div>
  );
};

export default Corridor3D;
