import React, { useState } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  GitCommit,
  Activity,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  Search,
  Sliders,
  ChevronDown,
  ChevronUp,
  Zap,
  DollarSign,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip
} from 'recharts';

export const DecisionsPage: React.FC = () => {
  const { decisions, setSelectedTaskId, setSelectedVmId } = useScheduler();
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(decisions[0]?.id || null);

  const filtered = decisions.filter(d => {
    if (!search) return true;
    const q = search.toLowerCase();
    return d.id.toLowerCase().includes(q) || d.taskId.toLowerCase().includes(q) || d.selectedVmId.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6 antialiased font-mono">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <GitCommit className="w-5 h-5 text-indigo-400" />
            Scheduling Decision Matrix & Explainability Audit
          </h1>
          <p className="text-xs text-slate-400 font-sans mt-1">
            Complete mathematical audit: hard resource filtering, 5-candidate pool restriction, dynamic weights, and utility scoring
          </p>
        </div>

        <div className="text-xs text-slate-400">
          Decisions Recorded: <span className="text-white font-bold">{decisions.length}</span>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-500 ml-2" />
        <input
          type="text"
          placeholder="Filter decisions by Decision ID, Task ID, or Selected VM..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-transparent text-xs text-white focus:outline-none"
        />
      </div>

      {/* Decisions List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 border border-slate-800 rounded-xl">
            No scheduling decisions found. Trigger a scheduler cycle or submit a task to generate decisions.
          </div>
        ) : (
          filtered.map(dec => {
            const isExpanded = expandedId === dec.id;
            const radarData = [
              { subject: 'Time', weight: Number((dec.dynamicWeights.time * 100).toFixed(1)) },
              { subject: 'Utilization', weight: Number((dec.dynamicWeights.utilization * 100).toFixed(1)) },
              { subject: 'Load Bal.', weight: Number((dec.dynamicWeights.loadBalance * 100).toFixed(1)) },
              { subject: 'Energy', weight: Number((dec.dynamicWeights.energy * 100).toFixed(1)) },
              { subject: 'Cost', weight: Number((dec.dynamicWeights.cost * 100).toFixed(1)) },
              { subject: 'Deadline', weight: Number((dec.dynamicWeights.deadline * 100).toFixed(1)) },
            ];

            return (
              <div
                key={dec.id}
                className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm"
              >
                {/* Decision Bar */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : dec.id)}
                  className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-indigo-400 text-xs">{dec.id}</span>
                    <span className="text-slate-600">|</span>
                    <span className="text-xs text-slate-300">
                      Task: <strong className="text-white">{dec.taskId}</strong>
                    </span>
                    <span className="text-slate-600">|</span>
                    <span className="text-xs text-emerald-400 font-semibold">
                      Winner: {dec.selectedVmId}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span>Pool: <strong className="text-slate-200">{dec.candidateVmIds.length} VMs</strong></span>
                    <span>Latency: <strong className="text-slate-200">{dec.decisionTimeMs.toFixed(2)} ms</strong></span>
                    <span>{new Date(dec.createdAt).toLocaleTimeString()}</span>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="p-5 border-t border-slate-800 bg-slate-950/60 space-y-5 text-xs">
                    {/* Candidate Funnel Badge */}
                    <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-400">
                        <span>15 Cluster VMs</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                        <span className="text-sky-300 font-semibold">Feasible Subset</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                        <span className="text-indigo-300 font-semibold">{dec.candidateVmIds.length} Candidate VMs</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                        <span className="text-emerald-400 font-bold">{dec.selectedVmId} Selected</span>
                      </div>
                      <span className="text-[10px] text-slate-500">Pruning Bound: Max 5</span>
                    </div>

                    {/* Candidate Evaluation Table (Section 17) */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase text-slate-300">
                        Candidate VM Evaluation & Composite Scores:
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 text-[11px] uppercase">
                            <tr>
                              <th className="py-2 px-3">VM Candidate</th>
                              <th className="py-2 px-3">Predicted Time</th>
                              <th className="py-2 px-3">Utilization</th>
                              <th className="py-2 px-3">Load Balance</th>
                              <th className="py-2 px-3">Energy (J)</th>
                              <th className="py-2 px-3">Cost ($)</th>
                              <th className="py-2 px-3">Deadline Tardiness</th>
                              <th className="py-2 px-3 font-bold text-indigo-300">Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {dec.candidateEvaluations.map(ev => {
                              const isWinner = ev.vmId === dec.selectedVmId;
                              return (
                                <tr
                                  key={ev.vmId}
                                  onClick={() => setSelectedVmId(ev.vmId)}
                                  className={`hover:bg-slate-800/30 transition-colors cursor-pointer ${
                                    isWinner ? 'bg-emerald-500/10 text-emerald-200 font-bold' : 'text-slate-300'
                                  }`}
                                >
                                  <td className="py-2 px-3 flex items-center gap-1.5">
                                    {isWinner && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                                    <span>{ev.vmName} ({ev.vmId})</span>
                                  </td>
                                  <td className="py-2 px-3">{ev.predictedExecutionTime.toFixed(2)}s</td>
                                  <td className="py-2 px-3">{ev.cpuUtilizationImpact ? (ev.cpuUtilizationImpact * 100).toFixed(0) : '60'}%</td>
                                  <td className="py-2 px-3">{ev.loadImbalanceMetric.toFixed(2)}</td>
                                  <td className="py-2 px-3">{ev.energyJoules.toFixed(1)} J</td>
                                  <td className="py-2 px-3">${ev.costUsd.toFixed(4)}</td>
                                  <td className="py-2 px-3">{ev.deadlineTardiness ? ev.deadlineTardiness.toFixed(2) : '0.00'}s</td>
                                  <td className="py-2 px-3 font-bold">
                                    <span className={isWinner ? 'text-emerald-400' : 'text-slate-400'}>
                                      {ev.compositeScore.toFixed(4)} {isWinner && '← SELECTED'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Dynamic Weights Radar & Context Signals Split */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                      {/* Radar Chart */}
                      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-semibold uppercase text-slate-300">Dynamic Objective Weights ($w_k$):</span>
                          <span className="text-indigo-400">Σ = 1.000</span>
                        </div>
                        <div className="h-44 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <RadarChart data={radarData}>
                              <PolarGrid stroke="#334155" />
                              <PolarAngleAxis dataKey="subject" stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} />
                              <PolarRadiusAxis angle={30} domain={[0, 40]} stroke="#475569" tick={{ fontSize: 9 }} />
                              <Radar name="Weights" dataKey="weight" stroke="#6366f1" fill="#6366f1" fillOpacity={0.4} />
                            </RadarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Context Signals & Laxity */}
                      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                        <div className="text-[11px] font-semibold uppercase text-slate-300">
                          Real-Time Context Signals ($s_m$):
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div className="p-2 rounded bg-slate-950 border border-slate-800/80">
                            <span className="text-slate-500 block">CPU Load:</span>
                            <strong className="text-slate-200">{((dec.contextSignals?.cpuUtilization ?? 0.6) * 100).toFixed(0)}%</strong>
                          </div>
                          <div className="p-2 rounded bg-slate-950 border border-slate-800/80">
                            <span className="text-slate-500 block">RAM Load:</span>
                            <strong className="text-slate-200">{((dec.contextSignals?.ramUtilization ?? 0.55) * 100).toFixed(0)}%</strong>
                          </div>
                          <div className="p-2 rounded bg-slate-950 border border-slate-800/80">
                            <span className="text-slate-500 block">Queue Pressure:</span>
                            <strong className="text-amber-400">{((dec.contextSignals?.queuePressure ?? 0.2) * 100).toFixed(0)}%</strong>
                          </div>
                          <div className="p-2 rounded bg-slate-950 border border-slate-800/80">
                            <span className="text-slate-500 block">Overload Fraction:</span>
                            <strong className="text-rose-400">{((dec.contextSignals?.overloadFraction ?? 0.0) * 100).toFixed(0)}%</strong>
                          </div>
                          <div className="p-2 rounded bg-slate-950 border border-slate-800/80">
                            <span className="text-slate-500 block">Energy Pressure:</span>
                            <strong className="text-emerald-400">{((dec.contextSignals?.energyPressure ?? 0.4) * 100).toFixed(0)}%</strong>
                          </div>
                          <div className="p-2 rounded bg-slate-950 border border-slate-800/80">
                            <span className="text-slate-500 block">Deadline Laxity:</span>
                            <strong className="text-indigo-400">{dec.contextSignals?.laxityCategory || 'FEASIBLE'}</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Explainability Callout */}
                    <div className="p-3.5 rounded-lg bg-indigo-950/30 border border-indigo-500/20 text-slate-300 leading-relaxed text-xs">
                      <strong className="text-indigo-300">Decision Justification: </strong>
                      {dec.selectionReason}
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => setSelectedTaskId(dec.taskId)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 hover:underline text-xs transition-colors"
                      >
                        Inspect Full Task Lifecycle Details →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
