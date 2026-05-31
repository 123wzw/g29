import { Play, Pause, RotateCcw, FastForward, Gauge } from 'lucide-react';
import { useSimulationStore } from '../store/useSimulationStore';

export function TopBar() {
  const { simulation, togglePlay, resetSimulation, setPlaySpeed, setIsPlaying } =
    useSimulationStore();

  const formatYear = (year: number) => {
    return `${Math.floor(year).toLocaleString()} 年`;
  };

  const getEvolutionStage = (year: number) => {
    if (year < 100) return { stage: '初始阶段', color: 'text-green-400' };
    if (year < 300) return { stage: '应力积累', color: 'text-yellow-400' };
    if (year < 500) return { stage: '断层蠕动', color: 'text-orange-400' };
    if (year < 700) return { stage: '能量积聚', color: 'text-red-400' };
    return { stage: '地震活动期', color: 'text-purple-400' };
  };

  const stage = getEvolutionStage(simulation.currentYear);

  return (
    <div className="absolute top-0 left-0 right-0 z-20">
      <div className="bg-gradient-to-b from-black/70 to-transparent backdrop-blur-sm px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div>
              <h1 className="text-2xl font-bold text-white tracking-wider">
                圣安德烈斯断层
                <span className="text-sm ml-2 text-blue-400">San Andreas Fault</span>
              </h1>
              <p className="text-xs text-gray-400 mt-1">
                3D 地质演化可视化系统 · 100,000 粒子 · GPU 加速
              </p>
            </div>

            <div className="h-10 w-px bg-gray-600" />

            <div className="text-center">
              <div className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                {formatYear(simulation.currentYear)}
              </div>
              <div className={`text-sm font-medium ${stage.color} mt-1`}>
                {stage.stage}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2">
              <Gauge size={16} className="text-blue-400" />
              <span className="text-sm text-gray-300">速度</span>
              <select
                value={simulation.playSpeed}
                onChange={(e) => setPlaySpeed(parseFloat(e.target.value))}
                className="bg-transparent text-white text-sm outline-none cursor-pointer"
              >
                <option value={0.5} className="bg-gray-800">
                  0.5x
                </option>
                <option value={1} className="bg-gray-800">
                  1x
                </option>
                <option value={2} className="bg-gray-800">
                  2x
                </option>
                <option value={5} className="bg-gray-800">
                  5x
                </option>
                <option value={10} className="bg-gray-800">
                  10x
                </option>
              </select>
            </div>

            <button
              onClick={() => resetSimulation()}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all text-white"
            >
              <RotateCcw size={18} />
              <span className="text-sm">重置</span>
            </button>

            <button
              onClick={() => togglePlay()}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg transition-all font-medium ${
                simulation.isPlaying
                  ? 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white'
                  : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white'
              }`}
            >
              {simulation.isPlaying ? (
                <>
                  <Pause size={18} />
                  <span>暂停</span>
                </>
              ) : (
                <>
                  <Play size={18} />
                  <span>播放</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
