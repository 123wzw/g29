import { Activity, ArrowRight, Info, Thermometer, Zap } from 'lucide-react';
import { useSimulationStore } from '../store/useSimulationStore';

export function InfoPanel() {
  const { stressStats, faultParams, simulation } = useSimulationStore();

  const getStressLevel = (value: number) => {
    if (value < 3) return { level: '低', color: 'text-green-400', bg: 'bg-green-500/20' };
    if (value < 6) return { level: '中', color: 'text-yellow-400', bg: 'bg-yellow-500/20' };
    if (value < 8) return { level: '高', color: 'text-orange-400', bg: 'bg-orange-500/20' };
    return { level: '极高', color: 'text-red-400', bg: 'bg-red-500/20' };
  };

  const avgStressLevel = getStressLevel(stressStats.avg);
  const maxStressLevel = getStressLevel(stressStats.max);

  return (
    <div className="absolute left-4 top-24 z-20 w-72">
      <div className="bg-black/50 backdrop-blur-md rounded-2xl border border-white/10 overflow-hidden">
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="text-blue-400" size={18} />
            <h3 className="text-white font-semibold">实时应力监测</h3>
          </div>
          <p className="text-xs text-gray-400">
            当前 {simulation.particleCount.toLocaleString()} 个地质单元的应力状态
          </p>
        </div>

        <div className="p-4 space-y-4">
          <div className={`p-3 rounded-xl ${avgStressLevel.bg}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-gray-400 text-sm">平均应力</span>
              <span className={`text-xs font-medium ${avgStressLevel.color}`}>
                {avgStressLevel.level}
              </span>
            </div>
            <div className="text-2xl font-bold text-white font-mono">
              {stressStats.avg.toFixed(2)}
              <span className="text-sm text-gray-400 ml-1">MPa</span>
            </div>
            <div className="mt-2 h-1.5 bg-black/30 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  avgStressLevel.color.replace('text-', 'bg-')
                }`}
                style={{ width: `${(stressStats.avg / 10) * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-blue-500/10">
              <div className="text-gray-400 text-xs mb-1">最小应力</div>
              <div className="text-lg font-bold text-blue-400 font-mono">
                {stressStats.min.toFixed(2)}
              </div>
            </div>
            <div className={`p-3 rounded-xl ${maxStressLevel.bg}`}>
              <div className="text-gray-400 text-xs mb-1">最大应力</div>
              <div className={`text-lg font-bold ${maxStressLevel.color} font-mono`}>
                {stressStats.max.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
              <Info size={12} />
              断层参数
            </h4>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2">
                <Thermometer size={14} className="text-orange-400" />
                <span className="text-gray-400">滑动速率</span>
                <span className="text-white font-mono ml-auto">{faultParams.slipRate}</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap size={14} className="text-yellow-400" />
                <span className="text-gray-400">摩擦系数</span>
                <span className="text-white font-mono ml-auto">
                  {faultParams.frictionCoeff.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
              <ArrowRight size={12} />
              演化说明
            </h4>

            <div className="text-xs text-gray-400 space-y-2">
              <p>
                <span className="text-green-400">0-100年</span>：初始稳定期，应力开始缓慢积累
              </p>
              <p>
                <span className="text-yellow-400">100-300年</span>：板块挤压效应显现，弹性变形增加
              </p>
              <p>
                <span className="text-orange-400">300-500年</span>：断层蠕动，伴随中小地震活动
              </p>
              <p>
                <span className="text-red-400">500-700年</span>：能量快速积聚，应力接近阈值
              </p>
              <p>
                <span className="text-purple-400">700-1000年</span>：大震频发期，应力周期性释放
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              图例
            </h4>
            <div
              className="h-4 rounded-full"
              style={{
                background:
                  'linear-gradient(to right, #000000, #330a4d, #801a66, #cc4d33, #ffcc66, #ffffe6)',
              }}
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>低应力</span>
              <span>高应力</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 bg-black/30 backdrop-blur-md rounded-xl border border-white/10 p-3">
        <div className="text-xs text-gray-400 text-center">
          <p className="mb-1">🖱️ 左键拖拽旋转 · 滚轮缩放 · 右键平移</p>
          <p>⏱️ 拖动时间轴快速跳转到任意年份</p>
        </div>
      </div>
    </div>
  );
}
