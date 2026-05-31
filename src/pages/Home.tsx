import { useEffect, useCallback, useState } from 'react';
import { Scene } from '../scene/Scene';
import { TopBar } from '../components/TopBar';
import { TimeSlider } from '../components/TimeSlider';
import { ControlPanel } from '../components/ControlPanel';
import { InfoPanel } from '../components/InfoPanel';
import { useSimulationStore } from '../store/useSimulationStore';
import { TimeStepper } from '../geology/TimeStepper';
import { GPUParticleSystem } from '../gpu/GPUParticleSystem';

export default function Home() {
  const { simulation, setCurrentYear, setIsPlaying } = useSimulationStore();
  const [timeStepper] = useState(() => new TimeStepper(0));
  const [particleSystem, setParticleSystem] = useState<GPUParticleSystem | null>(null);

  const handleParticleSystemReady = useCallback((system: GPUParticleSystem) => {
    setParticleSystem(system);
  }, []);

  useEffect(() => {
    if (simulation.isPlaying) {
      timeStepper.start();
    } else {
      timeStepper.stop();
    }
  }, [simulation.isPlaying, timeStepper]);

  useEffect(() => {
    timeStepper.setPlaySpeed(simulation.playSpeed);
  }, [simulation.playSpeed, timeStepper]);

  useEffect(() => {
    let animationId: number;

    const animate = () => {
      const { deltaTime, currentYear, reachedTarget } = timeStepper.update();

      if (simulation.isPlaying || Math.abs(currentYear - simulation.currentYear) > 0.1) {
        setCurrentYear(currentYear);

        if (!simulation.isPlaying && reachedTarget) {
          setIsPlaying(false);
        }
      }

      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [simulation.isPlaying, simulation.currentYear, timeStepper, setCurrentYear, setIsPlaying]);

  useEffect(() => {
    if (!simulation.isPlaying) {
      timeStepper.setCurrentTime(simulation.targetYear);
    }
  }, [simulation.targetYear, simulation.isPlaying, timeStepper]);

  return (
    <div className="w-screen h-screen overflow-hidden relative bg-[#0a1628]">
      <Scene onParticleSystemReady={handleParticleSystemReady} />

      <TopBar />

      <InfoPanel />

      <ControlPanel />

      <TimeSlider />

      <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
        <div className="bg-black/30 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10">
          <span className="text-xs text-gray-400">
            鼠标: 旋转视角 | 滚轮: 缩放 | 右键: 平移
          </span>
        </div>
      </div>
    </div>
  );
}
