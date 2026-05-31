import { FaultParams, ParticleData, EarthquakeEvent } from '../types';
import { FaultModel } from './FaultModel';
import { StressTensorCalculator } from './StressTensor';

export class GeomechanicsSolver {
  private faultModel: FaultModel;
  private stressCalculator: StressTensorCalculator;
  private accumulatedStrain: Float32Array;
  private particleCount: number;
  private earthquakeThreshold: number;
  private lastEarthquakeYear: number = -100;
  private eventCooldown: number = 30;

  constructor(params: FaultParams, particleCount: number, earthquakeThreshold: number = 8) {
    this.faultModel = new FaultModel(params);
    this.stressCalculator = new StressTensorCalculator(params);
    this.particleCount = particleCount;
    this.accumulatedStrain = new Float32Array(particleCount);
    this.earthquakeThreshold = earthquakeThreshold;
  }

  setEarthquakeThreshold(threshold: number): void {
    this.earthquakeThreshold = threshold;
  }

  private detectEarthquakeEvents(
    positions: Float32Array,
    stresses: Float32Array,
    year: number,
    overThresholdIndices: number[]
  ): EarthquakeEvent[] {
    if (overThresholdIndices.length === 0) return [];
    if (year - this.lastEarthquakeYear < this.eventCooldown) return [];

    const events: EarthquakeEvent[] = [];
    const usedIndices = new Set<number>();
    const clusterRadius = 15;

    for (const seedIdx of overThresholdIndices) {
      if (usedIndices.has(seedIdx)) continue;

      const cluster: number[] = [];
      const queue: number[] = [seedIdx];

      while (queue.length > 0) {
        const idx = queue.shift()!;
        if (usedIndices.has(idx)) continue;
        usedIndices.add(idx);
        cluster.push(idx);

        const ix = positions[idx * 3];
        const iy = positions[idx * 3 + 1];
        const iz = positions[idx * 3 + 2];

        for (const otherIdx of overThresholdIndices) {
          if (usedIndices.has(otherIdx)) continue;
          const ox = positions[otherIdx * 3];
          const oy = positions[otherIdx * 3 + 1];
          const oz = positions[otherIdx * 3 + 2];
          const dist = Math.sqrt(
            (ix - ox) * (ix - ox) + (iy - oy) * (iy - oy) + (iz - oz) * (iz - oz)
          );
          if (dist < clusterRadius) {
            queue.push(otherIdx);
          }
        }
      }

      if (cluster.length >= 30) {
        let sumX = 0, sumY = 0, sumZ = 0, sumStress = 0;
        for (const idx of cluster) {
          sumX += positions[idx * 3];
          sumY += positions[idx * 3 + 1];
          sumZ += positions[idx * 3 + 2];
          const s1 = stresses[idx * 3];
          const s2 = stresses[idx * 3 + 1];
          const s3 = stresses[idx * 3 + 2];
          sumStress += Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
        }
        const avgStress = sumStress / cluster.length;
        const magnitude = Math.min(10, 5 + Math.log10(cluster.length) + avgStress * 0.3);

        events.push({
          id: `eq_${year.toFixed(0)}_${events.length}`,
          year,
          position: [sumX / cluster.length, sumY / cluster.length, sumZ / cluster.length],
          magnitude,
          affectedParticleIndices: [...cluster],
          stressValue: avgStress,
        });
      }
    }

    if (events.length > 0) {
      this.lastEarthquakeYear = year;
    }

    return events;
  }

  initializeParticles(count: number): ParticleData {
    this.particleCount = count;
    this.accumulatedStrain = new Float32Array(count);

    const positions = this.faultModel.generateParticlePositions(count);
    const velocities = new Float32Array(count * 3);
    const stresses = new Float32Array(count * 3);
    const displacements = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];

      const stress = this.stressCalculator.computeStress(x, y, z, 0, 0);
      const [s1, s2, s3] = this.stressCalculator.computePrincipalStresses(stress);

      stresses[i * 3] = s1;
      stresses[i * 3 + 1] = s2;
      stresses[i * 3 + 2] = s3;

