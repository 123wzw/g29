import { FaultParams } from '../types';

export class FaultModel {
  private params: FaultParams;

  constructor(params: FaultParams) {
    this.params = { ...params };
  }

  updateParams(params: Partial<FaultParams>): void {
    this.params = { ...this.params, ...params };
  }

  getParams(): FaultParams {
    return { ...this.params };
  }

  getFaultPlanePoints(resolution: number = 100): Float32Array {
    const { length, depth, dip, strike } = this.params;
    const points = new Float32Array(resolution * 3);

    const dipRad = (dip * Math.PI) / 180;
    const strikeRad = (strike * Math.PI) / 180;

    for (let i = 0; i < resolution; i++) {
      const t = i / (resolution - 1);
      const z = (t - 0.5) * length;
      const y = -Math.sin(dipRad) * depth * 0.5;
      const x = Math.cos(dipRad) * depth * 0.5 * Math.sin(strikeRad);

      points[i * 3] = x;
      points[i * 3 + 1] = y;
      points[i * 3 + 2] = z * Math.cos(strikeRad);
    }

    return points;
  }

  generateParticlePositions(count: number): Float32Array {
    const positions = new Float32Array(count * 3);
    const { length, depth } = this.params;
    const halfLength = length / 2;
    const halfWidth = 60;

    for (let i = 0; i < count; i++) {
      const rand1 = Math.random();
      const rand2 = Math.random();
      const rand3 = Math.random();

      const x = (rand1 - 0.5) * halfWidth * 2;
      const y = -rand2 * depth;
      const z = (rand3 - 0.5) * length;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }

    return positions;
  }

  getDistanceToFault(x: number, y: number, z: number): number {
    return Math.abs(x);
  }

  getDepthFactor(y: number): number {
    const { depth } = this.params;
    return Math.max(0, 1 - Math.abs(y) / depth);
  }

  getSlipInfluence(x: number, y: number): number {
    const distToFault = this.getDistanceToFault(x, y, 0);
    const depthFactor = this.getDepthFactor(y);
    const decayFactor = Math.exp(-distToFault / 20);
    return decayFactor * depthFactor;
  }

  getFaultTrace(): { x: number; z: number }[] {
    const { length, strike } = this.params;
    const halfLength = length / 2;
    const strikeRad = (strike * Math.PI) / 180;

    const points: { x: number; z: number }[] = [];
    const segments = 50;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const z = (t - 0.5) * length;
      const x = 0;
      points.push({
        x: x * Math.cos(strikeRad) - z * Math.sin(strikeRad),
        z: x * Math.sin(strikeRad) + z * Math.cos(strikeRad),
      });
    }

    return points;
  }
}
