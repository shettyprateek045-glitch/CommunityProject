import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

export const EmeraldFloorGrid: React.FC<{ width?: number; depth?: number; y?: number }> = ({
  width = 36,
  depth = 48,
  y = -0.02,
}) => {
  const gridGeo = useMemo(() => {
    const pts: number[] = [];
    const halfW = width / 2;
    const halfD = depth / 2;
    const step = 1.5;
    for (let x = -halfW; x <= halfW + 0.001; x += step) {
      pts.push(x, 0, -halfD, x, 0, halfD);
    }
    for (let z = -halfD; z <= halfD + 0.001; z += step) {
      pts.push(-halfW, 0, z, halfW, 0, z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geo;
  }, [width, depth]);

  useEffect(() => () => gridGeo.dispose(), [gridGeo]);

  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width * 1.6, depth * 1.6]} />
        <meshBasicMaterial color="#031209" transparent opacity={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <circleGeometry args={[12, 48]} />
        <meshBasicMaterial color="#0b3b1f" transparent opacity={0.34} />
      </mesh>
      <lineSegments geometry={gridGeo} position={[0, 0.01, 0]}>
        <lineBasicMaterial color="#1f6f43" transparent opacity={0.42} />
      </lineSegments>
    </group>
  );
};

export const AtmosphericSpores: React.FC<{ count?: number; reducedMotion?: boolean }> = ({
  count = 160,
  reducedMotion = false,
}) => {
  const pointsRef = useRef<THREE.Points>(null);

  const geo = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 32;
      positions[i * 3 + 1] = Math.random() * 11 + 0.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [count]);

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame(({ clock }) => {
    if (reducedMotion || !pointsRef.current) return;
    pointsRef.current.rotation.y = clock.getElapsedTime() * 0.025;
  });

  return (
    <points ref={pointsRef} geometry={geo}>
      <pointsMaterial color="#a7f3d0" size={0.08} transparent opacity={0.55} sizeAttenuation />
    </points>
  );
};

export const RainStreaks3D: React.FC<{
  count?: number;
  spreadX?: number;
  spreadZ?: number;
  height?: number;
  reducedMotion?: boolean;
}> = ({ count = 90, spreadX = 18, spreadZ = 18, height = 10, reducedMotion = false }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * spreadX,
        y: Math.random() * height + 0.5,
        z: (Math.random() - 0.5) * spreadZ,
        speed: 4.5 + Math.random() * 3.5,
      })),
    [count, spreadX, spreadZ, height]
  );

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < count; i++) {
      const d = drops[i];
      if (!reducedMotion) {
        d.y -= d.speed * dt;
        if (d.y < 0.2) d.y = height;
      }
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, 0, -0.05);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <cylinderGeometry args={[0.012, 0.012, 0.72, 4]} />
      <meshBasicMaterial color="#93c5fd" transparent opacity={0.5} />
    </instancedMesh>
  );
};

interface TextSprite3DProps {
  text: string;
  position: [number, number, number];
  scale?: [number, number, number];
  color?: string;
  bg?: string;
  borderColor?: string;
  fontSize?: number;
  fontWeight?: string;
  paddingX?: number;
  paddingY?: number;
}

export const TextSprite3D: React.FC<TextSprite3DProps> = ({
  text,
  position,
  scale = [1.8, 0.55, 1],
  color = '#ffffff',
  bg = 'transparent',
  borderColor = '',
  fontSize = 44,
  fontWeight = '800',
  paddingX = 24,
  paddingY = 14,
}) => {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const font = `${fontWeight} ${fontSize}px Barlow, system-ui, -apple-system, sans-serif`;
    if (!ctx) return new THREE.CanvasTexture(canvas);
    ctx.font = font;
    const metrics = ctx.measureText(text);
    const w = Math.max(128, Math.ceil(metrics.width) + paddingX * 2);
    const h = Math.max(64, fontSize + paddingY * 2);
    canvas.width = w;
    canvas.height = h;

    ctx.clearRect(0, 0, w, h);
    if (bg !== 'transparent') {
      const r = 18;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(4, 4, w - 8, h - 8, r);
      ctx.fill();
      if (borderColor) {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, h / 2 + 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [text, color, bg, borderColor, fontSize, fontWeight, paddingX, paddingY]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={position} scale={scale}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  );
};
