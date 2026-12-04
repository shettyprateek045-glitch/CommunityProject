import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  AtmosphericSpores,
  EmeraldFloorGrid,
  RainStreaks3D,
  TextSprite3D,
} from './scenePrimitives';

export interface MonthlyClimateDatum {
  month: string;
  rainfall_mm: number;
  temp_c: number;
}

export interface FiveYearWeatherInput {
  months?: string[];
  years?: number[];
  monthly_rainfall_by_year?: Record<string, number[]>;
  monthly_temp_by_year?: Record<string, number[]>;
  annual_rain_by_year?: Record<string, number>;
  annual_temp_by_year?: Record<string, number>;
  five_year_averages?: {
    monthly_rainfall?: number[];
    monthly_temperature?: number[];
    annual_rainfall_mm?: number;
    annual_temp_c?: number;
  };
  current_year_comparison?: {
    monthly_rainfall?: number[];
    monthly_temperature?: number[];
  };
}

export type WeatherStageMode = 'monthly' | 'history' | 'tour';
export type FiveYearTabMode = 'rainfall' | 'temp' | 'comparison';

export interface Weather3DSceneProps {
  mode: WeatherStageMode;
  fiveYearTab: FiveYearTabMode;
  monthlyClimate: MonthlyClimateDatum[];
  fiveYearData: FiveYearWeatherInput | null;
  hoveredMonthIdx: number | null;
  onHoverMonth: (idx: number | null) => void;
  reducedMotion: boolean;
}

const YEAR_SERIES_META: Array<{ yr: string; color: string; zOffset: number }> = [
  { yr: '2021', color: '#3b82f6', zOffset: -0.9 },
  { yr: '2022', color: '#22c55e', zOffset: -0.45 },
  { yr: '2023', color: '#f59e0b', zOffset: 0.0 },
  { yr: '2024', color: '#ef4444', zOffset: 0.45 },
  { yr: '2025', color: '#a855f7', zOffset: 0.9 },
];

const MONTHS_DEFAULT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildSmoothRibbonGeometry(points: THREE.Vector3[], radius: number): THREE.TubeGeometry {
  const safePts = points.length >= 2 ? points : [new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(1, 0.1, 0)];
  const curve = new THREE.CatmullRomCurve3(safePts, false, 'catmullrom', 0.35);
  return new THREE.TubeGeometry(curve, 64, radius, 10, false);
}

