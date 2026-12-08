import React, { useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  PlaySquare,
  Server,
  Layers,
  Zap,
  CheckCircle2,
  Clock,
  Cpu,
  BarChart3,
  RotateCw
} from 'lucide-react';

export const SimulationRunsPage: React.FC = () => {
  const { decisions, tasks, isDemoRunning, runOneClickDemo, triggerSchedulerCycle } = useScheduler();

  const runs = useMemo(() => {
    const runMap: Record<string, {
      runId: string;
      timestamp: string;
      tasksCount: number;
      decisions: typeof decisions;
      avgDecisionTime: number;
      selectedVms: string[];
    }> = {};

    decisions.forEach(d => {
      const runId = d.schedulerRunId || 'RUN-INITIAL';
      if (!runMap[runId]) {
        runMap[runId] = {
          runId,
          timestamp: d.createdAt,
          tasksCount: 0,
          decisions: [],
          avgDecisionTime: 0,
          selectedVms: [],
        };
      }
      runMap[runId].tasksCount++;
      runMap[runId].decisions.push(d);
      if (!runMap[runId].selectedVms.includes(d.selectedVmId)) {
        runMap[runId].selectedVms.push(d.selectedVmId);
      }
    });

    Object.values(runMap).forEach(r => {
      r.avgDecisionTime = r.decisions.reduce((acc, d) => acc + d.decisionTimeMs, 0) / Math.max(1, r.decisions.length);
    });

    return Object.values(runMap);
  }, [decisions]);

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight font-mono flex items-center gap-2.5">
            <PlaySquare className="w-5 h-5 text-indigo-400" />
            Simulation Runs & Evaluation Cycles
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Chronological audit of scheduler execution runs and candidate evaluations
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={triggerSchedulerCycle}
            className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5"
          >
            <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
            Trigger Run Cycle
          </button>
          <button
            onClick={runOneClickDemo}
            disabled={isDemoRunning}
            className="px-4 py-1.5 rounded-lg text-xs font-mono font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <PlaySquare className={`w-3.5 h-3.5 ${isDemoRunning ? 'animate-spin' : ''}`} />
            {isDemoRunning ? 'Running Batch...' : 'Run Simulation Batch'}
          </button>
        </div>
      </div>

      {/* Runs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Run ID</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Scheduled Tasks</th>
                <th className="px-4 py-3">Mean Decision Latency</th>
                <th className="px-4 py-3">Selected VMs</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500 font-mono">
                    No simulation runs recorded yet. Trigger a scheduling cycle to start.
                  </td>
                </tr>
              ) : (
                runs.map(run => (
                  <tr key={run.runId} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-indigo-300 font-semibold">{run.runId}</td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(run.timestamp).toLocaleTimeString()} • {new Date(run.timestamp).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      <span className="font-bold text-white">{run.tasksCount}</span> tasks evaluated
                    </td>
                    <td className="px-4 py-3 text-emerald-400 font-medium">
                      {run.avgDecisionTime.toFixed(2)} ms
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      <div className="flex flex-wrap gap-1">
                        {run.selectedVms.map(v => (
                          <span key={v} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] text-sky-300">
                            {v}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-medium">
                        <CheckCircle2 className="w-3 h-3" /> COMPLETED
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
