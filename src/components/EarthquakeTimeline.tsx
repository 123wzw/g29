import { useMemo } from 'react';
import { EarthquakeEvent } from '../types';
import { useSimulationStore } from '../store/useSimulationStore';

interface EarthquakeTimelineProps {
  events: EarthquakeEvent[];
  selectedId: string | null;
  onEventClick: (event: EarthquakeEvent) => void;
  minYear: number;
  maxYear: number;
}

export function EarthquakeTimeline({
  events,
  selectedId,
  onEventClick,
  minYear,
  maxYear,
}: EarthquakeTimelineProps) {
  const { earthquakeThreshold, setEarthquakeThreshold, showEarthquakeMarkers, setShowEarthquakeMarkers } =
    useSimulationStore();

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => a.year - b.year);
  }, [events]);

  const getEventPosition = (year: number) => {
    return ((year - minYear) / (maxYear - minYear)) * 100;
  };

  const getMagnitudeColor = (magnitude: number) => {
    if (magnitude >= 8) return 'bg-red-500';
    if (magnitude >= 7) return 'bg-orange-500';
    if (magnitude >= 6) return 'bg-yellow-500';
    return 'bg-amber-400';
  };

  const getMagnitudeSize = (magnitude: number) => {
    return Math.max(8, Math.min(20, 8 + magnitude * 1.2));
  };

  return (
    <div className="absolute bottom-20 left-4 right-4 z-20">
      <div className="bg-slate-900/80 backdrop-blur-md rounded-xl p-4 border border-slate-700/50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <h3 className="text-white font-semibold text-sm flex items-center gap-2">
              <span className="text-red-400 text-lg">⚡</span>
              地震事件时间线
            </h3>
            <span className="text-slate-400 text-xs">
              共 {sortedEvents.length} 次事件
            </span>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={showEarthquakeMarkers}
                onChange={(e) => setShowEarthquakeMarkers(e.target.checked)}
                className="w-3.5 h-3.5 accent-red-500"
              />
              显示标记
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">应力阈值:</span>
              <input
                type="range"
                min="5"
                max="12"
                step="0.5"
                value={earthquakeThreshold}
                onChange={(e) => setEarthquakeThreshold(parseFloat(e.target.value))}
                className="w-20 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-red-500"
              />
              <span className="text-xs text-red-400 font-mono w-8">
                {earthquakeThreshold.toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        <div className="relative h-12">
          <div className="absolute inset-x-0 top-1/2 h-0.5 bg-slate-700 rounded-full transform -translate-y-1/2" />

          <div
            className="absolute top-0 bottom-0 w-0.5 bg-blue-500/50 z-10"
            style={{ left: `${getEventPosition(useSimulationStore.getState().simulation.currentYear)}%` }}
          >
            <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white text-[10px] px-1.5 py-0.5 rounded">
              {useSimulationStore.getState().simulation.currentYear.toFixed(0)}年
            </div>
          </div>

          {sortedEvents.map((event) => {
            const position = getEventPosition(event.year);
            const isSelected = event.id === selectedId;
            const size = getMagnitudeSize(event.magnitude);

            return (
              <div
                key={event.id}
                className={`absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2 cursor-pointer transition-all duration-200 z-20
                  ${isSelected ? 'z-30 scale-125' : 'hover:scale-110'}`}
                style={{ left: `${position}%` }}
                onClick={() => onEventClick(event)}
              >
                <div
                  className={`${getMagnitudeColor(event.magnitude)} rounded-full shadow-lg
                    ${isSelected ? 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-slate-900' : ''}
                    animate-pulse`}
                  style={{ width: `${size}px`, height: `${size}px` }}
                />

                <div
                  className={`absolute -bottom-5 left-1/2 transform -translate-x-1/2 text-[10px] whitespace-nowrap
                    ${isSelected ? 'text-yellow-400 font-semibold' : 'text-slate-400'}`}
                >
                  {event.year.toFixed(0)}年
                </div>

                {isSelected && (
                  <div className="absolute -top-16 left-1/2 transform -translate-x-1/2 bg-slate-800 border border-slate-600 rounded-lg p-2 min-w-[120px] z-40 shadow-xl">
                    <div className="text-yellow-400 text-xs font-semibold mb-1">
                      M {event.magnitude.toFixed(1)} 级地震
                    </div>
                    <div className="text-slate-300 text-[10px] space-y-0.5">
                      <div>年份: {event.year.toFixed(0)} 年</div>
                      <div>应力值: {event.stressValue.toFixed(2)}</div>
                      <div>受影响粒子: {event.affectedParticleIndices.length}</div>
                    </div>
                    <div className="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-slate-800 border-r border-b border-slate-600 rotate-45" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-between mt-4 text-[10px] text-slate-500">
          <span>{minYear} 年</span>
          <span>{Math.floor((minYear + maxYear) / 4)} 年</span>
          <span>{Math.floor((minYear + maxYear) / 2)} 年</span>
          <span>{Math.floor((minYear + maxYear) * 3 / 4)} 年</span>
          <span>{maxYear} 年</span>
        </div>

        <div className="flex items-center justify-center gap-4 mt-3 pt-3 border-t border-slate-700/50">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="text-[10px] text-slate-400">M &lt; 6</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <span className="text-[10px] text-slate-400">M 6-7</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-orange-500" />
            <span className="text-[10px] text-slate-400">M 7-8</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span className="text-[10px] text-slate-400">M ≥ 8</span>
          </div>
        </div>
      </div>
    </div>
  );
}
