import { useRef, useState, useCallback, useEffect } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls as DreiOrbitControls, Grid } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FaultParticles } from './FaultParticles';
import { FaultLines } from './FaultLines';
import { StarField } from './StarField';
import { EarthquakeMarkers } from './EarthquakeMarkers';
import { EarthquakeTimeline } from '../components/EarthquakeTimeline';
import { useSimulationStore } from '../store/useSimulationStore';
import { GPUParticleSystem } from '../gpu/GPUParticleSystem';
import { CrossSectionPlane, EarthquakeEvent } from '../types';

type OrbitControlsImpl = OrbitControls;

interface ControlsWrapperProps {
  onControlsReady: (controls: OrbitControlsImpl | null) => void;
  flyToTarget: THREE.Vector3 | null;
  onFlyComplete: () => void;
}

function ControlsWrapper({ onControlsReady, flyToTarget, onFlyComplete }: ControlsWrapperProps) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const isFlyingRef = useRef(false);
  const flyProgressRef = useRef(0);
  const startPosRef = useRef(new THREE.Vector3());
  const startTargetRef = useRef(new THREE.Vector3());
  const endPosRef = useRef(new THREE.Vector3());
  const endTargetRef = useRef(new THREE.Vector3());

  useEffect(() => {
    if (controlsRef.current) {
      onControlsReady(controlsRef.current as OrbitControlsImpl);
    }
    return () => {
      onControlsReady(null);
    };
  }, [onControlsReady]);

  useEffect(() => {
    if (flyToTarget && controlsRef.current) {
      isFlyingRef.current = true;
      flyProgressRef.current = 0;

      startPosRef.current.copy(camera.position);
      startTargetRef.current.copy(controlsRef.current.target);

      const offset = new THREE.Vector3(30, 20, 30);
      endPosRef.current.copy(flyToTarget).add(offset);
      endTargetRef.current.copy(flyToTarget);
    }
  }, [flyToTarget, camera.position]);

  useFrame((_, delta) => {
    if (!isFlyingRef.current || !controlsRef.current) return;

    flyProgressRef.current += delta * 1.5;
    const t = Math.min(flyProgressRef.current, 1);
    const easeT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    camera.position.lerpVectors(startPosRef.current, endPosRef.current, easeT);
    controlsRef.current.target.lerpVectors(startTargetRef.current, endTargetRef.current, easeT);
    controlsRef.current.update();

    if (t >= 1) {
      isFlyingRef.current = false;
      onFlyComplete();
    }
  });

  return (
    <DreiOrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.05}
      minDistance={20}
      maxDistance={400}
      maxPolarAngle={Math.PI / 2 - 0.1}
      enablePan={true}
      enableRotate={true}
      enableZoom={true}
      target={[0, -10, 0]}
      makeDefault
    />
  );
}

interface SceneProps {
  onParticleSystemReady?: (system: GPUParticleSystem) => void;
}

