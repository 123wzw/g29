import { create } from 'zustand';
import {
  SimulationState,
  UIRenderParams,
  FaultParams,
  CrossSectionPlane,
  EarthquakeEvent,
  DEFAULT_SIMULATION_STATE,
  DEFAULT_RENDER_PARAMS,
  DEFAULT_FAULT_PARAMS,
  DEFAULT_CROSS_SECTIONS,
  DEFAULT_EARTHQUAKE_THRESHOLD,
  ColorMode,
} from '../types';

interface SimulationStore {
  simulation: SimulationState;
  renderParams: UIRenderParams;
  faultParams: FaultParams;
  crossSections: CrossSectionPlane[];
  stressStats: { min: number; max: number; avg: number };
  earthquakeEvents: EarthquakeEvent[];
  selectedEarthquakeId: string | null;
  earthquakeThreshold: number;
  showEarthquakeMarkers: boolean;
  setCurrentYear: (year: number) => void;
  setTargetYear: (year: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setPlaySpeed: (speed: number) => void;
  setParticleCount: (count: number) => void;
  togglePlay: () => void;
  resetSimulation: () => void;
  setShowGrid: (show: boolean) => void;
  setShowFaultLines: (show: boolean) => void;
  setShowCrossSections: (show: boolean) => void;
  setColorMode: (mode: ColorMode) => void;
  setParticleSize: (size: number) => void;
  setStressRange: (min: number, max: number) => void;
  setBloomIntensity: (intensity: number) => void;
  toggleCrossSection: (index: number) => void;
  setStressStats: (stats: { min: number; max: number; avg: number }) => void;
  updateFaultParams: (params: Partial<FaultParams>) => void;
  addEarthquakeEvent: (event: EarthquakeEvent) => void;
  addEarthquakeEvents: (events: EarthquakeEvent[]) => void;
  setSelectedEarthquakeId: (id: string | null) => void;
  setEarthquakeThreshold: (threshold: number) => void;
  setShowEarthquakeMarkers: (show: boolean) => void;
  clearEarthquakeEvents: () => void;
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  simulation: { ...DEFAULT_SIMULATION_STATE },
  renderParams: { ...DEFAULT_RENDER_PARAMS },
  faultParams: { ...DEFAULT_FAULT_PARAMS },
  crossSections: [...DEFAULT_CROSS_SECTIONS],
  stressStats: { min: 0, max: 10, avg: 5 },
  earthquakeEvents: [],
  selectedEarthquakeId: null,
  earthquakeThreshold: DEFAULT_EARTHQUAKE_THRESHOLD,
  showEarthquakeMarkers: true,

  setCurrentYear: (year) =>
    set((state) => ({
      simulation: { ...state.simulation, currentYear: year },
    })),

  setTargetYear: (year) =>
    set((state) => ({
      simulation: { ...state.simulation, targetYear: year },
    })),

  setIsPlaying: (playing) =>
    set((state) => ({
      simulation: { ...state.simulation, isPlaying: playing },
    })),

  setPlaySpeed: (speed) =>
    set((state) => ({
      simulation: { ...state.simulation, playSpeed: speed },
    })),

  setParticleCount: (count) =>
    set((state) => ({
      simulation: { ...state.simulation, particleCount: count },
    })),

  togglePlay: () =>
    set((state) => ({
      simulation: {
        ...state.simulation,
        isPlaying: !state.simulation.isPlaying,
      },
    })),

  resetSimulation: () =>
    set(() => ({
      simulation: { ...DEFAULT_SIMULATION_STATE },
    })),

  setShowGrid: (show) =>
    set((state) => ({
      renderParams: { ...state.renderParams, showGrid: show },
    })),

  setShowFaultLines: (show) =>
    set((state) => ({
      renderParams: { ...state.renderParams, showFaultLines: show },
    })),

  setShowCrossSections: (show) =>
    set((state) => ({
      renderParams: { ...state.renderParams, showCrossSections: show },
    })),

  setColorMode: (mode) =>
    set((state) => ({
      renderParams: { ...state.renderParams, colorMode: mode },
    })),

  setParticleSize: (size) =>
    set((state) => ({
      renderParams: { ...state.renderParams, particleSize: size },
    })),

  setStressRange: (min, max) =>
    set((state) => ({
      renderParams: { ...state.renderParams, stressMin: min, stressMax: max },
    })),

  setBloomIntensity: (intensity) =>
    set((state) => ({
      renderParams: { ...state.renderParams, bloomIntensity: intensity },
    })),

  toggleCrossSection: (index) =>
    set((state) => {
      const newCrossSections = [...state.crossSections];
      newCrossSections[index] = {
        ...newCrossSections[index],
        visible: !newCrossSections[index].visible,
      };
      return { crossSections: newCrossSections };
    }),

  setStressStats: (stats) => set({ stressStats: stats }),

  updateFaultParams: (params) =>
    set((state) => ({
      faultParams: { ...state.faultParams, ...params },
    })),

  addEarthquakeEvent: (event) =>
    set((state) => {
      const exists = state.earthquakeEvents.some((e) => e.id === event.id);
      if (exists) return state;
      return {
        earthquakeEvents: [...state.earthquakeEvents, event].sort((a, b) => a.year - b.year),
      };
    }),

  addEarthquakeEvents: (events) =>
    set((state) => {
      const existingIds = new Set(state.earthquakeEvents.map((e) => e.id));
      const newEvents = events.filter((e) => !existingIds.has(e.id));
      return {
        earthquakeEvents: [...state.earthquakeEvents, ...newEvents].sort((a, b) => a.year - b.year),
      };
    }),

  setSelectedEarthquakeId: (id) => set({ selectedEarthquakeId: id }),

  setEarthquakeThreshold: (threshold) => set({ earthquakeThreshold: threshold }),

  setShowEarthquakeMarkers: (show) => set({ showEarthquakeMarkers: show }),

  clearEarthquakeEvents: () =>
    set({
      earthquakeEvents: [],
      selectedEarthquakeId: null,
    }),
}));