const YAxisGrid: React.FC<{
  zPos: number;
  maxVal: number;
  ticks: number[];
  maxHeight?: number;
  unit?: string;
}> = ({ zPos, maxVal, ticks, maxHeight = 4.6, unit = '' }) => {
  const lineGeo = useMemo(() => {
    const pts: number[] = [];
    for (const tk of ticks) {
      const y = (tk / maxVal) * maxHeight;
      pts.push(-6.4, y, zPos - 0.65, 6.4, y, zPos - 0.65);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [zPos, maxVal, ticks, maxHeight]);

  useEffect(() => () => lineGeo.dispose(), [lineGeo]);

  return (
    <group>
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial color="#22c55e" transparent opacity={0.34} />
      </lineSegments>
      {ticks.map((tk) => (
        <TextSprite3D
          key={tk}
          text={`${tk}${unit}`}
          position={[-7.15, (tk / maxVal) * maxHeight, zPos - 0.5]}
          scale={[1.15, 0.42, 1]}
          color="#a7f3d0"
          fontSize={36}
          fontWeight="700"
        />
      ))}
    </group>
  );
};

const MonthlyTowersStage: React.FC<{
  data: MonthlyClimateDatum[];
  hoveredIdx: number | null;
  onHover: (idx: number | null) => void;
  reducedMotion: boolean;
}> = ({ data, hoveredIdx, onHover, reducedMotion }) => {
  const zBase = 3.5;
  const maxHeight = 4.5;
  const maxRain = useMemo(() => {
    const m = Math.max(200, ...data.map((d) => Number(d.rainfall_mm) || 0));
    return Math.ceil(m / 50) * 50;
  }, [data]);

  const ticks = useMemo(() => {
    const step = maxRain > 250 ? 100 : 50;
    const out: number[] = [];
    for (let v = 0; v <= maxRain; v += step) out.push(v);
    return out;
  }, [maxRain]);

  const towersRef = useRef<Array<THREE.Mesh | null>>([]);
  const tempGroupRef = useRef<THREE.Group>(null);
  const startRef = useRef<number | null>(null);

  const towerGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.68, 1, 0.68);
    g.translate(0, 0.5, 0);
    return g;
  }, []);

  useEffect(() => () => towerGeo.dispose(), [towerGeo]);

  const tempCurveGeo = useMemo(() => {
    const minT = Math.min(...data.map((d) => Number(d.temp_c) || 24), 15);
    const maxT = Math.max(...data.map((d) => Number(d.temp_c) || 28), 36);
    const span = Math.max(8, maxT - minT);
    const pts = data.map((d, i) => {
      const x = -5.5 + i * 1.0;
      const norm = ((Number(d.temp_c) || 25) - minT) / span;
      const y = 1.65 + norm * 2.25;
      return new THREE.Vector3(x, y, zBase + 0.95);
    });
    return {
      tube: buildSmoothRibbonGeometry(pts, 0.065),
      pts,
    };
  }, [data]);

  useEffect(() => () => tempCurveGeo.tube.dispose(), [tempCurveGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (startRef.current === null) startRef.current = t;
    const elapsed = t - startRef.current;

    data.forEach((d, idx) => {
      const mesh = towersRef.current[idx];
      if (!mesh) return;
      const targetH = Math.max(0.06, ((Number(d.rainfall_mm) || 0) / maxRain) * maxHeight);
      if (reducedMotion) {
        mesh.scale.set(1, targetH, 1);
      } else {
        const delay = idx * 0.075;
        const p = Math.min(1, Math.max(0, (elapsed - delay) / 0.55));
        const eased = 1 - Math.pow(1 - p, 3);
        mesh.scale.set(hoveredIdx === idx ? 1.12 : 1, Math.max(0.04, targetH * eased), hoveredIdx === idx ? 1.12 : 1);
      }
    });

    if (tempGroupRef.current) {
      if (reducedMotion) {
        tempGroupRef.current.scale.x = 1;
      } else {
        const drawP = Math.min(1, Math.max(0.05, (elapsed - 0.15) / 1.1));
        tempGroupRef.current.scale.x = 1 - Math.pow(1 - drawP, 2);
      }
    }
  });

  return (
    <group>
      <YAxisGrid zPos={zBase} maxVal={maxRain} ticks={ticks} maxHeight={maxHeight} />

      <TextSprite3D
        text="Monthly Rainfall (mm) & Avg Temp (°C)"
        position={[0, maxHeight + 1.05, zBase - 0.4]}
        scale={[6.4, 0.72, 1]}
        color="#ffffff"
        fontSize={40}
        fontWeight="700"
      />

      {data.map((d, idx) => {
        const x = -5.5 + idx * 1.0;
        const val = Math.round(Number(d.rainfall_mm) || 0);
        const h = Math.max(0.06, (val / maxRain) * maxHeight);
        const isHovered = hoveredIdx === idx;
        return (
          <group key={d.month + idx}>
            <mesh
              ref={(el) => {
                towersRef.current[idx] = el;
              }}
              geometry={towerGeo}
              position={[x, 0, zBase]}
              onPointerOver={(e) => {
                e.stopPropagation();
                onHover(idx);
              }}
              onPointerOut={() => onHover(null)}
            >
              <meshPhysicalMaterial
                color={isHovered ? '#60a5fa' : '#2563eb'}
                emissive={isHovered ? '#3b82f6' : '#1d4ed8'}
                emissiveIntensity={isHovered ? 0.55 : 0.25}
                roughness={0.22}
                metalness={0.18}
                clearcoat={0.7}
                clearcoatRoughness={0.15}
              />
            </mesh>

            {/* Glowing floating numeric value above tower */}
            <TextSprite3D
              text={`${val}`}
              position={[x, h + 0.36, zBase]}
              scale={[1.05, 0.44, 1]}
              color={isHovered ? '#a3e635' : '#ffffff'}
              fontSize={42}
              fontWeight="800"
            />

            {/* Month label on illuminated floor */}
            <TextSprite3D
              text={d.month}
              position={[x, 0.08, zBase + 1.3]}
              scale={[1.05, 0.4, 1]}
              color={isHovered ? '#a3e635' : '#bbf7d0'}
              fontSize={34}
              fontWeight="700"
            />
          </group>
        );
      })}

      {/* Glowing Amber/Orange Avg Temp Spline in front of towers */}
      <group ref={tempGroupRef}>
        <mesh geometry={tempCurveGeo.tube}>
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>
        {tempCurveGeo.pts.map((pt, i) => (
          <mesh key={i} position={[pt.x, pt.y, pt.z]}>
            <sphereGeometry args={[hoveredIdx === i ? 0.14 : 0.095, 14, 14]} />
            <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.1} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const FiveYearRibbonsStage: React.FC<{
  fiveYearData: FiveYearWeatherInput | null;
  tab: FiveYearTabMode;
  reducedMotion: boolean;
}> = ({ fiveYearData, tab, reducedMotion }) => {
  const zBase = -12.5;
  const maxHeight = 4.6;
  const months = fiveYearData?.months || MONTHS_DEFAULT;

  const { series, avgValues, maxVal, ticks, unit } = useMemo(() => {
    if (!fiveYearData) {
      return {
        series: [] as Array<{ label: string; color: string; zOffset: number; vals: number[] }>,
        avgValues: [] as number[],
        maxVal: 350,
        ticks: [0, 50, 100, 150, 200, 250, 300, 350],
        unit: '',
      };
    }

    if (tab === 'temp') {
      const yearly = YEAR_SERIES_META.map((m) => ({
        label: m.yr,
        color: m.color,
        zOffset: m.zOffset,
        vals: fiveYearData.monthly_temp_by_year?.[m.yr] || [],
      })).filter((s) => s.vals.length > 0);
      const avg = fiveYearData.five_year_averages?.monthly_temperature || [];
      return {
        series: yearly,
        avgValues: avg,
        maxVal: 45,
        ticks: [0, 15, 25, 35, 45],
        unit: '°',
      };
    }

    if (tab === 'comparison') {
      const avgRain = fiveYearData.five_year_averages?.monthly_rainfall || [];
      const curRain = fiveYearData.current_year_comparison?.monthly_rainfall || [];
      return {
        series: [
          { label: '2026 Current', color: '#38bdf8', zOffset: 0.45, vals: curRain },
        ].filter((s) => s.vals.length > 0),
        avgValues: avgRain,
        maxVal: 350,
        ticks: [0, 50, 100, 150, 200, 250, 300, 350],
        unit: '',
      };
    }

    const yearly = YEAR_SERIES_META.map((m) => ({
      label: m.yr,
      color: m.color,
      zOffset: m.zOffset,
      vals: fiveYearData.monthly_rainfall_by_year?.[m.yr] || [],
    })).filter((s) => s.vals.length > 0);
    const avg = fiveYearData.five_year_averages?.monthly_rainfall || [];
    const maxFound = Math.max(350, ...yearly.flatMap((s) => s.vals), ...avg);
    const roundedMax = Math.ceil(maxFound / 50) * 50;
    const tk: number[] = [];
    for (let v = 0; v <= roundedMax; v += 50) tk.push(v);
    return {
      series: yearly,
      avgValues: avg,
      maxVal: roundedMax,
      ticks: tk,
      unit: '',
    };
  }, [fiveYearData, tab]);

  const ribbonGeos = useMemo(() => {
    return series.map((s) => {
      const pts = months.map((_, i) => {
        const val = Number(s.vals[i]) || 0;
        return new THREE.Vector3(-5.5 + i * 1.0, (val / maxVal) * maxHeight, zBase + s.zOffset);
      });
      return {
        ...s,
        tube: buildSmoothRibbonGeometry(pts, 0.068),
      };
    });
  }, [series, months, maxVal]);

  const avgGeo = useMemo(() => {
    if (!avgValues.length) return null;
    const pts = months.map((_, i) => {
      const val = Number(avgValues[i]) || 0;
      return new THREE.Vector3(-5.5 + i * 1.0, (val / maxVal) * maxHeight, zBase + 1.25);
    });
    return buildSmoothRibbonGeometry(pts, 0.095);
  }, [avgValues, months, maxVal]);

  useEffect(() => {
    return () => {
      ribbonGeos.forEach((g) => g.tube.dispose());
      avgGeo?.dispose();
    };
  }, [ribbonGeos, avgGeo]);

  const ribbonsGroupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ribbonsGroupRef.current) return;
    if (reducedMotion) {
      ribbonsGroupRef.current.scale.set(1, 1, 1);
      return;
    }
    const pulse = 1 + Math.sin(clock.getElapsedTime() * 1.6) * 0.012;
    ribbonsGroupRef.current.scale.y = pulse;
  });

  return (
    <group>
      <YAxisGrid zPos={zBase - 0.5} maxVal={maxVal} ticks={ticks} maxHeight={maxHeight} unit={unit} />

      <TextSprite3D
        text="5-Year Historical Weather Analysis (2021-2025)"
        position={[0, maxHeight + 1.15, zBase - 0.3]}
        scale={[7.8, 0.72, 1]}
        color="#ffffff"
        fontSize={38}
        fontWeight="700"
      />
      <TextSprite3D
        text="Open-Meteo Historical Archive API"
        position={[0, maxHeight + 0.62, zBase - 0.3]}
        scale={[5.0, 0.44, 1]}
        color="#a7f3d0"
        fontSize={30}
        fontWeight="600"
      />

      {months.map((m, i) => (
        <TextSprite3D
          key={m + i}
          text={m}
          position={[-5.5 + i * 1.0, 0.08, zBase + 1.75]}
          scale={[1.05, 0.4, 1]}
          color="#bbf7d0"
          fontSize={34}
          fontWeight="700"
        />
      ))}

      <group ref={ribbonsGroupRef}>
        {ribbonGeos.map((r) => (
          <mesh key={r.label} geometry={r.tube}>
            <meshPhysicalMaterial
              color={r.color}
              emissive={r.color}
              emissiveIntensity={0.45}
              roughness={0.24}
              metalness={0.15}
              clearcoat={0.6}
            />
          </mesh>
        ))}

        {avgGeo && (
          <mesh geometry={avgGeo}>
            <meshStandardMaterial
              color="#ffffff"
              emissive="#e2e8f0"
              emissiveIntensity={0.92}
              roughness={0.18}
            />
          </mesh>
        )}
      </group>
    </group>
  );
};

