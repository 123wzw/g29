import { useState } from 'react';
import {
  Settings,
  Layers,
  Palette,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  LineChart,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { useSimulationStore } from '../store/useSimulationStore';
import { ColorMode } from '../types';

const colorMaps = [
  { id: 0, name: 'Inferno', description: '熔岩色' },
  { id: 1, name: 'Viridis', description: '自然绿' },
  { id: 2, name: 'Plasma', description: '等离子' },
];

const colorModes: { id: ColorMode; name: string; icon: React.ReactNode }[] = [
  { id: 'stress', name: '应力值', icon: <Sparkles size={14} /> },
  { id: 'depth', name: '深度', icon: <LineChart size={14} /> },
  { id: 'velocity', name: '速度', icon: <Maximize2 size={14} /> },
];

export function ControlPanel() {
  const {
    renderParams,
    setShowGrid,
    setShowFaultLines,
    setColorMode,
    setParticleSize,
    setBloomIntensity,
    crossSections,
    toggleCrossSection,
    faultParams,
    updateFaultParams,
  } = useSimulationStore();

  const [isExpanded, setIsExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState<'display' | 'color' | 'params'>('display');

  if (!isExpanded) {
    return (
      <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20">
        <button
          onClick={() => setIsExpanded(true)}
          className="bg-black/50 backdrop-blur-md text-white p-3 rounded-l-xl border border-white/10 hover:bg-black/70 transition-all"
        >
          <ChevronLeft size={20} />
        </button>
      </div>
    );
  }

  return (
    <div className="absolute right-0 top-1/2 -translate-y-1/2 z-20 flex items-stretch">
      <button
        onClick={() => setIsExpanded(false)}
        className="bg-black/50 backdrop-blur-md text-white p-3 rounded-l-xl border border-r-0 border-white/10 hover:bg-black/70 transition-all"
      >
        <ChevronRight size={20} />
      </button>

      <div className="bg-black/60 backdrop-blur-md rounded-l-2xl border border-r-0 border-white/10 w-72 overflow-hidden">
        <div className="flex border-b border-white/10">
          <button
            onClick={() => setActiveTab('display')}
            className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 text-sm transition-all ${
              activeTab === 'display'
                ? 'bg-white/10 text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Layers size={16} />
            <span>显示</span>
          </button>
          <button
            onClick={() => setActiveTab('color')}
            className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 text-sm transition-all ${
              activeTab === 'color'
                ? 'bg-white/10 text-purple-400 border-b-2 border-purple-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Palette size={16} />
            <span>配色</span>
          </button>
          <button
            onClick={() => setActiveTab('params')}
            className={`flex-1 py-3 px-4 flex items-center justify-center gap-2 text-sm transition-all ${
              activeTab === 'params'
                ? 'bg-white/10 text-orange-400 border-b-2 border-orange-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Settings size={16} />
            <span>参数</span>
          </button>
        </div>

        <div className="p-4 max-h-96 overflow-y-auto">
          {activeTab === 'display' && (
            <div className="space-y-4">
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  显示元素
                </h4>

                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <Grid3X3 size={18} className="text-blue-400" />
                    <span className="text-white text-sm">显示网格</span>
                  </div>
                  <div
                    className={`w-10 h-6 rounded-full transition-all relative ${
                      renderParams.showGrid ? 'bg-blue-500' : 'bg-gray-600'
                    }`}
                    onClick={() => setShowGrid(!renderParams.showGrid)}
                  >
                    <div
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                        renderParams.showGrid ? 'left-5' : 'left-1'
                      }`}
                    />
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <Scissors size={18} className="text-orange-400" />
                    <span className="text-white text-sm">断层线</span>
                  </div>
                  <div
                    className={`w-10 h-6 rounded-full transition-all relative ${
                      renderParams.showFaultLines ? 'bg-orange-500' : 'bg-gray-600'
                    }`}
                    onClick={() => setShowFaultLines(!renderParams.showFaultLines)}
                  >
                    <div
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                        renderParams.showFaultLines ? 'left-5' : 'left-1'
                      }`}
                    />
                  </div>
                </label>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  剖面线
                </h4>
                {crossSections.map((section, index) => (
                  <label
                    key={index}
                    className="flex items-center justify-between cursor-pointer group"
                  >
                    <span className="text-white text-sm">{section.name}</span>
                    <div
                      className={`w-10 h-6 rounded-full transition-all relative ${
                        section.visible ? 'bg-cyan-500' : 'bg-gray-600'
                      }`}
                      onClick={() => toggleCrossSection(index)}
                    >
                      <div
                        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                          section.visible ? 'left-5' : 'left-1'
                        }`}
                      />
                    </div>
                  </label>
                ))}
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  视觉效果
                </h4>

                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-white text-sm">粒子大小</span>
                    <span className="text-blue-400 text-sm font-mono">
                      {renderParams.particleSize.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="3"
                    step="0.1"
                    value={renderParams.particleSize}
                    onChange={(e) => setParticleSize(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-white text-sm">辉光强度</span>
                    <span className="text-purple-400 text-sm font-mono">
                      {renderParams.bloomIntensity.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={renderParams.bloomIntensity}
                    onChange={(e) => setBloomIntensity(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'color' && (
            <div className="space-y-4">
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  颜色模式
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {colorModes.map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() => setColorMode(mode.id)}
                      className={`p-3 rounded-lg border transition-all flex flex-col items-center gap-2 ${
                        renderParams.colorMode === mode.id
                          ? 'bg-blue-500/20 border-blue-500 text-blue-400'
                          : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {mode.icon}
                      <span className="text-xs">{mode.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  色板方案
                </h4>
                <div className="space-y-2">
                  {colorMaps.map((map) => (
                    <button
                      key={map.id}
                      className="w-full p-3 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition-all text-left"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-white text-sm font-medium">{map.name}</span>
                        <span className="text-gray-400 text-xs">{map.description}</span>
                      </div>
                      <div
                        className="h-3 rounded-full"
                        style={{
                          background:
                            map.id === 0
                              ? 'linear-gradient(to right, #000000, #330a4d, #801a66, #cc4d33, #ffcc66, #ffffe6)'
                              : map.id === 1
                              ? 'linear-gradient(to right, #0d2a24, #1a664d, #4db34d, #a6e633, #ffe666)'
                              : 'linear-gradient(to right, #1a0033, #4d0080, #991a80, #e64d4d, #ffcc33)',
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  应力范围
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-gray-400 text-xs">最小值</label>
                    <input
                      type="number"
                      value={renderParams.stressMin}
                      onChange={(e) =>
                        useSimulationStore
                          .getState()
                          .setStressRange(parseFloat(e.target.value), renderParams.stressMax)
                      }
                      className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 text-xs">最大值</label>
                    <input
                      type="number"
                      value={renderParams.stressMax}
                      onChange={(e) =>
                        useSimulationStore
                          .getState()
                          .setStressRange(renderParams.stressMin, parseFloat(e.target.value))
                      }
                      className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'params' && (
            <div className="space-y-4">
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  断层参数
                </h4>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-white text-sm">滑动速率</span>
                    <span className="text-orange-400 text-xs font-mono">
                      {faultParams.slipRate} mm/年
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={faultParams.slipRate}
                    onChange={(e) => updateFaultParams({ slipRate: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-white text-sm">摩擦系数</span>
                    <span className="text-orange-400 text-xs font-mono">
                      {faultParams.frictionCoeff.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={faultParams.frictionCoeff}
                    onChange={(e) =>
                      updateFaultParams({ frictionCoeff: parseFloat(e.target.value) })
                    }
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-white text-sm">孔隙压力</span>
                    <span className="text-orange-400 text-xs font-mono">
                      {faultParams.porePressure.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="0.8"
                    step="0.05"
                    value={faultParams.porePressure}
                    onChange={(e) =>
                      updateFaultParams({ porePressure: parseFloat(e.target.value) })
                    }
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-white text-sm">岩石刚度</span>
                    <span className="text-orange-400 text-xs font-mono">
                      {(faultParams.rigidity / 1e9).toFixed(0)} GPa
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10e9"
                    max="80e9"
                    step="5e9"
                    value={faultParams.rigidity}
                    onChange={(e) =>
                      updateFaultParams({ rigidity: parseFloat(e.target.value) })
                    }
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
