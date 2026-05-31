import { useRef, useState, useEffect, useCallback } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';

export function TimeSlider() {
  const { simulation, setTargetYear, setCurrentYear, setIsPlaying } = useSimulationStore();
  const sliderRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const minYear = 0;
  const maxYear = 1000;

  const getYearFromPosition = useCallback(
    (clientX: number) => {
      if (!sliderRef.current) return 0;
      const rect = sliderRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
      const percentage = x / rect.width;
      return minYear + percentage * (maxYear - minYear);
    },
    [minYear, maxYear]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      setIsDragging(true);
      setIsPlaying(false);
      const year = getYearFromPosition(e.clientX);
      setTargetYear(year);
      setCurrentYear(year);
    },
    [getYearFromPosition, setIsPlaying, setTargetYear, setCurrentYear]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      const year = getYearFromPosition(e.clientX);
      setTargetYear(year);
      setCurrentYear(year);
    },
    [isDragging, getYearFromPosition, setTargetYear, setCurrentYear]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const progress = ((simulation.currentYear - minYear) / (maxYear - minYear)) * 100;

  const ticks = [0, 200, 400, 600, 800, 1000];
  const majorEvents = [
    { year: 0, label: '现今', description: '初始状态' },
    { year: 150, label: '应力累积', description: '板块挤压开始显现' },
    { year: 300, label: '首次地震', description: 'M6.5 级地震事件' },
    { year: 500, label: '断层蠕动', description: '缓慢变形阶段' },
    { year: 750, label: '大震前', description: '应力高度集中' },
    { year: 1000, label: '模拟结束', description: '完整演化周期' },
  ];

  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 px-6 pb-6">
      <div className="bg-black/50 backdrop-blur-md rounded-2xl p-4 border border-white/10">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-400">时间轴</span>
          <span className="text-sm text-blue-400 font-medium">
            {Math.floor(simulation.currentYear).toLocaleString()} / {maxYear} 年
          </span>
        </div>

        <div
          ref={sliderRef}
          className="relative h-3 bg-gray-700/50 rounded-full cursor-pointer overflow-visible"
          onMouseDown={handleMouseDown}
        >
          <div
            className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-red-500 transition-all duration-75"
            style={{ width: `${progress}%` }}
          />

          <div
            className="absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-white rounded-full shadow-lg shadow-purple-500/50 border-4 border-purple-500 transition-all duration-75 hover:scale-110"
            style={{ left: `calc(${progress}% - 12px)` }}
          />

          {majorEvents.map((event) => (
            <div
              key={event.year}
              className="absolute top-0 w-0.5 h-full bg-white/30"
              style={{ left: `${((event.year - minYear) / (maxYear - minYear)) * 100}%` }}
              title={`${event.year}年: ${event.label} - ${event.description}`}
            />
          ))}
        </div>

        <div className="flex justify-between mt-2">
          {ticks.map((tick) => (
            <div key={tick} className="text-xs text-gray-500 text-center w-12">
              {tick}
            </div>
          ))}
        </div>

        <div className="flex justify-between mt-3 overflow-x-auto scrollbar-hide">
          {majorEvents.map((event) => {
            const eventProgress = ((event.year - minYear) / (maxYear - minYear)) * 100;
            const isActive = Math.abs(simulation.currentYear - event.year) < 50;
            return (
              <div
                key={event.year}
                className={`flex flex-col items-center flex-shrink-0 transition-all ${
                  isActive ? 'scale-110' : 'opacity-60'
                }`}
                style={{ position: 'relative', left: `${eventProgress - 10}%` }}
              >
                <div
                  className={`w-2 h-2 rounded-full mb-1 ${
                    isActive ? 'bg-yellow-400 animate-pulse' : 'bg-gray-500'
                  }`}
                />
                <span
                  className={`text-xs whitespace-nowrap ${
                    isActive ? 'text-yellow-400 font-medium' : 'text-gray-500'
                  }`}
                >
                  {event.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