export function Scene({ onParticleSystemReady }: SceneProps) {
  const {
    simulation,
    renderParams,
    crossSections,
    stressStats,
    earthquakeEvents,
    selectedEarthquakeId,
    showEarthquakeMarkers,
    setStressStats,
    addEarthquakeEvents,
    setSelectedEarthquakeId,
    setIsPlaying,
    setCurrentYear,
  } = useSimulationStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [particleSystem, setParticleSystem] = useState<GPUParticleSystem | null>(null);
  const [earthquakeFlash, setEarthquakeFlash] = useState(false);
  const [flyToTarget, setFlyToTarget] = useState<THREE.Vector3 | null>(null);
  const cameraResetKey = useRef(0);

  const handleControlsReady = useCallback((controls: OrbitControlsImpl | null) => {
    controlsRef.current = controls;
  }, []);

  const resetCamera = useCallback(() => {
    if (controlsRef.current) {
      controlsRef.current.target.set(0, -10, 0);
      controlsRef.current.update();
    }
  }, []);

  useEffect(() => {
    cameraResetKey.current += 1;
    const timer = setTimeout(() => {
      resetCamera();
    }, 50);
    return () => clearTimeout(timer);
  }, [crossSections, resetCamera]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r') {
        resetCamera();
      }
      if (e.key === 'Escape') {
        setSelectedEarthquakeId(null);
        if (particleSystem) {
          particleSystem.clearHighlight();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resetCamera, setSelectedEarthquakeId, particleSystem]);

  const handleParticleSystemReady = useCallback(
    (system: GPUParticleSystem) => {
      setParticleSystem(system);
      if (onParticleSystemReady) {
        onParticleSystemReady(system);
      }
    },
    [onParticleSystemReady]
  );

  const handleEarthquake = useCallback(() => {
    setEarthquakeFlash(true);
    setTimeout(() => setEarthquakeFlash(false), 200);
  }, []);

  const handleEarthquakeEvents = useCallback(
    (events: EarthquakeEvent[]) => {
      addEarthquakeEvents(events);
    },
    [addEarthquakeEvents]
  );

  const flyToEarthquake = useCallback(
    (event: EarthquakeEvent) => {
      setIsPlaying(false);
      setCurrentYear(event.year);
      setSelectedEarthquakeId(event.id);

      if (particleSystem) {
        particleSystem.highlightParticles(event.affectedParticleIndices, 1);
      }

      const target = new THREE.Vector3(event.position[0], event.position[1], event.position[2]);
      setFlyToTarget(target);
    },
    [setIsPlaying, setCurrentYear, setSelectedEarthquakeId, particleSystem]
  );

  const handleFlyComplete = useCallback(() => {
    setFlyToTarget(null);
  }, []);

  const handleTimelineEventClick = useCallback(
    (event: EarthquakeEvent) => {
      if (selectedEarthquakeId === event.id) {
        setSelectedEarthquakeId(null);
        if (particleSystem) {
          particleSystem.clearHighlight();
        }
      } else {
        flyToEarthquake(event);
      }
    },
    [selectedEarthquakeId, setSelectedEarthquakeId, particleSystem, flyToEarthquake]
  );

  const handleMarkerClick = useCallback(
    (event: EarthquakeEvent) => {
      handleTimelineEventClick(event);
    },
    [handleTimelineEventClick]
  );

  useEffect(() => {
    if (particleSystem && simulation.currentYear % 10 < 0.1) {
      const stats = particleSystem.updateStressStats();
      setStressStats(stats);
    }
  }, [particleSystem, simulation.currentYear, setStressStats]);

  const colorMapIndex = ['stress', 'depth', 'velocity'].indexOf(renderParams.colorMode);

  const visibleEvents = earthquakeEvents.filter((e) => e.year <= simulation.currentYear);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      {earthquakeFlash && (
        <div className="absolute inset-0 bg-red-500 opacity-20 pointer-events-none z-10 animate-pulse" />
      )}

      <Canvas
        camera={{ position: [120, 80, 120], fov: 60, near: 0.1, far: 2000 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        dpr={[1, 2]}
        style={{ background: 'linear-gradient(to bottom, #0a1628 0%, #1a0a1a 50%, #0d0d1a 100%)' }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[50, 100, 50]} intensity={0.8} color="#ffffff" />
        <pointLight position={[-50, 50, -50]} intensity={0.3} color="#4a9eff" />
        <pointLight position={[50, -30, 50]} intensity={0.2} color="#ff6b35" />

        <StarField count={3000} radius={800} />

        {renderParams.showGrid && (
          <Grid
            args={[200, 50]}
            position={[0, -0.1, 0]}
            cellSize={4}
            cellThickness={0.5}
            cellColor="#2a3a4a"
            sectionSize={20}
            sectionThickness={1}
            sectionColor="#4a5a6a"
            fadeDistance={300}
            fadeStrength={1}
            followCamera={false}
          />
        )}

        <FaultLines
          showFaultLines={renderParams.showFaultLines}
          crossSections={crossSections as CrossSectionPlane[]}
        />

        <FaultParticles
          particleCount={simulation.particleCount}
          particleSize={renderParams.particleSize}
          colorMode={renderParams.colorMode}
          colorMapIndex={colorMapIndex >= 0 ? colorMapIndex : 0}
          stressMin={renderParams.stressMin}
          stressMax={renderParams.stressMax}
          currentYear={simulation.currentYear}
          isPlaying={simulation.isPlaying}
          playSpeed={simulation.playSpeed}
          onEarthquake={handleEarthquake}
          onEarthquakeEvents={handleEarthquakeEvents}
          onParticleSystemReady={handleParticleSystemReady}
        />

        {showEarthquakeMarkers && visibleEvents.length > 0 && (
          <EarthquakeMarkers
            events={visibleEvents}
            selectedId={selectedEarthquakeId}
            onMarkerClick={handleMarkerClick}
          />
        )}

        <ControlsWrapper
          onControlsReady={handleControlsReady}
          flyToTarget={flyToTarget}
          onFlyComplete={handleFlyComplete}
        />

        <EffectComposer>
          <Bloom
            luminanceThreshold={0.2}
            luminanceSmoothing={0.9}
            intensity={renderParams.bloomIntensity}
            mipmapBlur
          />
          <Vignette offset={0.5} darkness={0.6} />
        </EffectComposer>
      </Canvas>

      <EarthquakeTimeline
        events={earthquakeEvents}
        selectedId={selectedEarthquakeId}
        onEventClick={handleTimelineEventClick}
        minYear={0}
        maxYear={1000}
      />
    </div>
  );
}
