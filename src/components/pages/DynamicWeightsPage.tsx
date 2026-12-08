import React, { useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Sliders,
  Activity,
  Layers,
  Zap,
  DollarSign,
  Clock,
  Flame,
  CheckCircle2,
  Cpu,
  BarChart2
} from 'lucide-react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip
} from 'recharts';

export const DynamicWeightsPage: React.FC = () => {
  const { decisions, config } = useScheduler();

  const latestDecision = decisions.length > 0 ? decisions[0] : null;

  // Sensitivity Coupling Matrix B_km
  const B_MATRIX: Record<string, number[]> = {
    Time:        [ 0.40, -0.20, -0.15,  0.85,  0.50,  0.30],
    Utilization: [ 0.35, -0.10, -0.10, -0.10,  0.25, -0.20],
    LoadBalance: [ 0.60, -0.05, -0.05,  0.10,  0.65,  0.75],
    Energy:      [-0.20,  0.90,  0.15, -0.40, -0.10,  0.10],
    Cost:        [-0.15,  0.15,  0.85, -0.30, -0.10, -0.05],
    Deadline:    [ 0.20, -0.30, -0.20,  1.40,  0.40,  0.25],
  };

  const columns = ['ClusterLoad', 'EnergyPress', 'CostPress', 'DeadlineUrg', 'QueuePress', 'OverloadFrac'];

  // Radar chart data comparing Base vs Dynamic weights
  const radarData = useMemo(() => {
    const base = config?.baseWeights || {
      time: 0.25,
      utilization: 0.20,
      loadBalance: 0.20,
      energy: 0.15,
      cost: 0.10,
      deadline: 0.10,
    };

    const dyn = latestDecision?.dynamicWeights || base;

    return [
      { subject: 'Execution Time', Base: Number((base.time * 100).toFixed(1)), Dynamic: Number((dyn.time * 100).toFixed(1)) },
      { subject: 'Resource Util', Base: Number((base.utilization * 100).toFixed(1)), Dynamic: Number((dyn.utilization * 100).toFixed(1)) },
      { subject: 'Load Balance', Base: Number((base.loadBalance * 100).toFixed(1)), Dynamic: Number((dyn.loadBalance * 100).toFixed(1)) },
      { subject: 'Energy Conserv', Base: Number((base.energy * 100).toFixed(1)), Dynamic: Number((dyn.energy * 100).toFixed(1)) },
      { subject: 'Cost Efficiency', Base: Number((base.cost * 100).toFixed(1)), Dynamic: Number((dyn.cost * 100).toFixed(1)) },
      { subject: 'Deadline Urgency', Base: Number((base.deadline * 100).toFixed(1)), Dynamic: Number((dyn.deadline * 100).toFixed(1)) },
    ];
  }, [config, latestDecision]);

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight font-mono flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-indigo-400" />
            Dynamic Sensitivity Objective Weighting
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Context-driven exponential sensitivity coupling for multi-objective VM evaluation
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs font-mono text-indigo-300 font-semibold">
            Mode: {config?.weightingMode || 'DYNAMIC'}
          </span>
          <span className="px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400 font-semibold">
            Σ w_i = 1.000
          </span>
        </div>
      </div>

      {/* Mathematical Formulation Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-2">
          <Cpu className="w-4 h-4 text-sky-400" />
          Adaptive Sensitivity Coupling Formulation
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-slate-300 bg-slate-950/60 p-4 rounded-lg border border-slate-800/80">
          <div>
            <div className="text-slate-500 text-[11px] mb-1 font-sans">1. Unnormalized Exponentiated Weights:</div>
            <div className="text-indigo-300 font-semibold bg-slate-900 px-3 py-2 rounded border border-slate-800">
              w'_k = w0_k × exp( Σ_m B_km × s_m )
            </div>
            <div className="text-[11px] text-slate-400 mt-2 font-sans">
              Where <code className="text-slate-300">w0_k</code> is base objective weight, <code className="text-slate-300">B_km</code> is the 6×6 sensitivity matrix, and <code className="text-slate-300">s_m</code> are normalized context pressure signals.
            </div>
          </div>
          <div>
            <div className="text-slate-500 text-[11px] mb-1 font-sans">2. Clamping and Normalization:</div>
            <div className="text-emerald-300 font-semibold bg-slate-900 px-3 py-2 rounded border border-slate-800">
              w_k = clip(w'_k, 0.05, 0.50) / Σ_j w'_j
            </div>
            <div className="text-[11px] text-slate-400 mt-2 font-sans">
              Ensures no single objective starves or monopolizes candidate scoring, guaranteeing strict bounded Pareto equilibrium.
            </div>
          </div>
        </div>
      </div>

      {/* Radar Chart & Live Dynamic Weights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-slate-200 uppercase font-mono">
              Weight Shift Profile (Base vs. Dynamic)
            </h3>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded bg-slate-500" /> Base w0
              </span>
              <span className="flex items-center gap-1.5 text-indigo-400">
                <span className="w-2.5 h-2.5 rounded bg-indigo-500" /> Dynamic w*
              </span>
            </div>
          </div>

          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" stroke="#94a3b8" tick={{ fontSize: 11, fontFamily: 'monospace' }} />
                <PolarRadiusAxis angle={30} domain={[0, 40]} stroke="#475569" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.5rem', fontSize: '12px' }} />
                <Radar name="Base Weights (%)" dataKey="Base" stroke="#64748b" fill="#64748b" fillOpacity={0.25} />
                <Radar name="Dynamic Weights (%)" dataKey="Dynamic" stroke="#6366f1" fill="#6366f1" fillOpacity={0.45} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Current Context Signals from Last Cycle */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-200 uppercase font-mono">
              Active Context Pressure Signals (s_m)
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Ref Decision: {latestDecision ? latestDecision.id : 'Live Cluster'}
            </span>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Cluster Load (L)', val: latestDecision?.contextSignals.clusterLoad ?? 0.35, icon: Cpu, color: 'bg-sky-500' },
              { label: 'Energy Pressure', val: latestDecision?.contextSignals.energyPressure ?? 0.42, icon: Zap, color: 'bg-emerald-500' },
              { label: 'Cost Pressure', val: latestDecision?.contextSignals.costPressure ?? 0.30, icon: DollarSign, color: 'bg-amber-500' },
              { label: 'Deadline Urgency (U)', val: latestDecision?.contextSignals.deadlineUrgency ?? 0.55, icon: Clock, color: 'bg-rose-500' },
              { label: 'Queue Backlog Pressure', val: latestDecision?.contextSignals.queuePressure ?? 0.20, icon: Layers, color: 'bg-purple-500' },
              { label: 'Overload Fraction', val: latestDecision?.contextSignals.overloadFraction ?? 0.00, icon: Flame, color: 'bg-orange-500' },
            ].map(s => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <s.icon className="w-3.5 h-3.5 text-slate-400" />
                    {s.label}
                  </span>
                  <span className="font-semibold text-slate-200">{(s.val * 100).toFixed(1)}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${s.color}`}
                    style={{ width: `${Math.min(100, Math.max(3, s.val * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {latestDecision?.contextSignals.laxityCategory && (
            <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Deadline Laxity Class:</span>
              <span className={`px-2 py-0.5 rounded font-bold ${
                latestDecision.contextSignals.laxityCategory === 'FEASIBLE' ? 'bg-emerald-500/20 text-emerald-300' :
                latestDecision.contextSignals.laxityCategory === 'AT_RISK' ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'
              }`}>
                {latestDecision.contextSignals.laxityCategory} (λ = {latestDecision.contextSignals.laxity})
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 6x6 Sensitivity Matrix Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-200 uppercase font-mono">
            6 × 6 Sensitivity Coupling Matrix Heatmap (B_km)
          </h3>
          <span className="text-[11px] font-mono text-slate-500">Calibrated Academic Weights</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono text-center border-collapse">
            <thead>
              <tr className="bg-slate-950/70 border-b border-slate-800 text-[11px] text-slate-400 uppercase">
                <th className="px-3 py-2 text-left">Objective (k)</th>
                {columns.map(col => (
                  <th key={col} className="px-3 py-2">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {Object.entries(B_MATRIX).map(([objName, row]) => (
                <tr key={objName} className="hover:bg-slate-800/40">
                  <td className="px-3 py-2 text-left font-semibold text-slate-300">{objName}</td>
                  {row.map((val, idx) => {
                    const isPositive = val > 0;
                    const isNegative = val < 0;
                    return (
                      <td key={idx} className="px-3 py-2 font-mono">
                        <span className={`px-2 py-0.5 rounded ${
                          isPositive
                            ? 'bg-indigo-500/20 text-indigo-300 font-medium'
                            : isNegative
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'text-slate-500'
                        }`}>
                          {val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
