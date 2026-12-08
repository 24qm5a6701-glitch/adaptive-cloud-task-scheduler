import React, { useState } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import { Experiment, ScenarioType, SchedulerType } from '../../types';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  FlaskConical,
  Play,
  RotateCcw,
  Download,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Sparkles,
  BarChart3,
  Layers,
  FileSpreadsheet
} from 'lucide-react';

export const ExperimentsPage: React.FC = () => {
  const { experiments, refreshAll } = useScheduler();

  const [name, setName] = useState('');
  const [scenario, setScenario] = useState<ScenarioType>('MEDIUM_LOAD');
  const [scheduler, setScheduler] = useState<SchedulerType>('ADAPTIVE_AI');
  const [taskCount, setTaskCount] = useState(50);
  const [seed, setSeed] = useState(42);
  const [ablationOption, setAblationOption] = useState('FULL_SYSTEM');
  const [running, setRunning] = useState(false);
  const [benchmarking, setBenchmarking] = useState(false);

  const handleRunExperiment = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      await ApiClient.runExperiment({
        name: name || `Evaluation: ${scheduler} (${scenario})`,
        scenario,
        scheduler,
        taskCount,
        seed,
        ablationOption,
      });
      await refreshAll();
      setName('');
    } catch (err) {
      console.error('Experiment failed', err);
    } finally {
      setRunning(false);
    }
  };

  const handleRunBenchmarkSuite = async () => {
    setBenchmarking(true);
    try {
      await ApiClient.runBenchmarkSuite({
        scenario,
        taskCount,
        seed,
      });
      await refreshAll();
    } catch (err) {
      console.error('Benchmark suite error', err);
    } finally {
      setBenchmarking(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      'ID',
      'Name',
      'Scheduler',
      'Scenario',
      'TaskCount',
      'Seed',
      'Makespan(s)',
      'AvgWait(s)',
      'AvgExec(s)',
      'Throughput',
      'CPU_Util(%)',
      'Imbalance',
      'ViolationRate',
      'Energy(J)',
      'Cost($)',
    ];

    const rows = experiments.map(e => [
      e.id,
      `"${e.name}"`,
      e.scheduler,
      e.scenario,
      e.taskCount,
      e.seed,
      e.results?.makespan || '',
      e.results?.averageWaitingTime || '',
      e.results?.averageExecutionTime || '',
      e.results?.throughput || '',
      e.results?.cpuUtilizationMean || '',
      e.results?.loadImbalanceDegree || '',
      e.results?.deadlineViolationRate || '',
      e.results?.totalEnergyJoules || '',
      e.results?.totalCostUsd || '',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `adaptiveai_experiments_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-mono text-white flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-indigo-400" />
            <span>Academic Experiment Management & Evaluation</span>
          </h2>
          <p className="text-xs text-slate-400">
            Execute reproducible, deterministic cloud scheduling experiments using seedable workloads.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exportCsv}
            disabled={experiments.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono transition-all disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleRunBenchmarkSuite}
            disabled={benchmarking}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-indigo-600/25 transition-all font-mono"
          >
            <Sparkles className={`w-3.5 h-3.5 ${benchmarking ? 'animate-spin' : ''}`} />
            <span>{benchmarking ? 'Benchmarking 7 Algorithms...' : 'Run 7-Algorithm Benchmark'}</span>
          </button>
        </div>
      </div>

      {/* Experiment Runner Form */}
      <form onSubmit={handleRunExperiment} className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4 font-mono">
        <h3 className="text-xs font-bold uppercase text-white flex items-center gap-2 border-b border-slate-800 pb-2">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <span>Configure & Launch Experiment</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="text-slate-400">Algorithm / Scheduler</label>
            <select
              value={scheduler}
              onChange={e => setScheduler(e.target.value as SchedulerType)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="ADAPTIVE_AI">Adaptive AI (Proposed)</option>
              <option value="FIXED_WEIGHT">Fixed-Weight Multi-Objective</option>
              <option value="FCFS">First-Come First-Served (FCFS)</option>
              <option value="ROUND_ROBIN">Round Robin (RR)</option>
              <option value="MIN_MIN">Min-Min Heuristic</option>
              <option value="PRIORITY">Priority Scheduler</option>
              <option value="EARLIEST_FINISH">Earliest Finish Time (EFT)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-400">Workload Scenario</label>
            <select
              value={scenario}
              onChange={e => setScenario(e.target.value as ScenarioType)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="LOW_LOAD">Low Load (Relaxed contention)</option>
              <option value="MEDIUM_LOAD">Medium Load (Balanced)</option>
              <option value="HIGH_LOAD">High Load (Congested)</option>
              <option value="BURSTY">Bursty Arrivals (Flash crowd)</option>
              <option value="CPU_INTENSIVE">CPU Intensive (Video & ML)</option>
              <option value="MEMORY_INTENSIVE">Memory Intensive (Big Data)</option>
              <option value="DEADLINE_SENSITIVE">Deadline Sensitive (Tight SLA)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-400">Task Count</label>
            <select
              value={taskCount}
              onChange={e => setTaskCount(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value={20}>20 Cloudlets (Fast Test)</option>
              <option value={50}>50 Cloudlets (Standard)</option>
              <option value={100}>100 Cloudlets (Comprehensive)</option>
              <option value={200}>200 Cloudlets (Stress Evaluation)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
          <div className="space-y-1.5">
            <label className="text-slate-400">Deterministic Seed (Reproducibility)</label>
            <input
              type="number"
              value={seed}
              onChange={e => setSeed(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-400">Ablation Mode (Optional)</label>
            <select
              value={ablationOption}
              onChange={e => setAblationOption(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="FULL_SYSTEM">Full System (Standard)</option>
              <option value="NO_DYNAMIC_WEIGHTING">No Dynamic Weighting</option>
              <option value="NO_ML_PREDICTION">No ML Prediction (Fallback heuristic)</option>
              <option value="NO_DEADLINE_SIGNAL">No Deadline Signal</option>
              <option value="NO_ENERGY_SIGNAL">No Energy Signal</option>
              <option value="FIXED_WEIGHTS">Fixed Weights</option>
              <option value="RANDOM_WEIGHTS">Random Weights</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={running}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all font-mono disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{running ? 'Running Simulation...' : 'Launch Experiment'}</span>
          </button>
        </div>
      </form>

      {/* Experiments History Table */}
      <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4 font-mono">
        <h3 className="text-xs font-bold uppercase text-white flex items-center gap-2 border-b border-slate-800 pb-2">
          <BarChart3 className="w-4 h-4 text-purple-400" />
          <span>Recorded Experiment Results ({experiments.length})</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Experiment</th>
                <th className="py-2.5 px-3">Scheduler</th>
                <th className="py-2.5 px-3">Scenario</th>
                <th className="py-2.5 px-3">Tasks</th>
                <th className="py-2.5 px-3">Makespan</th>
                <th className="py-2.5 px-3">Avg Wait</th>
                <th className="py-2.5 px-3">Throughput</th>
                <th className="py-2.5 px-3">Imbalance</th>
                <th className="py-2.5 px-3">Energy</th>
                <th className="py-2.5 px-3">Cost</th>
                <th className="py-2.5 px-3">Violations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {experiments.map(exp => (
                <tr key={exp.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-3 font-semibold text-white">
                    <div>{exp.name}</div>
                    <div className="text-[10px] text-slate-500">Seed: {exp.seed}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      exp.scheduler === 'ADAPTIVE_AI'
                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                        : 'bg-slate-800 text-slate-300'
                    }`}>
                      {exp.scheduler}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">{exp.scenario}</td>
                  <td className="py-2.5 px-3 text-slate-300">{exp.taskCount}</td>
                  <td className="py-2.5 px-3 font-bold text-white">
                    {exp.results?.makespan ? `${exp.results.makespan}s` : '-'}
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">
                    {exp.results?.averageWaitingTime ? `${exp.results.averageWaitingTime}s` : '-'}
                  </td>
                  <td className="py-2.5 px-3 text-emerald-400">
                    {exp.results?.throughput ? `${exp.results.throughput} t/s` : '-'}
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">
                    {exp.results?.loadImbalanceDegree ?? '-'}
                  </td>
                  <td className="py-2.5 px-3 text-purple-300">
                    {exp.results?.totalEnergyJoules ? `${(exp.results.totalEnergyJoules / 1000).toFixed(1)} kJ` : '-'}
                  </td>
                  <td className="py-2.5 px-3 text-amber-300">
                    {exp.results?.totalCostUsd ? `$${exp.results.totalCostUsd}` : '-'}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className={exp.results && exp.results.deadlineViolationRate > 0.1 ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                      {exp.results?.deadlineViolationRate !== undefined ? `${(exp.results.deadlineViolationRate * 100).toFixed(1)}%` : '-'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
