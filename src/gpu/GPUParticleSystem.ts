import * as THREE from 'three';
import { ParticleData, FaultParams, EarthquakeEvent } from '../types';
import { renderVertexShader, renderFragmentShader } from '../shaders';
import { GeomechanicsSolver } from '../geology/GeomechanicsSolver';

export class GPUParticleSystem {
  private particleCount: number;
  private faultParams: FaultParams;
  private solver: GeomechanicsSolver;
  private particleData: ParticleData | null = null;

  private geometry: THREE.BufferGeometry | null = null;
  private material: THREE.ShaderMaterial | null = null;
  private points: THREE.Points | null = null;

  private positionBuffer: Float32Array | null = null;
  private velocityBuffer: Float32Array | null = null;
  private stressBuffer: Float32Array | null = null;
  private highlightBuffer: Float32Array | null = null;
  private initialPositions: Float32Array | null = null;

  private uniforms: {
    u_particleSize: { value: number };
    u_colorMode: { value: number };
    u_stressMin: { value: number };
    u_stressMax: { value: number };
    u_time: { value: number };
    u_highlightIntensity: { value: number };
  } | null = null;

  constructor(params: FaultParams, particleCount: number = 100000, earthquakeThreshold: number = 8) {
    this.faultParams = { ...params };
    this.particleCount = particleCount;
    this.solver = new GeomechanicsSolver(params, particleCount, earthquakeThreshold);
    this.initialize();
  }

