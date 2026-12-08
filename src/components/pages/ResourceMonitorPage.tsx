import React, { useState, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Activity,
  Cpu,
  Database,
  Zap,
  Clock,
  Flame,
  Layers,
  BarChart2,
  TrendingUp,
  Server
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';

export const ResourceMonitorPage: React.FC = () => {
  const { vms, tasks, overview, sseConnected } = useScheduler();
  const [timeRange, setTimeRange] = useState<'1h' | '6h' | '24h' | '7d'>('1h');

  // Compute live cluster statistics
  const metrics = useMemo(() => {
    const activeVms = vms.filter(v => v.status !== 'OFFLINE' && v.status !== 'MAINTENANCE');
    const totalCount = Math.max(1, activeVms.length);

    const avgCpu = activeVms.reduce((acc, v) => acc + v.cpuUtilization, 0) / totalCount;
    const avgRam = activeVms.reduce((acc, v) => acc + v.ramUtilization, 0) / totalCount;
    const totalWatts = activeVms.reduce((acc, v) => acc + v.energyRateWatts, 0);
    const totalQueue = activeVms.reduce((acc, v) => acc + v.queueLength, 0);
    const overloadedCount = activeVms.filter(v => v.status === 'OVERLOADED' || v.cpuUtilization >= 90).length;

    return {
      avgCpu: Number(avgCpu.toFixed(1)),
      avgRam: Number(avgRam.toFixed(1)),
      totalWatts,
      totalQueue,
      overloadedCount,
      overloadFraction: Number((overloadedCount / totalCount).toFixed(2)),
      activeTasks: activeVms.reduce((acc, v) => acc + v.activeTaskCount, 0),
    };
  }, [vms]);

  // Per-VM distribution chart data
  const vmDistributionData = useMemo(() => {
    return vms.map(v => ({
      name: v.id,
      cpu: v.cpuUtilization,
      ram: v.ramUtilization,
      queue: v.queueLength,
    }));
  }, [vms]);

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight font-mono flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-indigo-400" />
            Infrastructure Resource Telemetry & Monitor
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Real-time multi-dimensional resource pressures, memory saturation, and thermal telemetry
          </p>
        </div>

        {/* Time range selector */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs font-mono">
            {(['1h', '6h', '24h', '7d'] as const).map(range => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1 rounded transition-colors ${
                  timeRange === range
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono">
            <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span className="text-slate-300 font-medium">2000ms</span>
          </div>
        </div>
      </div>

      {/* Key Metric Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase font-mono">Cluster CPU</span>
            <Cpu className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="text-lg font-bold text-white font-mono">{metrics.avgCpu}%</div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">Mean active cores</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase font-mono">Cluster RAM</span>
            <Database className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-lg font-bold text-white font-mono">{metrics.avgRam}%</div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">Memory saturation</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase font-mono">Power Rate</span>
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-lg font-bold text-emerald-400 font-mono">{metrics.totalWatts} W</div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">Dynamic dissipation</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase font-mono">Queue Depth</span>
            <Layers className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-lg font-bold text-amber-300 font-mono">{metrics.totalQueue}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">Backlogged cloudlets</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase font-mono">Overload %</span>
            <Flame className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className={`text-lg font-bold font-mono ${metrics.overloadedCount > 0 ? 'text-rose-400' : 'text-slate-200'}`}>
            {(metrics.overloadFraction * 100).toFixed(0)}%
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{metrics.overloadedCount} overloaded VMs</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase font-mono">Active Tasks</span>
            <Server className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-lg font-bold text-indigo-300 font-mono">{metrics.activeTasks}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">Currently executing</div>
        </div>
      </div>

      {/* Per-VM Resource Saturation Bar Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white font-mono flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-indigo-400" />
              Instance-by-Instance Resource Saturation (15 VMs)
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Live CPU and RAM utilization breakdown across all cluster instances
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-sky-400">
              <span className="w-2.5 h-2.5 rounded bg-sky-500" /> CPU Util %
            </span>
            <span className="flex items-center gap-1.5 text-purple-400">
              <span className="w-2.5 h-2.5 rounded bg-purple-500" /> RAM Util %
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={vmDistributionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11, fontFamily: 'monospace' }} />
              <YAxis stroke="#64748b" domain={[0, 100]} tick={{ fontSize: 11, fontFamily: 'monospace' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                }}
              />
              <Bar dataKey="cpu" fill="#0284c7" name="CPU Utilization (%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="ram" fill="#a855f7" name="RAM Utilization (%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Historical Telemetry Information Callout */}
      <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-xl flex items-center justify-between text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>Historical aggregation window: <strong className="text-slate-200">{timeRange}</strong>. Live telemetry sampled continuously via server daemon.</span>
        </div>
        <span className="text-[11px] text-emerald-400">Database Synchronized</span>
      </div>
    </div>
  );
};