const CameraDirector: React.FC<{
  mode: WeatherStageMode;
  reducedMotion: boolean;
}> = ({ mode, reducedMotion }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const userInteractingRef = useRef(false);
  const lastModeRef = useRef<WeatherStageMode | null>(null);
  const tourStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (lastModeRef.current !== mode) {
      userInteractingRef.current = false;
      lastModeRef.current = mode;
      tourStartRef.current = null;
    }
  }, [mode]);

  useFrame(({ clock }, delta) => {
    if (userInteractingRef.current && mode !== 'tour') return;
    const t = clock.getElapsedTime();
    if (tourStartRef.current === null) tourStartRef.current = t;
    const elapsed = t - tourStartRef.current;

    let activeStage: 'monthly' | 'history' = mode === 'history' ? 'history' : 'monthly';
    if (mode === 'tour' && !reducedMotion) {
      activeStage = (elapsed % 11.0) > 5.2 ? 'history' : 'monthly';
    }

    if (activeStage === 'monthly') {
      const sweep = reducedMotion ? 0 : Math.sin(t * 0.45) * 2.2;
      targetPos.set(-3.2 + sweep, 4.15, 11.8);
      targetLook.set(0.2, 2.1, 3.3);
    } else {
      const sweep = reducedMotion ? 0 : Math.sin(t * 0.4) * 1.4;
      targetPos.set(-0.6 + sweep, 4.35, -3.6);
      targetLook.set(0, 2.2, -12.3);
    }

    const lerpFactor = reducedMotion ? 1 : 1 - Math.exp(-delta * 2.4);
    camera.position.lerp(targetPos, lerpFactor);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLook, lerpFactor);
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
      maxDistance={22}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2.08}
      onStart={() => {
        userInteractingRef.current = true;
      }}
    />
  );
};

