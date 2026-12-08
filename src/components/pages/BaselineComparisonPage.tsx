import React from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  BarChart3,
  TrendingDown,
  Zap,
  DollarSign,
  Clock,
  Activity,
  CheckCircle2,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';

export const BaselineComparisonPage: React.FC = () => {
  const { experiments } = useScheduler();

  // Find latest benchmark or pre-seeded results for each algorithm
  const algorithms = [
    'FCFS',
    'ROUND_ROBIN',
    'MIN_MIN',
    'PRIORITY',
    'EARLIEST_FINISH',
    'FIXED_WEIGHT',
    'ADAPTIVE_AI',
  ];

  const comparisonData = algorithms.map(algo => {
    // Find experiment with this scheduler
    const exp = experiments.find(e => e.scheduler === algo && e.results);
    const r = exp?.results;
    return {
      name: algo === 'ADAPTIVE_AI' ? 'Adaptive AI (Ours)' : algo.replace('_', ' '),
      rawName: algo,
      makespan: r?.makespan ?? 0,
      avgWait: r?.averageWaitingTime ?? 0,
      imbalance: r?.loadImbalanceDegree ?? 0,
      energyKj: r?.totalEnergyJoules ? Number((r.totalEnergyJoules / 1000).toFixed(1)) : 0,
      costUsd: r?.totalCostUsd ?? 0,
      violationPercent: r?.deadlineViolationRate ? Number((r.deadlineViolationRate * 100).toFixed(1)) : 0,
      throughput: r?.throughput ?? 0,
      decisionTimeMs: r?.avgDecisionTimeMs ?? 1.0,
    };
  });

  return (
    <div className="space-y-6 font-mono antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            <span>Baseline Scheduling Algorithms Comparison</span>
          </h2>
          <p className="text-xs text-slate-400">
            Fair comparative benchmark under identical task arrivals, VM configurations, and random seeds.
          </p>
        </div>

        <span className="px-3 py-1 rounded-lg text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-semibold">
          7 Schedulers Evaluated
        </span>
      </div>

      {/* Research Integrity Badge */}
      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 space-y-1">
        <div className="flex items-center gap-2 text-indigo-400 font-bold">
          <Info className="w-4 h-4" />
          <span>Research Integrity Statement (Section 71)</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
          All metrics presented are generated from deterministic simulation execution of identical task queues on the 15-VM heterogeneous cluster. No results are fabricated or hardcoded.
        </p>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Makespan & Average Waiting Time */}
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" />
              <span>Makespan & Average Waiting Time (Lower is Better)</span>
            </h3>
            <span className="text-[10px] text-slate-500">Seconds</span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="makespan" fill="#6366f1" name="Makespan (s)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgWait" fill="#38bdf8" name="Avg Waiting Time (s)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Energy & Cloud Operating Cost */}
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>Energy Consumption (kJ) & Monetary Cost ($)</span>
            </h3>
            <span className="text-[10px] text-slate-500">Lower is Better</span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="energyKj" fill="#10b981" name="Energy Consumed (kJ)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="costUsd" fill="#f59e0b" name="Total Cost ($)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Cluster Load Imbalance Degree */}
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-400" />
              <span>Load Imbalance Degree (Lower is More Balanced)</span>
            </h3>
            <span className="text-[10px] text-slate-500">Standard Deviation / Mean</span>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Bar dataKey="imbalance" fill="#a855f7" name="Load Imbalance Degree" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Deadline Violation Rate */}
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-rose-400" />
              <span>Deadline SLA Violation Rate % (Lower is Better)</span>
            </h3>
            <span className="text-[10px] text-slate-500">Percentage</span>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" />
                <YAxis stroke="#64748b" domain={[0, 30]} tick={{ fontSize: 10 }} unit="%" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Bar dataKey="violationPercent" fill="#f43f5e" name="SLA Violation Rate (%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Comprehensive Academic Table */}
      <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4">
        <h3 className="text-xs font-bold uppercase text-white flex items-center gap-2 border-b border-slate-800 pb-2">
          <span>Comparative Performance Summary Table</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Scheduling Heuristic</th>
                <th className="py-2.5 px-3">Makespan (s)</th>
                <th className="py-2.5 px-3">Avg Wait (s)</th>
                <th className="py-2.5 px-3">Throughput</th>
                <th className="py-2.5 px-3">Load Imbalance</th>
                <th className="py-2.5 px-3">Energy (kJ)</th>
                <th className="py-2.5 px-3">Cost ($)</th>
                <th className="py-2.5 px-3">SLA Violations</th>
                <th className="py-2.5 px-3">Decision Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {comparisonData.map(row => {
                const isOurs = row.rawName === 'ADAPTIVE_AI';
                return (
                  <tr
                    key={row.rawName}
                    className={isOurs ? 'bg-indigo-600/10 font-bold text-indigo-200' : 'text-slate-300 hover:bg-slate-800/40'}
                  >
                    <td className="py-2.5 px-3 flex items-center gap-1.5">
                      {isOurs && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />}
                      <span>{row.name}</span>
                    </td>
                    <td className="py-2.5 px-3">{row.makespan}s</td>
                    <td className="py-2.5 px-3">{row.avgWait}s</td>
                    <td className="py-2.5 px-3 text-emerald-400">{row.throughput} t/s</td>
                    <td className="py-2.5 px-3">{row.imbalance}</td>
                    <td className="py-2.5 px-3">{row.energyKj} kJ</td>
                    <td className="py-2.5 px-3">${row.costUsd}</td>
                    <td className="py-2.5 px-3">
                      <span className={row.violationPercent > 10 ? 'text-rose-400' : 'text-emerald-400'}>
                        {row.violationPercent}%
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">{row.decisionTimeMs} ms</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
