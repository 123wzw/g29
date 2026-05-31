import { useRef, useMemo, useEffect, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GPUParticleSystem } from '../gpu/GPUParticleSystem';
import { DEFAULT_FAULT_PARAMS, EarthquakeEvent, DEFAULT_EARTHQUAKE_THRESHOLD } from '../types';
import { useSimulationStore } from '../store/useSimulationStore';

interface FaultParticlesProps {
  particleCount?: number;
  particleSize?: number;
  colorMode?: 'stress' | 'depth' | 'velocity';
  colorMapIndex?: number;
  stressMin?: number;
  stressMax?: number;
  currentYear: number;
  isPlaying: boolean;
  playSpeed: number;
  onEarthquake?: () => void;
  onEarthquakeEvents?: (events: EarthquakeEvent[]) => void;
  onParticleSystemReady?: (system: GPUParticleSystem) => void;
}

export function FaultParticles({
  particleCount = 100000,
  particleSize = 0.8,
  colorMode = 'stress',
  colorMapIndex = 0,
  stressMin = 0,
  stressMax = 10,
  currentYear,
  isPlaying,
  playSpeed,
  onEarthquake,
  onEarthquakeEvents,
  onParticleSystemReady,
}: FaultParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const particleSystemRef = useRef<GPUParticleSystem | null>(null);
  const lastYearRef = useRef(0);
  const isJumpingRef = useRef(false);
  const { earthquakeThreshold, clearEarthquakeEvents } = useSimulationStore();

  const particleSystem = useMemo(() => {
    const system = new GPUParticleSystem(DEFAULT_FAULT_PARAMS, particleCount, earthquakeThreshold);
    return system;
  }, [particleCount, earthquakeThreshold]);

  useEffect(() => {
    particleSystemRef.current = particleSystem;
    if (onParticleSystemReady) {
      onParticleSystemReady(particleSystem);
    }
    return () => {
      particleSystem.dispose();
    };
  }, [particleSystem, onParticleSystemReady]);

  useEffect(() => {
    if (particleSystemRef.current) {
      particleSystemRef.current.setEarthquakeThreshold(earthquakeThreshold);
    }
  }, [earthquakeThreshold]);

  useEffect(() => {
    if (particleSystemRef.current) {
      particleSystemRef.current.setParticleSize(particleSize);
    }
  }, [particleSize]);

  useEffect(() => {
    if (particleSystemRef.current) {
      if (colorMapIndex > 0) {
        particleSystemRef.current.setColorMap(colorMapIndex - 1);
      } else {
        particleSystemRef.current.setColorMode(colorMode);
      }
    }
  }, [colorMode, colorMapIndex]);

  useEffect(() => {
    if (particleSystemRef.current) {
      particleSystemRef.current.setStressRange(stressMin, stressMax);
    }
  }, [stressMin, stressMax]);

  const handleJumpToYear = useCallback(async (targetYear: number) => {
    if (!particleSystemRef.current) return;

    isJumpingRef.current = true;
    clearEarthquakeEvents();

    const result = await particleSystemRef.current.jumpToYear(targetYear);

    if (result.earthquakeEvents.length > 0 && onEarthquakeEvents) {
      onEarthquakeEvents(result.earthquakeEvents);
    }

    if (result.earthquakeEventCount > 0 && onEarthquake) {
      onEarthquake();
    }

    lastYearRef.current = targetYear;
    isJumpingRef.current = false;
  }, [clearEarthquakeEvents, onEarthquakeEvents, onEarthquake]);

  useEffect(() => {
    if (!particleSystemRef.current) return;

    const yearDiff = Math.abs(currentYear - lastYearRef.current);
    if (yearDiff > 5 && !isPlaying) {
      handleJumpToYear(currentYear);
    }
  }, [currentYear, isPlaying, handleJumpToYear]);

  useFrame((_, delta) => {
    if (!particleSystemRef.current || !pointsRef.current) return;

    if (isPlaying && !isJumpingRef.current) {
      const result = particleSystemRef.current.update(
        currentYear,
        delta,
        playSpeed
      );

      if (result.earthquakeEvents.length > 0 && onEarthquakeEvents) {
        onEarthquakeEvents(result.earthquakeEvents);
      }

      if (result.earthquakeEvent && onEarthquake) {
        onEarthquake();
      }

      lastYearRef.current = currentYear;
    }

    if (!pointsRef.current.geometry.attributes.position.needsUpdate) {
      pointsRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  const points = particleSystem.getPoints();

  return <primitive ref={pointsRef} object={points} />;
}