export const Weather3DScene: React.FC<Weather3DSceneProps> = ({
  mode,
  fiveYearTab,
  monthlyClimate,
  fiveYearData,
  hoveredMonthIdx,
  onHoverMonth,
  reducedMotion,
}) => {
  const initialCam: [number, number, number] =
    mode === 'history' ? [-0.6, 4.35, -3.6] : [-4.8, 4.15, 11.8];

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: initialCam, fov: 44, near: 0.1, far: 90 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', background: '#031109' }}
    >
      <color attach="background" args={['#031109']} />
      <fog attach="fog" args={['#031109', 15, 42]} />

      <ambientLight intensity={0.72} color="#dcfce7" />
      <directionalLight position={[6, 12, 10]} intensity={1.35} color="#ffffff" />
      <pointLight position={[-6, 6, 4]} intensity={1.1} color="#34d399" />
      <pointLight position={[0, 6, -12]} intensity={1.15} color="#60a5fa" />

      <EmeraldFloorGrid width={40} depth={52} y={0} />
      <AtmosphericSpores count={170} reducedMotion={reducedMotion} />
      <RainStreaks3D count={105} spreadX={18} spreadZ={26} height={9.5} reducedMotion={reducedMotion} />

      <MonthlyTowersStage
        data={monthlyClimate}
        hoveredIdx={hoveredMonthIdx}
        onHover={onHoverMonth}
        reducedMotion={reducedMotion}
      />

      {fiveYearData && (
        <FiveYearRibbonsStage
          fiveYearData={fiveYearData}
          tab={fiveYearTab}
          reducedMotion={reducedMotion}
        />
      )}

      <CameraDirector mode={mode} reducedMotion={reducedMotion} />
    </Canvas>
  );
};

export default Weather3DScene;