      this.accumulatedStrain[i] = 0;
    }

    return {
      position: positions,
      velocity: velocities,
      stress: stresses,
      displacement: displacements,
    };
  }

  step(
    particleData: ParticleData,
    currentYear: number,
    deltaTime: number,
    playSpeed: number
  ): { updated: boolean; earthquakeEvent: boolean; earthquakeEvents: EarthquakeEvent[] } {
    const { position, velocity, stress, displacement } = particleData;
    const { slipRate } = this.faultModel.getParams();
    const yearIncrement = Math.min(deltaTime * playSpeed * 2, 2);

    const BOUNDARY_X = 80;
    const BOUNDARY_Z = 120;
    const BOUNDARY_Y_MIN = -55;
    const BOUNDARY_Y_MAX = 5;
    const MAX_DISPLACEMENT = 2;

    let maxStressChange = 0;
    let earthquakeEvent = false;
    const overThresholdIndices: number[] = [];

    for (let i = 0; i < this.particleCount; i++) {
      const i3 = i * 3;
      let x = position[i3];
      let y = position[i3 + 1];
      let z = position[i3 + 2];

      const slipInfluence = this.faultModel.getSlipInfluence(x, y);
      const depthFactor = this.faultModel.getDepthFactor(y);

      const tectonicStrain = (yearIncrement * slipRate * 1e-3) / 100;
      this.accumulatedStrain[i] += tectonicStrain * slipInfluence;
      this.accumulatedStrain[i] = Math.min(this.accumulatedStrain[i], 5);

      const currentStress = this.stressCalculator.computeStress(
        x,
        y,
        z,
        currentYear,
        this.accumulatedStrain[i]
      );

      const failure = this.stressCalculator.computeCoulombFailure(currentStress);
      const stressThreshold = 0.8;

      if (failure > stressThreshold && depthFactor > 0.3) {
        this.accumulatedStrain[i] *= 0.3;
        earthquakeEvent = true;

        const suddenSlip = Math.min((Math.random() * 2 + 0.5) * slipInfluence, MAX_DISPLACEMENT);
        displacement[i3] += suddenSlip * Math.sign(x || 1);
      }

      const [s1, s2, s3] = this.stressCalculator.computePrincipalStresses(currentStress);
      const stressMag = Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
      const clampedStressMag = Math.min(stressMag, 15);
      const stressScale = stressMag > 0 ? clampedStressMag / stressMag : 1;

      const newS1 = s1 * stressScale;
      const newS2 = s2 * stressScale;
      const newS3 = s3 * stressScale;

      const oldStressMag = Math.sqrt(
        stress[i3] * stress[i3] +
        stress[i3 + 1] * stress[i3 + 1] +
        stress[i3 + 2] * stress[i3 + 2]
      );
      maxStressChange = Math.max(maxStressChange, Math.abs(clampedStressMag - oldStressMag));

      if (clampedStressMag > this.earthquakeThreshold && depthFactor > 0.3) {
        overThresholdIndices.push(i);
      }

      stress[i3] = newS1;
      stress[i3 + 1] = newS2;
      stress[i3 + 2] = newS3;

      const elasticDeformation = this.accumulatedStrain[i] * 10 * slipInfluence;
      let vx = elasticDeformation * Math.sign(x || 1) * 0.1;
      let vy = currentStress.xy * 0.01 * depthFactor;
      let vz = currentStress.xz * 0.005;

      const velMag = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (velMag > 5) {
        const velScale = 5 / velMag;
        vx *= velScale;
        vy *= velScale;
        vz *= velScale;
      }

      velocity[i3] = vx;
      velocity[i3 + 1] = vy;
      velocity[i3 + 2] = vz;

      let dx = vx * yearIncrement;
      let dy = vy * yearIncrement;
      let dz = vz * yearIncrement;

      const dispMag = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dispMag > MAX_DISPLACEMENT) {
        const dispScale = MAX_DISPLACEMENT / dispMag;
        dx *= dispScale;
        dy *= dispScale;
        dz *= dispScale;
      }

      x += dx;
      y += dy;
      z += dz;

      x = Math.max(-BOUNDARY_X, Math.min(BOUNDARY_X, x));
      y = Math.max(BOUNDARY_Y_MIN, Math.min(BOUNDARY_Y_MAX, y));
      z = Math.max(-BOUNDARY_Z, Math.min(BOUNDARY_Z, z));

      position[i3] = x;
      position[i3 + 1] = y;
      position[i3 + 2] = z;

      displacement[i3] += dx;
      displacement[i3 + 1] += dy;
      displacement[i3 + 2] += dz;
    }

    const detectedEvents = this.detectEarthquakeEvents(
      position,
      stress,
      currentYear,
      overThresholdIndices
    );

    return {
      updated: maxStressChange > 1e-6,
      earthquakeEvent: earthquakeEvent || detectedEvents.length > 0,
      earthquakeEvents: detectedEvents,
    };
  }

  jumpToYear(
    particleData: ParticleData,
    targetYear: number
  ): { earthquakeEventCount: number; earthquakeEvents: EarthquakeEvent[] } {
    const { position, velocity, stress, displacement } = particleData;
    const { slipRate } = this.faultModel.getParams();

    const BOUNDARY_X = 80;
    const BOUNDARY_Z = 120;
    const BOUNDARY_Y_MIN = -55;
    const BOUNDARY_Y_MAX = 5;
    const MAX_DISPLACEMENT_PER_STEP = 3;
    const MAX_STEP_SIZE = 5;

    let earthquakeEventCount = 0;
    const allEarthquakeEvents: EarthquakeEvent[] = [];
    const totalSteps = Math.max(Math.ceil(targetYear / MAX_STEP_SIZE), 1);
    const stepSize = Math.min(targetYear / totalSteps, MAX_STEP_SIZE);

    for (let step = 0; step < totalSteps; step++) {
      const year = (step + 1) * stepSize;
      let hadEarthquake = false;
      const overThresholdIndices: number[] = [];

      for (let i = 0; i < this.particleCount; i++) {
        const i3 = i * 3;
        let x = position[i3];
        let y = position[i3 + 1];
        let z = position[i3 + 2];

        const distToFault = Math.abs(x);
        const slipInfluence = this.faultModel.getSlipInfluence(x, y);
        const depthFactor = this.faultModel.getDepthFactor(y);

        const tectonicStrain = (stepSize * slipRate * 1e-3) / 100;
        this.accumulatedStrain[i] += tectonicStrain * slipInfluence;
        this.accumulatedStrain[i] = Math.min(this.accumulatedStrain[i], 5);

        const currentStress = this.stressCalculator.computeStress(
          x,
          y,
          z,
          year,
          this.accumulatedStrain[i]
        );

        const failure = this.stressCalculator.computeCoulombFailure(currentStress);
        const stressThreshold = 0.8;

        if (failure > stressThreshold && depthFactor > 0.3) {
          this.accumulatedStrain[i] *= 0.3;
          hadEarthquake = true;

          const suddenSlip = Math.min((Math.random() * 2 + 0.5) * slipInfluence, MAX_DISPLACEMENT_PER_STEP);
          displacement[i3] += suddenSlip * Math.sign(x || 1);
        }

        const [s1, s2, s3] = this.stressCalculator.computePrincipalStresses(currentStress);
        const stressMag = Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
        const clampedStressMag = Math.min(stressMag, 15);
        const stressScale = stressMag > 0 ? clampedStressMag / stressMag : 1;

        if (clampedStressMag > this.earthquakeThreshold && depthFactor > 0.3) {
          overThresholdIndices.push(i);
        }

        stress[i3] = s1 * stressScale;
        stress[i3 + 1] = s2 * stressScale;
        stress[i3 + 2] = s3 * stressScale;

        const elasticDeformation = this.accumulatedStrain[i] * 10 * slipInfluence;
        let dx = elasticDeformation * Math.sign(x || 1) * stepSize * 0.1;
        let dy = currentStress.xy * 0.01 * depthFactor * stepSize;
        let dz = currentStress.xz * 0.005 * stepSize;

        const dispMag = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dispMag > MAX_DISPLACEMENT_PER_STEP) {
          const scale = MAX_DISPLACEMENT_PER_STEP / dispMag;
          dx *= scale;
          dy *= scale;
          dz *= scale;
        }

        x += dx;
        y += dy;
        z += dz;

        x = Math.max(-BOUNDARY_X, Math.min(BOUNDARY_X, x));
        y = Math.max(BOUNDARY_Y_MIN, Math.min(BOUNDARY_Y_MAX, y));
        z = Math.max(-BOUNDARY_Z, Math.min(BOUNDARY_Z, z));

        position[i3] = x;
        position[i3 + 1] = y;
        position[i3 + 2] = z;

        velocity[i3] = dx / Math.max(stepSize, 0.001);
        velocity[i3 + 1] = dy / Math.max(stepSize, 0.001);
        velocity[i3 + 2] = dz / Math.max(stepSize, 0.001);

        const velMag = Math.sqrt(
          velocity[i3] * velocity[i3] +
          velocity[i3 + 1] * velocity[i3 + 1] +
          velocity[i3 + 2] * velocity[i3 + 2]
        );
        if (velMag > 10) {
          const velScale = 10 / velMag;
          velocity[i3] *= velScale;
          velocity[i3 + 1] *= velScale;
          velocity[i3 + 2] *= velScale;
        }

        displacement[i3] += dx;
        displacement[i3 + 1] += dy;
        displacement[i3 + 2] += dz;
      }

      const detectedEvents = this.detectEarthquakeEvents(
        position,
        stress,
        year,
        overThresholdIndices
      );

      if (detectedEvents.length > 0) {
        allEarthquakeEvents.push(...detectedEvents);
      }

      if (hadEarthquake || detectedEvents.length > 0) {
        earthquakeEventCount++;
      }
    }

    return { earthquakeEventCount, earthquakeEvents: allEarthquakeEvents };
  }

  getStressStats(stress: Float32Array): { min: number; max: number; avg: number } {
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;

    for (let i = 0; i < this.particleCount; i++) {
      const mag = StressTensorCalculator.computeStressMagnitudeFromArray(stress, i * 3);
      min = Math.min(min, mag);
      max = Math.max(max, mag);
      sum += mag;
    }

    return {
      min,
      max,
      avg: sum / this.particleCount,
    };
  }

  updateParams(params: Partial<FaultParams>): void {
    this.faultModel.updateParams(params);
    this.stressCalculator.updateParams(params);
  }

  getFaultModel(): FaultModel {
    return this.faultModel;
  }

  reset(): void {
    this.accumulatedStrain.fill(0);
  }
}
