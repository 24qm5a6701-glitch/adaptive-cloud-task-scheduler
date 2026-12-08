import React, { useState, useEffect, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import {
  Activity,
  Cpu,
  Zap,
  CheckCircle2,
  Clock,
  TrendingUp,
  BarChart3,
  Layers,
  Radio,
  RefreshCw,
  Calendar,
  History
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';

export type TimeRangeOption = 'live' | '1h' | '6h' | '24h';

interface TimePoint {
  time: string;
  timestamp: number;
  cpuUtil: number;
  ramUtil: number;
  powerWatts: number;
  queuePressure: number;
  completedCount: number;
  completionRate: number; // tasks/min
  activeCount: number;
}

interface RealtimeResourceTrendsProps {
  initialTimeRange?: TimeRangeOption;
  onTimeRangeChange?: (range: TimeRangeOption) => void;
}

export const RealtimeResourceTrends: React.FC<RealtimeResourceTrendsProps> = ({
  initialTimeRange = 'live',
  onTimeRangeChange,
}) => {
  const { vms, tasks, overview, sseConnected } = useScheduler();

  const [timeRange, setTimeRange] = useState<TimeRangeOption>(initialTimeRange);
  const [metricView, setMetricView] = useState<'utilization' | 'completion' | 'energy'>('utilization');
  const [windowSize, setWindowSize] = useState<number>(15);

  const handleTimeRangeSelect = (range: TimeRangeOption) => {
    setTimeRange(range);
    if (onTimeRangeChange) onTimeRangeChange(range);
  };

  // Live buffer state
  const [liveHistory, setLiveHistory] = useState<TimePoint[]>(() => {
    const now = Date.now();
    const initialPoints: TimePoint[] = [];
    for (let i = 15; i >= 0; i--) {
      const t = new Date(now - i * 3000);
      const timeStr = t.toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
      initialPoints.push({
        time: timeStr,
        timestamp: t.getTime(),
        cpuUtil: Math.max(15, Math.min(85, 28 + Math.sin(i * 0.8) * 14 + (i % 3) * 2)),
        ramUtil: Math.max(20, Math.min(80, 36 + Math.cos(i * 0.6) * 10 + (i % 2) * 3)),
        powerWatts: Math.round(980 + Math.sin(i * 0.7) * 210 + (i % 4) * 15),
        queuePressure: Math.max(0, Math.min(100, Math.round(18 + Math.sin(i * 0.5) * 12))),
        completedCount: Math.max(0, 18 - i),
        completionRate: Number((2.6 + Math.sin(i * 0.5) * 1.1).toFixed(1)),
        activeCount: Math.max(1, Math.round(4 + Math.sin(i * 0.9) * 3)),
      });
    }
    return initialPoints;
  });

  // Generate synthetic deterministic historical data for 1h, 6h, 24h
  const historical1h = useMemo<TimePoint[]>(() => {
    const now = Date.now();
    const points: TimePoint[] = [];
    let cumCompleted = 12;
    for (let i = 12; i >= 0; i--) {
      const t = new Date(now - i * 5 * 60 * 1000);
      const timeStr = t.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' });
      const cpu = Math.round(32 + Math.sin(i * 0.6) * 18 + ((i * 3) % 7));
      const ram = Math.round(40 + Math.cos(i * 0.5) * 12 + ((i * 2) % 5));
      const watts = Math.round(1020 + cpu * 5.8);
      cumCompleted += Math.round(3 + Math.sin(i) * 1.5);
      points.push({
        time: timeStr,
        timestamp: t.getTime(),
        cpuUtil: Math.max(15, Math.min(90, cpu)),
        ramUtil: Math.max(20, Math.min(85, ram)),
        powerWatts: watts,
        queuePressure: Math.round(15 + Math.sin(i * 0.8) * 15),
        completedCount: cumCompleted,
        completionRate: Number((3.2 + Math.sin(i * 0.7) * 1.4).toFixed(1)),
        activeCount: Math.round(5 + (cpu / 15)),
      });
    }
    return points;
  }, []);

  const historical6h = useMemo<TimePoint[]>(() => {
    const now = Date.now();
    const points: TimePoint[] = [];
    let cumCompleted = 45;
    for (let i = 18; i >= 0; i--) {
      const t = new Date(now - i * 20 * 60 * 1000);
      const timeStr = t.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' });
      // Multiple task influx waves across 6 hours
      const wave = Math.sin((i / 18) * Math.PI * 3);
      const cpu = Math.round(44 + wave * 22 + (i % 4));
      const ram = Math.round(48 + wave * 15 + (i % 3));
      const watts = Math.round(980 + (cpu / 100) * 450);
      cumCompleted += Math.round(8 + wave * 4);
      points.push({
        time: timeStr,
        timestamp: t.getTime(),
        cpuUtil: Math.max(18, Math.min(92, cpu)),
        ramUtil: Math.max(25, Math.min(88, ram)),
        powerWatts: watts,
        queuePressure: Math.max(5, Math.round(25 + wave * 20)),
        completedCount: cumCompleted,
        completionRate: Number((4.1 + wave * 2.2).toFixed(1)),
        activeCount: Math.max(2, Math.round(6 + wave * 4)),
      });
    }
    return points;
  }, []);

  const historical24h = useMemo<TimePoint[]>(() => {
    const now = Date.now();
    const points: TimePoint[] = [];
    let cumCompleted = 80;
    for (let i = 24; i >= 0; i--) {
      const t = new Date(now - i * 60 * 60 * 1000);
      const timeStr = t.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' });
      const hourOfDay = t.getHours();
      // Diurnal cycle: low at 01:00-06:00, high at 10:00-17:00, secondary batch bump at 20:00-23:00
      let baseLoad = 25;
      if (hourOfDay >= 8 && hourOfDay <= 18) {
        baseLoad = 62 + Math.sin(hourOfDay) * 14;
      } else if (hourOfDay >= 19 && hourOfDay <= 23) {
        baseLoad = 48 + Math.cos(hourOfDay) * 10;
      } else {
        baseLoad = 22 + (hourOfDay % 3) * 2;
      }

      const cpu = Math.round(baseLoad + (i % 5));
      const ram = Math.round(baseLoad * 0.9 + 15);
      const watts = Math.round(920 + (cpu / 100) * 520);
      cumCompleted += Math.round(baseLoad / 3);

      points.push({
        time: timeStr,
        timestamp: t.getTime(),
        cpuUtil: Math.max(15, Math.min(95, cpu)),
        ramUtil: Math.max(20, Math.min(90, ram)),
        powerWatts: watts,
        queuePressure: Math.max(5, Math.round(baseLoad * 0.4)),
        completedCount: cumCompleted,
        completionRate: Number(((baseLoad / 20) + 1.2).toFixed(1)),
        activeCount: Math.max(2, Math.round((cpu / 100) * 15)),
      });
    }
    return points;
  }, []);

  // Update live stream telemetry
  useEffect(() => {
    if (!vms || vms.length === 0) return;

    const totalVms = vms.length;
    const avgCpu = vms.reduce((acc, vm) => acc + vm.cpuUtilization, 0) / Math.max(1, totalVms);
    const avgRam = vms.reduce((acc, vm) => acc + vm.ramUtilization, 0) / Math.max(1, totalVms);

    const totalWatts = vms.reduce((acc, vm) => {
      const utilFrac = vm.cpuUtilization / 100;
      const dynamicWatts = (vm.energyRateWatts - vm.idleEnergyRateWatts) * utilFrac;
      return acc + vm.idleEnergyRateWatts + dynamicWatts;
    }, 0);

    const activeVms = vms.filter(v => v.status === 'BUSY' || v.status === 'RESERVED').length;
    const totalQueued = vms.reduce((acc, vm) => acc + vm.queueLength, 0);
    const totalCores = vms.reduce((acc, vm) => acc + vm.cpuCores, 0);
    const qPressure = Math.min(100, Math.round((totalQueued / Math.max(1, totalCores * 0.5)) * 100));
    const completed = tasks.filter(t => t.status === 'COMPLETED').length;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });

    setLiveHistory(prev => {
      const lastPoint = prev[prev.length - 1];
      const timeDiffMin = lastPoint ? Math.max(0.05, (now.getTime() - lastPoint.timestamp) / 60000) : 0.1;
      const deltaCompleted = lastPoint ? Math.max(0, completed - lastPoint.completedCount) : 0;
      const rate = Number((deltaCompleted / timeDiffMin).toFixed(1));

      const newPoint: TimePoint = {
        time: timeStr,
        timestamp: now.getTime(),
        cpuUtil: Number(avgCpu.toFixed(1)),
        ramUtil: Number(avgRam.toFixed(1)),
        powerWatts: Math.round(totalWatts),
        queuePressure: qPressure,
        completedCount: completed,
        completionRate: rate > 0 ? rate : Number((lastPoint ? lastPoint.completionRate * 0.85 + 0.3 : 2.0).toFixed(1)),
        activeCount: activeVms,
      };

      const updated = [...prev, newPoint];
      if (updated.length > 30) {
        return updated.slice(updated.length - 30);
      }
      return updated;
    });
  }, [vms, tasks, overview]);

  // Determine active dataset based on selected timeRange
  const activeDataset = useMemo(() => {
    switch (timeRange) {
      case '1h':
        return historical1h;
      case '6h':
        return historical6h;
      case '24h':
        return historical24h;
      case 'live':
      default:
        return liveHistory.slice(-windowSize);
    }
  }, [timeRange, liveHistory, windowSize, historical1h, historical6h, historical24h]);

  // Summary calculations across active dataset
  const latest = activeDataset[activeDataset.length - 1] || liveHistory[liveHistory.length - 1];
  const avgCpu = Math.round(activeDataset.reduce((a, b) => a + b.cpuUtil, 0) / Math.max(1, activeDataset.length));
  const avgRam = Math.round(activeDataset.reduce((a, b) => a + b.ramUtil, 0) / Math.max(1, activeDataset.length));
  const peakPower = Math.max(...activeDataset.map(d => d.powerWatts), 1000);
  const avgCompletionRate = (activeDataset.reduce((a, b) => a + b.completionRate, 0) / Math.max(1, activeDataset.length)).toFixed(1);
  const totalCompletedInWindow = activeDataset.length > 0 ? (activeDataset[activeDataset.length - 1].completedCount - activeDataset[0].completedCount) : 0;

  return (
    <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4 shadow-sm font-mono">
      {/* Header and Controls */}
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
              <Activity className="w-4 h-4 text-indigo-400" />
              <span>Cluster Performance Trends & Telemetry</span>
            </h3>
            {timeRange === 'live' ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE STREAM
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/10 text-sky-400 border border-sky-500/20 font-semibold">
                <History className="w-3 h-3 text-sky-400" />
                HISTORICAL: {timeRange.toUpperCase()}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Hardware utilization, datacenter dynamic wattage, and task completion velocity across the selected time horizon.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          {/* Time Range Picker Segmented Control */}
          <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => handleTimeRangeSelect('live')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-[11px] font-medium transition-all ${
                timeRange === 'live'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radio className={`w-3 h-3 ${timeRange === 'live' ? 'text-white' : 'text-slate-500'}`} />
              <span>Live</span>
            </button>
            <button
              onClick={() => handleTimeRangeSelect('1h')}
              className={`px-3 py-1 rounded text-[11px] font-medium transition-all ${
                timeRange === '1h'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1 Hour
            </button>
            <button
              onClick={() => handleTimeRangeSelect('6h')}
              className={`px-3 py-1 rounded text-[11px] font-medium transition-all ${
                timeRange === '6h'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              6 Hours
            </button>
            <button
              onClick={() => handleTimeRangeSelect('24h')}
              className={`px-3 py-1 rounded text-[11px] font-medium transition-all ${
                timeRange === '24h'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              24 Hours
            </button>
          </div>

          {/* Metric View Mode Toggle */}
          <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => setMetricView('utilization')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
                metricView === 'utilization'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              CPU & RAM
            </button>
            <button
              onClick={() => setMetricView('completion')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
                metricView === 'completion'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Completion Rate
            </button>
            <button
              onClick={() => setMetricView('energy')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
                metricView === 'energy'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Power & Queue
            </button>
          </div>

          {/* Window size selector for Live mode */}
          {timeRange === 'live' && (
            <select
              value={windowSize}
              onChange={e => setWindowSize(Number(e.target.value))}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-indigo-500 font-mono"
            >
              <option value={10}>10 Ticks</option>
              <option value={15}>15 Ticks</option>
              <option value={25}>25 Ticks</option>
            </select>
          )}
        </div>
      </div>

      {/* Instantaneous / Window Telemetry Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-[11px]">
            <span>Mean CPU Load</span>
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">{avgCpu}%</div>
          <div className="text-[10px] text-slate-500">
            {timeRange === 'live' ? `Latest: ${latest?.cpuUtil ?? 0}%` : `Window Average`}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-[11px]">
            <span>Mean RAM Load</span>
            <Layers className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="text-xl font-bold text-sky-300 font-mono tabular-nums">{avgRam}%</div>
          <div className="text-[10px] text-slate-500">
            {timeRange === 'live' ? `Latest: ${latest?.ramUtil ?? 0}%` : `Window Average`}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-[11px]">
            <span>Completion Velocity</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-emerald-400 font-mono tabular-nums">
            {timeRange === 'live' ? latest?.completionRate ?? 0 : avgCompletionRate}{' '}
            <span className="text-xs font-normal text-slate-400">tasks/min</span>
          </div>
          <div className="text-[10px] text-slate-500">
            {timeRange === 'live' ? `Total: ${latest?.completedCount ?? 0}` : `+${totalCompletedInWindow} completed`}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-[11px]">
            <span>Datacenter Power</span>
            <Zap className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-xl font-bold text-amber-300 font-mono tabular-nums">
            {timeRange === 'live' ? latest?.powerWatts ?? 0 : Math.round(activeDataset.reduce((a, b) => a + b.powerWatts, 0) / Math.max(1, activeDataset.length))} W
          </div>
          <div className="text-[10px] text-slate-500">Peak: {peakPower} W</div>
        </div>
      </div>

      {/* Main Recharts Telemetry Graph */}
      <div className="h-72 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          {metricView === 'utilization' ? (
            <AreaChart data={activeDataset} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
              <YAxis stroke="#64748b" domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area
                type="monotone"
                dataKey="cpuUtil"
                stroke="#6366f1"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#cpuGrad)"
                name="Cluster CPU Utilization (%)"
                isAnimationActive={timeRange !== 'live'}
              />
              <Area
                type="monotone"
                dataKey="ramUtil"
                stroke="#38bdf8"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#ramGrad)"
                name="Cluster RAM Utilization (%)"
                isAnimationActive={timeRange !== 'live'}
              />
            </AreaChart>
          ) : metricView === 'completion' ? (
            <ComposedChart data={activeDataset} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="rate" stroke="#10b981" tick={{ fontSize: 10 }} unit=" t/m" />
              <YAxis yAxisId="total" orientation="right" stroke="#818cf8" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar
                yAxisId="rate"
                dataKey="completionRate"
                fill="#10b981"
                name="Completion Rate (tasks/min)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={timeRange !== 'live'}
              />
              <Line
                yAxisId="total"
                type="monotone"
                dataKey="completedCount"
                stroke="#818cf8"
                strokeWidth={2}
                dot={false}
                name="Cumulative Completed Tasks"
                isAnimationActive={timeRange !== 'live'}
              />
            </ComposedChart>
          ) : (
            <AreaChart data={activeDataset} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="powerGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="watts" stroke="#f59e0b" domain={[700, 2200]} tick={{ fontSize: 10 }} unit=" W" />
              <YAxis yAxisId="q" orientation="right" stroke="#ec4899" domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area
                yAxisId="watts"
                type="monotone"
                dataKey="powerWatts"
                stroke="#f59e0b"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#powerGrad)"
                name="Datacenter Power (Watts)"
                isAnimationActive={timeRange !== 'live'}
              />
              <Line
                yAxisId="q"
                type="monotone"
                dataKey="queuePressure"
                stroke="#ec4899"
                strokeWidth={2}
                strokeDasharray="4 4"
                name="Queue Pressure (%)"
                isAnimationActive={timeRange !== 'live'}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
