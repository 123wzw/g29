export interface StressTensor {
  xx: number;
  yy: number;
  zz: number;
  xy: number;
  xz: number;
  yz: number;
}

export interface FaultParams {
  length: number;
  depth: number;
  strike: number;
  dip: number;
  slipRate: number;
  rigidity: number;
  frictionCoeff: number;
  porePressure: number;
}

export interface ParticleData {
  position: Float32Array;
  velocity: Float32Array;
  stress: Float32Array;
  displacement: Float32Array;
}

export interface SimulationState {
  currentYear: number;
  targetYear: number;
  isPlaying: boolean;
  playSpeed: number;
  particleCount: number;
  timeStep: number;
}

export interface UIRenderParams {
  showGrid: boolean;
  showFaultLines: boolean;
  showCrossSections: boolean;
  colorMode: 'stress' | 'depth' | 'velocity';
  particleSize: number;
  stressMin: number;
  stressMax: number;
  bloomIntensity: number;
}

export interface CrossSectionPlane {
  name: string;
  normal: [number, number, number];
  position: [number, number, number];
  visible: boolean;
}

export const DEFAULT_FAULT_PARAMS: FaultParams = {
  length: 200,
  depth: 50,
  strike: 0,
  dip: 90,
  slipRate: 35,
  rigidity: 30e9,
  frictionCoeff: 0.6,
  porePressure: 0.4,
};

export const DEFAULT_SIMULATION_STATE: SimulationState = {
  currentYear: 0,
  targetYear: 0,
  isPlaying: false,
  playSpeed: 1,
  particleCount: 100000,
  timeStep: 0.016,
};

export const DEFAULT_RENDER_PARAMS: UIRenderParams = {
  showGrid: true,
  showFaultLines: true,
  showCrossSections: false,
  colorMode: 'stress',
  particleSize: 0.8,
  stressMin: 0,
  stressMax: 10,
  bloomIntensity: 1.5,
};

export const DEFAULT_CROSS_SECTIONS: CrossSectionPlane[] = [
  { name: 'X-Z 剖面', normal: [0, 1, 0], position: [0, 0, 0], visible: false },
  { name: 'Y-Z 剖面', normal: [1, 0, 0], position: [0, 0, 0], visible: false },
  { name: 'X-Y 剖面', normal: [0, 0, 1], position: [0, 0, 0], visible: false },
];

export type ColorMode = 'stress' | 'depth' | 'velocity';

export interface EarthquakeEvent {
  id: string;
  year: number;
  position: [number, number, number];
  magnitude: number;
  affectedParticleIndices: number[];
  stressValue: number;
}

export const DEFAULT_EARTHQUAKE_THRESHOLD = 8;
