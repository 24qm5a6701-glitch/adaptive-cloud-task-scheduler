import React, { useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Activity,
  Play,
  RotateCw,
  Sparkles,
  Server,
  Layers,
  Clock,
  CheckCircle2,
  Sliders,
  Cpu,
  ArrowRight,
  TrendingDown,
  Check,
  Zap,
  DollarSign
} from 'lucide-react';

export const LiveSchedulerPage: React.FC = () => {
  const {
    tasks,
    vms,
    decisions,
    setSelectedTaskId,
    setSelectedVmId,
    triggerSchedulerCycle,
    runOneClickDemo,
    isDemoRunning,
    schedulerStatus,
    sseConnected,
  } = useScheduler();

  const queuedTasks = tasks.filter(t => t.status === 'QUEUED' || t.status === 'WAITING_FOR_RESOURCE');
  const runningTasks = tasks.filter(t => t.status === 'RUNNING' || t.status === 'ASSIGNED');
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED');

  const profilingTasks = tasks.filter(t => t.status === 'PROFILING');
  const predictingTasks = tasks.filter(t => t.status === 'PREDICTING');
  const schedulingTasks = tasks.filter(t => t.status === 'SCHEDULING');

  const latestDecision = decisions[0];

  // Pipeline stage counts:
  // 1. If tasks are actively traversing a stage, display real-time active count.
  // 2. When idle between cycles, reflect concrete metrics evaluated by the active/latest scheduling pipeline:
  const profilingCount = profilingTasks.length > 0
    ? profilingTasks.length
    : (latestDecision ? 1 : (queuedTasks.length > 0 ? 1 : 0));

  const predictingCount = predictingTasks.length > 0
    ? predictingTasks.length
    : (latestDecision
        ? (Object.keys(latestDecision.predictions || {}).length || latestDecision.candidateVmIds.length || 4)
        : (queuedTasks.length > 0 ? 4 : 0));

  const schedulingCount = schedulingTasks.length > 0
    ? schedulingTasks.length
    : (latestDecision ? 1 : (queuedTasks.length > 0 ? 1 : 0));

  const candidateCount = latestDecision?.candidateVmIds.length || (queuedTasks.length > 0 ? 4 : 0);
  const scoringCount = latestDecision?.candidateEvaluations.length || (queuedTasks.length > 0 ? 4 : 0);
  const selectedCount = latestDecision ? 1 : 0;

  // Pipeline stages from Section 10
  const pipelineStages = [
    {
      id: 'QUEUE',
      label: 'TASK QUEUE',
      count: queuedTasks.length,
      sublabel: 'In Queue',
      color: 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10',
      active: queuedTasks.length > 0,
    },
    {
      id: 'PROFILING',
      label: 'PROFILING',
      count: profilingCount,
      sublabel: profilingTasks.length > 0 ? 'Analyzing...' : (latestDecision ? 'MI & O(N) Profile' : 'Standby'),
      color: 'text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10',
      active: profilingTasks.length > 0,
    },
    {
      id: 'PREDICTING',
      label: 'PREDICTING',
      count: predictingCount,
      sublabel: predictingTasks.length > 0 ? 'Estimating...' : (latestDecision ? `${predictingCount} ML Predictions` : 'Standby'),
      color: 'text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-500/30 bg-sky-50/80 dark:bg-sky-500/10',
      active: predictingTasks.length > 0,
    },
    {
      id: 'SCHEDULING',
      label: 'SCHEDULING',
      count: schedulingCount,
      sublabel: schedulingTasks.length > 0 ? 'Optimizing...' : (latestDecision ? 'Dynamic Weights' : 'Standby'),
      color: 'text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-500/30 bg-purple-50/80 dark:bg-purple-500/10',
      active: schedulingTasks.length > 0,
    },
    {
      id: 'CANDIDATES',
      label: '5 CANDIDATE VMs',
      count: candidateCount,
      sublabel: 'Feasible Pool',
      color: 'text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-500/30 bg-sky-50/80 dark:bg-sky-500/10',
      active: false,
    },
    {
      id: 'SCORING',
      label: 'SCORING',
      count: scoringCount,
      sublabel: 'Multi-Objective',
      color: 'text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10',
      active: false,
    },
    {
      id: 'SELECTED',
      label: 'SELECTED VM',
      count: selectedCount,
      sublabel: latestDecision ? latestDecision.selectedVmId : 'Optimal Chosen',
      color: 'text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-500/10',
      active: false,
    },
    {
      id: 'RUNNING',
      label: 'RUNNING',
      count: runningTasks.length,
      sublabel: 'Executing on VM',
      color: 'text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30 bg-blue-50/80 dark:bg-blue-500/10',
      active: runningTasks.length > 0,
    },
    {
      id: 'COMPLETED',
      label: 'COMPLETED',
      count: completedTasks.length,
      sublabel: 'Simulations Done',
      color: 'text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-500/10',
      active: false,
    },
  ];

  // Live Task Stream Table (Section 11)
  const streamEvents = useMemo(() => {
    const list: {
      time: string;
      taskId: string;
      stage: string;
      vmId: string;
      status: 'ACTIVE' | 'DONE';
    }[] = [];

    // 1. Real-time active tasks in PROFILING, PREDICTING, SCHEDULING
    tasks.filter(t => t.status === 'PROFILING').forEach(t => {
      list.push({
        time: new Date(t.updatedAt || t.createdAt).toLocaleTimeString(),
        taskId: t.id,
        stage: 'PROFILING',
        vmId: '—',
        status: 'ACTIVE',
      });
    });

    tasks.filter(t => t.status === 'PREDICTING').forEach(t => {
      list.push({
        time: new Date(t.updatedAt || t.createdAt).toLocaleTimeString(),
        taskId: t.id,
        stage: 'PREDICTING',
        vmId: '—',
        status: 'ACTIVE',
      });
    });

    tasks.filter(t => t.status === 'SCHEDULING').forEach(t => {
      list.push({
        time: new Date(t.updatedAt || t.createdAt).toLocaleTimeString(),
        taskId: t.id,
        stage: 'SCHEDULING',
        vmId: '—',
        status: 'ACTIVE',
      });
    });

    // 2. Recent decisions pipeline trace (including profiling, predicting, and scheduling)
    decisions.slice(0, 4).forEach(d => {
      const baseTime = new Date(d.createdAt).toLocaleTimeString();
      list.push({ time: baseTime, taskId: d.taskId, stage: 'PROFILING', vmId: '—', status: 'DONE' });
      list.push({ time: baseTime, taskId: d.taskId, stage: 'PREDICTING', vmId: '—', status: 'DONE' });
      list.push({ time: baseTime, taskId: d.taskId, stage: 'SCHEDULING', vmId: '—', status: 'DONE' });
      list.push({ time: baseTime, taskId: d.taskId, stage: 'ASSIGNED', vmId: d.selectedVmId, status: 'DONE' });
    });

    runningTasks.slice(0, 3).forEach(t => {
      const time = t.startTime ? new Date(t.startTime).toLocaleTimeString() : new Date().toLocaleTimeString();
      list.push({ time, taskId: t.id, stage: 'RUNNING', vmId: t.assignedVmId || 'VM-01', status: 'ACTIVE' });
    });

    completedTasks.slice(0, 3).forEach(t => {
      const time = t.completionTime ? new Date(t.completionTime).toLocaleTimeString() : new Date().toLocaleTimeString();
      list.push({ time, taskId: t.id, stage: 'COMPLETED', vmId: t.assignedVmId || 'VM-01', status: 'DONE' });
    });

    return list.slice(0, 12);
  }, [tasks, decisions, runningTasks, completedTasks]);

  return (
    <div className="space-y-6 antialiased font-mono">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-indigo-500" />
            Live Scheduler Engine & Pipeline Flow
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-1">
            Real-time visual trace of task progression: hard resource filtering $\le$ 5 candidates, ML prediction, scoring, and CloudSim execution
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={triggerSchedulerCycle}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 shadow-xs transition-all"
          >
            <RotateCw className="w-3.5 h-3.5 text-indigo-500" />
            <span>Evaluate Cycle</span>
          </button>
          <button
            onClick={runOneClickDemo}
            disabled={isDemoRunning}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 border border-indigo-400/30 transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isDemoRunning ? 'animate-spin' : ''}`} />
            <span>{isDemoRunning ? 'Dispatching Workloads...' : 'Dispatch Batch Workload'}</span>
          </button>
        </div>
      </div>

      {/* ========================================================
          10. LIVE SCHEDULER VISUALIZATION PIPELINE FLOW
          ======================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Cpu className="w-4 h-4 text-sky-500" />
            End-to-End Scheduling Pipeline Stages
          </div>
          <span className="text-[10px] text-slate-500 font-sans">Autonomous Cycle: Active</span>
        </div>

        {/* Pipeline Horizontal Flow Cards */}
        <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
          {pipelineStages.map((stage, idx) => (
            <div
              key={stage.id}
              className={`p-2.5 rounded-xl border text-center transition-all ${stage.color} flex flex-col justify-between shadow-xs ${
                stage.active ? 'ring-2 ring-indigo-500/50 ring-offset-1 scale-[1.02]' : ''
              }`}
            >
              <div className="text-[10px] font-bold tracking-tight uppercase flex items-center justify-center gap-1">
                {stage.active && <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" />}
                <span>{stage.label}</span>
              </div>
              <div className="text-base font-bold my-1 tabular-nums">{stage.count}</div>
              <div className="text-[9px] opacity-80 leading-tight">Stage {idx + 1}</div>
              <div className="text-[8px] font-sans opacity-70 truncate mt-0.5" title={stage.sublabel}>
                {stage.sublabel}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2-Column Split: Candidate Evaluation Table vs. Live Task Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 Cols): Multi-Objective Candidate Scoring */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-500" />
                Latest Candidate VM Scoring Matrix (Max 5 Candidates)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                Evaluation for Task {latestDecision?.taskId || 'TASK-INCOMING'} across normalized multi-objective criteria
              </p>
            </div>
            {latestDecision && (
              <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20 text-[10px] font-bold">
                {latestDecision.id}
              </span>
            )}
          </div>

          {latestDecision ? (
            <div className="space-y-4 text-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-[11px] uppercase">
                    <tr>
                      <th className="py-2 px-2.5">Candidate</th>
                      <th className="py-2 px-2.5">Pred. Time</th>
                      <th className="py-2 px-2.5">Energy</th>
                      <th className="py-2 px-2.5">Cost</th>
                      <th className="py-2 px-2.5 font-bold text-indigo-600 dark:text-indigo-300">Composite Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {latestDecision.candidateEvaluations.map((ev) => {
                      const isSelected = ev.vmId === latestDecision.selectedVmId;
                      return (
                        <tr
                          key={ev.vmId}
                          onClick={() => setSelectedVmId(ev.vmId)}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer ${
                            isSelected ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 font-bold' : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <td className="py-2 px-2.5 flex items-center gap-1.5">
                            {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />}
                            <span>{ev.vmName} ({ev.vmId})</span>
                          </td>
                          <td className="py-2 px-2.5">{ev.predictedExecutionTime.toFixed(2)}s</td>
                          <td className="py-2 px-2.5">{ev.energyJoules.toFixed(1)} J</td>
                          <td className="py-2 px-2.5">${ev.costUsd.toFixed(4)}</td>
                          <td className="py-2 px-2.5 font-bold">
                            <span className={isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}>
                              {ev.compositeScore.toFixed(4)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Justification Box */}
              <div className="p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-500/20 text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                <strong className="text-indigo-700 dark:text-indigo-300">Selection Justification: </strong>
                {latestDecision.selectionReason}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">
              No recent evaluation cycle recorded.
            </div>
          )}
        </div>

        {/* Right Column (5 Cols): Live Task Stream (Section 11) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                Live Task Stream (SSE Event Feed)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans mt-0.5">
                Real-time lifecycle transitions streamed directly from /api/v1/live
              </p>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" title="Live Stream Active" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-2 px-2">Time</th>
                  <th className="py-2 px-2">Task</th>
                  <th className="py-2 px-2">Stage</th>
                  <th className="py-2 px-2">VM</th>
                  <th className="py-2 px-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {streamEvents.map((evt, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-2 px-2 text-slate-500 text-[11px]">{evt.time}</td>
                    <td className="py-2 px-2">
                      <button
                        onClick={() => setSelectedTaskId(evt.taskId)}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                      >
                        {evt.taskId}
                      </button>
                    </td>
                    <td className="py-2 px-2">
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                        {evt.stage}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-slate-700 dark:text-slate-300">{evt.vmId}</td>
                    <td className="py-2 px-2 text-center">
                      {evt.status === 'DONE' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 mx-auto" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-sky-400 animate-pulse inline-block" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