  private initialize(): void {
    this.particleData = this.solver.initializeParticles(this.particleCount);

    this.positionBuffer = this.particleData.position;
    this.velocityBuffer = this.particleData.velocity;
    this.stressBuffer = this.particleData.stress;
    this.highlightBuffer = new Float32Array(this.particleCount);
    this.initialPositions = new Float32Array(this.particleData.position);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.positionBuffer, 3)
    );
    this.geometry.setAttribute(
      'a_velocity',
      new THREE.BufferAttribute(this.velocityBuffer, 3)
    );
    this.geometry.setAttribute(
      'a_stress',
      new THREE.BufferAttribute(this.stressBuffer, 3)
    );
    this.geometry.setAttribute(
      'a_highlight',
      new THREE.BufferAttribute(this.highlightBuffer, 1)
    );

    this.uniforms = {
      u_particleSize: { value: 0.8 },
      u_colorMode: { value: 0 },
      u_stressMin: { value: 0 },
      u_stressMax: { value: 10 },
      u_time: { value: 0 },
      u_highlightIntensity: { value: 0 },
    };

    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: this.uniforms,
      vertexShader: renderVertexShader,
      fragmentShader: renderFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
  }

  update(
    currentYear: number,
    deltaTime: number,
    playSpeed: number
  ): { earthquakeEvent: boolean; earthquakeEvents: EarthquakeEvent[] } {
    if (!this.particleData) return { earthquakeEvent: false, earthquakeEvents: [] };

    const result = this.solver.step(
      this.particleData,
      currentYear,
      deltaTime,
      playSpeed
    );

    if (this.geometry) {
      const posAttr = this.geometry.getAttribute('position') as THREE.BufferAttribute;
      const velAttr = this.geometry.getAttribute('a_velocity') as THREE.BufferAttribute;
      const stressAttr = this.geometry.getAttribute('a_stress') as THREE.BufferAttribute;
      const highlightAttr = this.geometry.getAttribute('a_highlight') as THREE.BufferAttribute;

      posAttr.needsUpdate = true;
      velAttr.needsUpdate = true;
      stressAttr.needsUpdate = true;
      highlightAttr.needsUpdate = true;
    }

    if (this.uniforms) {
      this.uniforms.u_time.value += deltaTime;
    }

    return {
      earthquakeEvent: result.earthquakeEvent,
      earthquakeEvents: result.earthquakeEvents,
    };
  }

  jumpToYear(targetYear: number): { earthquakeEventCount: number; earthquakeEvents: EarthquakeEvent[] } {
    if (!this.particleData || !this.initialPositions) return { earthquakeEventCount: 0, earthquakeEvents: [] };

    this.particleData.position.set(this.initialPositions);
    this.particleData.velocity.fill(0);
    this.particleData.displacement.fill(0);
    this.solver.reset();

    const initialStresses = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      const x = this.initialPositions[i * 3];
      const y = this.initialPositions[i * 3 + 1];
      const z = this.initialPositions[i * 3 + 2];

      const stress = this.solver['stressCalculator'].computeStress(x, y, z, 0, 0);
      const [s1, s2, s3] = this.solver['stressCalculator'].computePrincipalStresses(stress);
      const stressMag = Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
      const clampedStressMag = Math.min(stressMag, 15);
      const stressScale = stressMag > 0 ? clampedStressMag / stressMag : 1;

      initialStresses[i * 3] = s1 * stressScale;
      initialStresses[i * 3 + 1] = s2 * stressScale;
      initialStresses[i * 3 + 2] = s3 * stressScale;
    }
    this.particleData.stress.set(initialStresses);

    const result = this.solver.jumpToYear(this.particleData, targetYear);

    if (this.geometry) {
      const posAttr = this.geometry.getAttribute('position') as THREE.BufferAttribute;
      const velAttr = this.geometry.getAttribute('a_velocity') as THREE.BufferAttribute;
      const stressAttr = this.geometry.getAttribute('a_stress') as THREE.BufferAttribute;
      const highlightAttr = this.geometry.getAttribute('a_highlight') as THREE.BufferAttribute;

      posAttr.needsUpdate = true;
      velAttr.needsUpdate = true;
      stressAttr.needsUpdate = true;
      highlightAttr.needsUpdate = true;
    }

    return result;
  }

  setEarthquakeThreshold(threshold: number): void {
    this.solver.setEarthquakeThreshold(threshold);
  }

  highlightParticles(indices: number[], intensity: number = 1): void {
    if (!this.highlightBuffer) return;

    this.highlightBuffer.fill(0);
    for (const idx of indices) {
      if (idx >= 0 && idx < this.particleCount) {
        this.highlightBuffer[idx] = intensity;
      }
    }

    if (this.uniforms) {
      this.uniforms.u_highlightIntensity.value = intensity > 0 ? 1 : 0;
    }

    if (this.geometry) {
      const highlightAttr = this.geometry.getAttribute('a_highlight') as THREE.BufferAttribute;
      highlightAttr.needsUpdate = true;
    }
  }

  clearHighlight(): void {
    if (this.highlightBuffer) {
      this.highlightBuffer.fill(0);
    }
    if (this.uniforms) {
      this.uniforms.u_highlightIntensity.value = 0;
    }
    if (this.geometry) {
      const highlightAttr = this.geometry.getAttribute('a_highlight') as THREE.BufferAttribute;
      highlightAttr.needsUpdate = true;
    }
  }

  reset(): void {
    if (!this.particleData || !this.initialPositions) return;

    this.particleData.position.set(this.initialPositions);
    this.particleData.velocity.fill(0);
    this.particleData.displacement.fill(0);
    this.solver.reset();

    const initialStresses = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      const x = this.initialPositions[i * 3];
      const y = this.initialPositions[i * 3 + 1];
      const z = this.initialPositions[i * 3 + 2];

      const stress = this.solver['stressCalculator'].computeStress(x, y, z, 0, 0);
      const [s1, s2, s3] = this.solver['stressCalculator'].computePrincipalStresses(stress);

      initialStresses[i * 3] = s1;
      initialStresses[i * 3 + 1] = s2;
      initialStresses[i * 3 + 2] = s3;
    }
    this.particleData.stress.set(initialStresses);

    if (this.geometry) {
      const posAttr = this.geometry.getAttribute('position') as THREE.BufferAttribute;
      const velAttr = this.geometry.getAttribute('a_velocity') as THREE.BufferAttribute;
      const stressAttr = this.geometry.getAttribute('a_stress') as THREE.BufferAttribute;

      posAttr.needsUpdate = true;
      velAttr.needsUpdate = true;
      stressAttr.needsUpdate = true;
    }
  }

  getPoints(): THREE.Points {
    if (!this.points) {
      throw new Error('Particle system not initialized');
    }
    return this.points;
  }

  setParticleSize(size: number): void {
    if (this.uniforms) {
      this.uniforms.u_particleSize.value = size;
    }
  }

  setColorMode(mode: 'stress' | 'depth' | 'velocity'): void {
    if (!this.uniforms) return;

    const modeMap: Record<string, number> = {
      stress: 0,
      depth: 3,
      velocity: 4,
    };
    this.uniforms.u_colorMode.value = modeMap[mode] ?? 0;
  }

  setColorMap(index: number): void {
    if (this.uniforms) {
      this.uniforms.u_colorMode.value = index % 5;
    }
  }

  setStressRange(min: number, max: number): void {
    if (this.uniforms) {
      this.uniforms.u_stressMin.value = min;
      this.uniforms.u_stressMax.value = max;
    }
  }

  updateStressStats(): { min: number; max: number; avg: number } {
    if (!this.particleData) return { min: 0, max: 10, avg: 5 };
    return this.solver.getStressStats(this.particleData.stress);
  }

  getParticleCount(): number {
    return this.particleCount;
  }

  getParticleData(): ParticleData | null {
    return this.particleData;
  }

  updateParams(params: Partial<FaultParams>): void {
    this.faultParams = { ...this.faultParams, ...params };
    this.solver.updateParams(params);
  }

  dispose(): void {
    if (this.geometry) {
      this.geometry.dispose();
    }
    if (this.material) {
      this.material.dispose();
    }
    this.particleData = null;
    this.positionBuffer = null;
    this.velocityBuffer = null;
    this.stressBuffer = null;
    this.initialPositions = null;
  }
}
