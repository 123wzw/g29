import { StressTensor as IStressTensor, FaultParams } from '../types';

export class StressTensorCalculator {
  private faultParams: FaultParams;

  constructor(params: FaultParams) {
    this.faultParams = { ...params };
  }

  updateParams(params: Partial<FaultParams>): void {
    this.faultParams = { ...this.faultParams, ...params };
  }

  computeStress(
    x: number,
    y: number,
    z: number,
    year: number,
    accumulatedStrain: number
  ): IStressTensor {
    const { slipRate, rigidity, frictionCoeff, porePressure } = this.faultParams;

    const distToFault = Math.abs(x);
    const depth = Math.abs(y);
    const depthFactor = Math.max(0, 1 - depth / 50);
    const lateralDecay = Math.exp(-distToFault / 25);

    const tectonicLoading = (year * slipRate * 1e-3) / 100;
    const elasticStress = rigidity * accumulatedStrain * 1e-6;

    const normalStress = this.computeNormalStress(depth, tectonicLoading, lateralDecay);
    const shearStress = this.computeShearStress(depth, elasticStress, lateralDecay, depthFactor);

    const effectiveNormalStress = normalStress * (1 - porePressure);
    const faultStrength = frictionCoeff * effectiveNormalStress;

    const stressRatio = Math.min(shearStress / Math.max(faultStrength, 0.001), 2);

    return {
      xx: normalStress * (1 + 0.2 * Math.sin(year * 0.01)),
      yy: normalStress * 0.8,
      zz: normalStress * 1.2,
      xy: shearStress * 0.3 * depthFactor,
      xz: shearStress * stressRatio,
      yz: shearStress * 0.2 * Math.sin(z * 0.1),
    };
  }

  private computeNormalStress(
    depth: number,
    tectonicLoading: number,
    lateralDecay: number
  ): number {
    const lithostatic = 2.7 * 9.81 * depth * 1e-3;
    const tectonicComponent = tectonicLoading * 10 * lateralDecay;
    return lithostatic + tectonicComponent;
  }

  private computeShearStress(
    depth: number,
    elasticStress: number,
    lateralDecay: number,
    depthFactor: number
  ): number {
    const baseShear = elasticStress * lateralDecay * depthFactor;
    const depthScaling = Math.min(depth / 15, 1);
    return baseShear * depthScaling * 5;
  }

  computePrincipalStresses(stress: IStressTensor): [number, number, number] {
    const { xx, yy, zz, xy, xz, yz } = stress;

    const I1 = xx + yy + zz;
    const I2 = xx * yy + xx * zz + yy * zz - xy * xy - xz * xz - yz * yz;
    const I3 =
      xx * yy * zz + 2 * xy * xz * yz - xx * yz * yz - yy * xz * xz - zz * xy * xy;

    const p = I1 / 3;
    const q = (I1 * I1 - 3 * I2) / 9;
    const r = (2 * I1 * I1 * I1 - 9 * I1 * I2 + 27 * I3) / 54;
    const phi = Math.acos(r / Math.pow(q, 1.5));

    const s1 = p + 2 * Math.sqrt(q) * Math.cos(phi / 3);
    const s2 = p + 2 * Math.sqrt(q) * Math.cos((phi + 2 * Math.PI) / 3);
    const s3 = p + 2 * Math.sqrt(q) * Math.cos((phi + 4 * Math.PI) / 3);

    return [s1, s2, s3].sort((a, b) => b - a) as [number, number, number];
  }

  computeStressMagnitude(stress: IStressTensor): number {
    const [s1, s2, s3] = this.computePrincipalStresses(stress);
    return Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
  }

  computeCoulombFailure(stress: IStressTensor): number {
    const [s1, , s3] = this.computePrincipalStresses(stress);
    const { frictionCoeff, porePressure } = this.faultParams;

    const effectiveS1 = s1 * (1 - porePressure);
    const effectiveS3 = s3 * (1 - porePressure);

    const mu = frictionCoeff;
    const tau = (effectiveS1 - effectiveS3) / 2;
    const sigma = (effectiveS1 + effectiveS3) / 2;

    const failureCriterion = tau - mu * sigma;
    return failureCriterion;
  }

  static computeStressMagnitudeFromArray(stress: Float32Array, offset: number): number {
    const s1 = stress[offset];
    const s2 = stress[offset + 1];
    const s3 = stress[offset + 2];
    return Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
  }
}
