import React, { useState, useEffect } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import { SchedulerConfig, DynamicWeights } from '../../types';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Settings,
  BookOpen,
  Save,
  CheckCircle2,
  Sliders,
  Cpu,
  Layers,
  Sparkles,
  Info,
  FileSpreadsheet,
  ArrowRight
} from 'lucide-react';

export const SettingsAndResearchPage: React.FC = () => {
  const { config, refreshAll, setActiveTab } = useScheduler();

  const [maxCandidateVms, setMaxCandidateVms] = useState(5);
  const [schedulerIntervalMs, setSchedulerIntervalMs] = useState(2500);
  const [monitorIntervalMs, setMonitorIntervalMs] = useState(2000);
  const [weightingMode, setWeightingMode] = useState<'DYNAMIC' | 'FIXED' | 'RANDOM'>('DYNAMIC');
  const [queuePolicy, setQueuePolicy] = useState<'FIFO' | 'PRIORITY' | 'DEADLINE' | 'PRIORITY_DEADLINE_AGING'>('PRIORITY_DEADLINE_AGING');

  // Base Weights
  const [weights, setWeights] = useState<DynamicWeights>({
    time: 0.25,
    utilization: 0.20,
    loadBalance: 0.20,
    energy: 0.15,
    cost: 0.10,
    deadline: 0.10,
  });

  // Load Coefficients
  const [a1Cpu, setA1Cpu] = useState(0.35);
  const [a2Ram, setA2Ram] = useState(0.25);
  const [a3Queue, setA3Queue] = useState(0.25);
  const [a4Overload, setA4Overload] = useState(0.15);

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (config) {
      setMaxCandidateVms(config.maxCandidateVms || 5);
      setSchedulerIntervalMs(config.schedulerIntervalMs || 2500);
      setMonitorIntervalMs(config.monitorIntervalMs || 2000);
      setWeightingMode(config.weightingMode || 'DYNAMIC');
      setQueuePolicy(config.queuePolicy || 'PRIORITY_DEADLINE_AGING');
      if (config.baseWeights) setWeights(config.baseWeights);
      if (config.loadCoefficients) {
        setA1Cpu(config.loadCoefficients.a1Cpu);
        setA2Ram(config.loadCoefficients.a2Ram);
        setA3Queue(config.loadCoefficients.a3Queue);
        setA4Overload(config.loadCoefficients.a4Overload);
      }
    }
  }, [config]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    try {
      await ApiClient.updateSchedulerConfig({
        maxCandidateVms: Number(maxCandidateVms),
        schedulerIntervalMs: Number(schedulerIntervalMs),
        monitorIntervalMs: Number(monitorIntervalMs),
        weightingMode,
        queuePolicy,
        baseWeights: weights,
        loadCoefficients: { a1Cpu, a2Ram, a3Queue, a4Overload },
      });
      await refreshAll();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save config:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 font-mono antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-indigo-400" />
          <span>Scheduler Configuration & Academic Research Methodology</span>
        </h2>
        <p className="text-xs text-slate-400">
          Tune operational parameters, dynamic weight sensitivity matrices, and review formal research methodology.
        </p>
      </div>

      {/* Automated Health Reports Banner Link */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-sky-950/40 via-indigo-950/30 to-slate-900 border border-sky-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 flex-shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>Automated System Health Reports & SLA Auditing</span>
              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                New Feature
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">
              Schedule recurrent cluster telemetry audits delivered via email or downloaded periodically as HTML, JSON, CSV, or Markdown.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('health_reports')}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white shadow-md shadow-sky-600/25 transition-colors flex-shrink-0"
        >
          <span>Configure Reports</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Configuration Form */}
      <form onSubmit={handleSave} className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-xs font-bold uppercase text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-400" />
            <span>Core Scheduler Daemon Hyperparameters</span>
          </h3>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Updating Settings...' : 'Save Configuration'}</span>
          </button>
        </div>

        {saveSuccess && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>Scheduler configuration updated and applied live across background daemons!</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="text-slate-400">Max Candidate VMs (Rule 12)</label>
            <input
              type="number"
              min={1}
              max={15}
              value={maxCandidateVms}
              onChange={e => setMaxCandidateVms(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            />
            <span className="text-[10px] text-slate-500">Default: 5 candidate VMs</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-400">Weighting Mode</label>
            <select
              value={weightingMode}
              onChange={e => setWeightingMode(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="DYNAMIC">DYNAMIC (Context-driven exp(B·s))</option>
              <option value="FIXED">FIXED (Static base weights)</option>
              <option value="RANDOM">RANDOM (Ablation baseline)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-400">Queue Sorting Policy</label>
            <select
              value={queuePolicy}
              onChange={e => setQueuePolicy(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="PRIORITY_DEADLINE_AGING">Priority + Deadline + Aging (Default)</option>
              <option value="FIFO">FIFO (First-In First-Out)</option>
              <option value="PRIORITY">Pure Priority Order</option>
              <option value="DEADLINE">Earliest Deadline First</option>
            </select>
          </div>
        </div>

        {/* Base Dynamic Weights */}
        <div className="space-y-3 pt-3 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300">Base Objective Weights (w0_k):</span>
            <span className="text-[11px] text-slate-500">Normalizes dynamically around these baselines</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
            {Object.entries(weights).map(([k, v]) => (
              <div key={k} className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                <label className="text-slate-400 capitalize text-[11px]">{k}</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={v}
                  onChange={e => setWeights(prev => ({ ...prev, [k]: Number(e.target.value) }))}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white font-bold"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Cluster Load Coefficients */}
        <div className="space-y-3 pt-3 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300">Cluster Load Coefficients (a1 to a4, sum = 1.0):</span>
            <span className="text-[11px] text-slate-500">Formula: Load = a1*CPU + a2*RAM + a3*Queue + a4*Overload</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <label className="text-slate-400 text-[11px]">a1 (CPU Load)</label>
              <input
                type="number"
                step="0.05"
                value={a1Cpu}
                onChange={e => setA1Cpu(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white"
              />
            </div>
            <div className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <label className="text-slate-400 text-[11px]">a2 (RAM Load)</label>
              <input
                type="number"
                step="0.05"
                value={a2Ram}
                onChange={e => setA2Ram(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white"
              />
            </div>
            <div className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <label className="text-slate-400 text-[11px]">a3 (Queue Pressure)</label>
              <input
                type="number"
                step="0.05"
                value={a3Queue}
                onChange={e => setA3Queue(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white"
              />
            </div>
            <div className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
              <label className="text-slate-400 text-[11px]">a4 (Overload Fraction)</label>
              <input
                type="number"
                step="0.05"
                value={a4Overload}
                onChange={e => setA4Overload(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-white"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Academic Research Section (Section 80) */}
      <div className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 space-y-6">
        <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-slate-800 pb-3">
          <BookOpen className="w-4 h-4 text-indigo-400" />
          <span>Academic Research Report & Theoretical Formulation</span>
        </div>

        <div className="space-y-5 text-xs text-slate-300 font-sans leading-relaxed">
          <div className="space-y-1.5 font-mono">
            <h4 className="text-sm font-bold text-white">Project Title</h4>
            <p className="text-indigo-300 font-semibold">
              “Adaptive AI-Driven Multi-Objective Task Scheduling for Dynamic Application Workloads in Cloud Data Centres to Reduce Execution Delay, Resource Imbalance, Energy and Cost”
            </p>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-white font-mono uppercase text-xs">Problem Statement</h4>
            <p>
              In contemporary multi-tenant cloud data centers, user application workloads exhibit extreme heterogeneity—ranging from image convolution pipelines to iterative machine learning and large-scale analytical map-reduce jobs. Conventional heuristics such as First-Come-First-Served (FCFS), Round Robin (RR), and Min-Min optimize either for single dimensions (e.g. makespan) or follow naive cyclic allocations, which leads to severe cluster load imbalances, higher power consumption (idle and dynamic host waste), and frequent SLA deadline violations.
            </p>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-white font-mono uppercase text-xs">Research Objectives</h4>
            <ul className="list-disc pl-5 space-y-1 text-slate-400">
              <li>Minimize overall makespan and average task waiting time in persistent queues.</li>
              <li>Alleviate resource imbalance across heterogeneous virtual machines.</li>
              <li>Curtail datacenter energy consumption using dynamic utilization-aware power models.</li>
              <li>Reduce operational costs through multi-objective candidate scoring.</li>
              <li>Guarantee strict SLA compliance via normalized laxity and deadline urgency signals.</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-white font-mono uppercase text-xs">Future Work & Scalability Extensions</h4>
            <p>
              Future extensions include integrating real Kubernetes Custom Resource Definitions (CRDs), live cluster autoscaling with AWS EC2 / GCP Compute Engine APIs, reinforcement learning (PPO/A3C) for non-stationary sensitivity matrix learning, and direct electrical sensor telemetry integration.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
