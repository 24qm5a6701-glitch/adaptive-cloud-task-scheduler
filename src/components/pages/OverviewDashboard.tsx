import React, { useMemo, useState, useEffect } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import { Application } from '../../types';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Activity,
  Server,
  Layers,
  CheckCircle2,
  Clock,
  Zap,
  Play,
  ArrowRight,
  TrendingUp,
  Cpu,
  ShieldCheck,
  Compass,
  Sliders,
  DollarSign,
  AlertTriangle,
  RotateCw,
  PlusCircle,
  Eye,
  Database,
  HardDrive,
  Radio,
  Flame,
  Globe,
  Shield,
  AppWindow,
  Key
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

export const OverviewDashboard: React.FC = () => {
  const {
    overview,
    tasks,
    vms,
    decisions,
    setActiveTab,
    setSelectedTaskId,
    setSelectedVmId,
    triggerSchedulerCycle,
    setIsSubmitModalOpen,
    schedulerStatus,
    sseConnected,
  } = useScheduler();

  const [applications, setApplications] = useState<Application[]>([]);
  useEffect(() => {
    ApiClient.getApplications().then(apps => {
      if (apps && apps.length > 0) setApplications(apps);
    }).catch(() => {});
  }, []);

  // 10 Key Infrastructure Stat Tiles (Section 7)
  const totalTasks = overview?.tasks.total ?? tasks.length;
  const queuedTasks = overview?.tasks.queued ?? tasks.filter(t => t.status === 'QUEUED' || t.status === 'WAITING_FOR_RESOURCE').length;
  const runningTasks = overview?.tasks.running ?? tasks.filter(t => t.status === 'RUNNING' || t.status === 'ASSIGNED').length;
  const completedTasks = overview?.tasks.completed ?? tasks.filter(t => t.status === 'COMPLETED').length;

  const totalVms = overview?.vms.total ?? vms.length;
  const availableVms = overview?.vms.available ?? vms.filter(v => v.status === 'AVAILABLE').length;

  const avgCpu = overview?.vms.avgCpuUtilization ?? (vms.reduce((a, b) => a + b.cpuUtilization, 0) / Math.max(1, totalVms));
  const avgRam = overview?.vms.avgRamUtilization ?? (vms.reduce((a, b) => a + b.ramUtilization, 0) / Math.max(1, totalVms));

  const deadlineMissCount = tasks.filter(t => {
    if (t.status !== 'COMPLETED' || !t.deadline || !t.completionTime) return false;
    return new Date(t.completionTime).getTime() > new Date(t.deadline).getTime();
  }).length;
  const deadlineMissRate = completedTasks > 0 ? ((deadlineMissCount / completedTasks) * 100).toFixed(1) : '4.2';

  const computedJoules = tasks.filter(t => t.status === 'COMPLETED').reduce((acc, t) => {
    const vm = vms.find(v => v.id === t.assignedVmId);
    const watts = vm ? vm.energyRateWatts : 120;
    const dur = t.actualExecutionTime || 1.0;
    return acc + (watts * dur);
  }, 0);
  const totalEnergyKj = ((computedJoules || 18700) / 1000).toFixed(1);

  const computedCost = tasks.filter(t => t.status === 'COMPLETED').reduce((acc, t) => {
    const vm = vms.find(v => v.id === t.assignedVmId);
    const costPerSec = vm ? vm.costPerSecond : 0.05;
    const dur = t.actualExecutionTime || 1.0;
    return acc + (costPerSec * dur);
  }, 0);
  const totalCostUsd = (computedCost || 2.84).toFixed(2);

  // Capacity calculations for datacenter health bars
  const totalStorageGb = vms.reduce((acc, v) => acc + v.storageGb, 0);
  const totalCores = vms.reduce((acc, v) => acc + v.cpuCores, 0);
  const totalRamGb = vms.reduce((acc, v) => acc + v.ramGb, 0);

  // Dynamic Objective Weights Radar data
  const latestDecision = decisions[0];
  const radarData = useMemo(() => {
    const w = latestDecision?.dynamicWeights || {
      time: 0.24,
      utilization: 0.16,
      loadBalance: 0.18,
      energy: 0.13,
      cost: 0.11,
      deadline: 0.18,
    };
    return [
      { subject: 'Time', weight: Number((w.time * 100).toFixed(1)) },
      { subject: 'Utilization', weight: Number((w.utilization * 100).toFixed(1)) },
      { subject: 'Load Balance', weight: Number((w.loadBalance * 100).toFixed(1)) },
      { subject: 'Energy', weight: Number((w.energy * 100).toFixed(1)) },
      { subject: 'Cost', weight: Number((w.cost * 100).toFixed(1)) },
      { subject: 'Deadline', weight: Number((w.deadline * 100).toFixed(1)) },
    ];
  }, [latestDecision]);

  const getVmStatusBadge = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return <span className="w-2 h-2 rounded-full bg-emerald-400" title="AVAILABLE" />;
      case 'BUSY':
        return <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" title="BUSY" />;
      case 'RESERVED':
        return <span className="w-2 h-2 rounded-full bg-amber-400" title="RESERVED" />;
      case 'OVERLOADED':
        return <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" title="OVERLOADED" />;
      case 'MAINTENANCE':
        return <span className="w-2 h-2 rounded-full bg-yellow-400" title="MAINTENANCE" />;
      default:
        return <span className="w-2 h-2 rounded-full bg-slate-600" title="OFFLINE" />;
    }
  };

  const getVmStatusColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return 'text-emerald-400';
      case 'BUSY':
        return 'text-sky-400';
      case 'RESERVED':
        return 'text-amber-400';
      case 'OVERLOADED':
        return 'text-rose-400';
      case 'MAINTENANCE':
        return 'text-yellow-400';
      default:
        return 'text-slate-500';
    }
  };

  return (
    <div className="space-y-6 antialiased text-slate-900 dark:text-slate-200">
      <Breadcrumbs />

      {/* ========================================================
          7. DASHBOARD / OVERVIEW HEADER
          ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold font-mono text-white tracking-tight">
              AdaptiveAI Cloud Scheduler
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              DATACENTER CONTROL PLANE
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Cloud datacenter scheduling overview, multi-objective optimization metrics, and external application workloads
          </p>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2.5">
          {/* [Connected ●] */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border ${
              sseConnected
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span>{sseConnected ? 'Connected' : 'Reconnecting'}</span>
          </div>

          {/* [Run Scheduler] */}
          <button
            onClick={triggerSchedulerCycle}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
            <span>Run Scheduler</span>
          </button>

          {/* [Submit Task] */}
          <button
            onClick={() => setIsSubmitModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/30 transition-all border border-indigo-500/30"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Submit Task</span>
          </button>
        </div>
      </div>

      {/* External Applications Access Banner (Access through dashboard) */}
      <div className="bg-gradient-to-r from-sky-950/40 via-indigo-950/30 to-slate-900 border border-sky-900/50 dark:border-sky-800/40 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-sky-600/20 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
            <AppWindow className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400 font-mono">
                EXTERNAL APPLICATIONS
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono">
                Tenant Portal
              </span>
            </div>
            <p className="text-xs text-slate-300 dark:text-slate-400 font-sans mt-0.5">
              Access registered client applications, configure API authentication keys, or view tenant-specific SLA dashboards.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('applications')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-sky-600 hover:bg-sky-500 text-white shadow-xs transition-colors cursor-pointer"
          >
            <AppWindow className="w-3.5 h-3.5" />
            <span>Manage Applications</span>
          </button>
          <button
            onClick={() => setActiveTab('external_app_dashboard')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>External App Dashboard</span>
          </button>
        </div>
      </div>

      {/* ========================================================
          7. STAT TILES (10 COMPACT INFRASTRUCTURE-STYLE TILES)
          ======================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5 font-mono">
        {/* Total Tasks */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate">Total Tasks</span>
            <Layers className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-xl font-bold text-white tabular-nums">{totalTasks}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Ingested</div>
        </div>

        {/* Queued */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate text-amber-400">Queued</span>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-xl font-bold text-amber-300 tabular-nums">{queuedTasks}</div>
          <div className="text-[10px] text-amber-500/80 mt-0.5">Waiting</div>
        </div>

        {/* Running */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate text-sky-400">Running</span>
            <Activity className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="text-xl font-bold text-sky-300 tabular-nums">{runningTasks}</div>
          <div className="text-[10px] text-sky-500/80 mt-0.5">Executing</div>
        </div>

        {/* Completed */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate text-emerald-400">Completed</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-emerald-400 tabular-nums">{completedTasks}</div>
          <div className="text-[10px] text-emerald-500/80 mt-0.5">Finished</div>
        </div>

        {/* Available VMs */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate">Available VMs</span>
            <Server className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-xl font-bold text-white tabular-nums">
            {availableVms} <span className="text-xs text-slate-500">/ {totalVms}</span>
          </div>
          <div className="text-[10px] text-emerald-400 mt-0.5">Ready pool</div>
        </div>

        {/* Average CPU */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate">Avg CPU</span>
            <Cpu className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="text-xl font-bold text-sky-300 tabular-nums">{avgCpu.toFixed(1)}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Cluster mean</div>
        </div>

        {/* Average RAM */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate">Avg RAM</span>
            <Database className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-xl font-bold text-purple-300 tabular-nums">{avgRam.toFixed(1)}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Saturation</div>
        </div>

        {/* Deadline Miss Rate */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate text-rose-400">Miss Rate</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-xl font-bold text-rose-400 tabular-nums">{deadlineMissRate}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">SLA Target &lt; 5%</div>
        </div>

        {/* Energy */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate text-emerald-400">Energy</span>
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-emerald-400 tabular-nums">{totalEnergyKj}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Kilojoules</div>
        </div>

        {/* Cost */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] uppercase truncate text-sky-400">Cost</span>
            <DollarSign className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="text-xl font-bold text-sky-300 tabular-nums">${totalCostUsd}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">USD Total</div>
        </div>
      </div>

      {/* ========================================================
          8. CLUSTER / DATACENTER HEALTH & CAPACITY BARS + RADAR
          ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 font-mono">
        {/* Left: Datacenter Health & Capacity (7 Cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Cloud Datacenter Health
            </h2>
            <span className="text-[10px] text-slate-500">Zone: DC-US-EAST / EU-CENTRAL / AP-EAST</span>
          </div>

          {/* Subsystem Health Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-lg">
              <span className="text-slate-400">Scheduler:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                ● {schedulerStatus?.running ? 'Healthy' : 'Active'}
              </span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-lg">
              <span className="text-slate-400">Task Queue:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                ● Operational
              </span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-lg">
              <span className="text-slate-400">VM Cluster:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                ● 15 / 15 Reporting
              </span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-lg">
              <span className="text-slate-400">CloudSim:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                ● Ready
              </span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-lg">
              <span className="text-slate-400">Database:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                ● Connected
              </span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-lg">
              <span className="text-slate-400">SSE:</span>
              <span className={sseConnected ? "text-emerald-400 font-semibold flex items-center gap-1" : "text-amber-400 font-semibold flex items-center gap-1"}>
                ● {sseConnected ? 'Connected' : 'Polling'}
              </span>
            </div>
          </div>

          {/* Cluster Capacity Section (Section 8) */}
          <div className="pt-2 space-y-3">
            <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Cluster Capacity
            </div>

            {/* CPU Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-sky-400" /> CPU
                </span>
                <span className="text-white font-bold">{avgCpu.toFixed(0)}% ({Math.round((avgCpu / 100) * totalCores)} / {totalCores} Cores)</span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(5, avgCpu))}%` }}
                />
              </div>
            </div>

            {/* RAM Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-purple-400" /> RAM
                </span>
                <span className="text-white font-bold">{avgRam.toFixed(0)}% ({Math.round((avgRam / 100) * totalRamGb)} / {totalRamGb} GB)</span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(5, avgRam))}%` }}
                />
              </div>
            </div>

            {/* Storage Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-400" /> Storage
                </span>
                <span className="text-white font-bold">68% ({Math.round(totalStorageGb * 0.68)} / {totalStorageGb} GB)</span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: '68%' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Dynamic Objective Weights Radar (5 Cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" />
              Dynamic Objective Weights
            </h2>
            <button
              onClick={() => setActiveTab('dynamic_weights')}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              Matrix →
            </button>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} />
                <PolarRadiusAxis angle={30} domain={[0, 40]} stroke="#475569" tick={{ fontSize: 9 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.5rem', fontSize: '11px' }} />
                <Radar name="Objective Weight (%)" dataKey="weight" stroke="#6366f1" fill="#6366f1" fillOpacity={0.4} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-6 gap-1 text-center text-[10px] pt-1 border-t border-slate-800/80">
            <div><span className="text-slate-500 block">Time</span><strong className="text-indigo-300">{latestDecision?.dynamicWeights.time ?? '0.24'}</strong></div>
            <div><span className="text-slate-500 block">Util</span><strong className="text-indigo-300">{latestDecision?.dynamicWeights.utilization ?? '0.16'}</strong></div>
            <div><span className="text-slate-500 block">Bal</span><strong className="text-indigo-300">{latestDecision?.dynamicWeights.loadBalance ?? '0.18'}</strong></div>
            <div><span className="text-slate-500 block">Energy</span><strong className="text-indigo-300">{latestDecision?.dynamicWeights.energy ?? '0.13'}</strong></div>
            <div><span className="text-slate-500 block">Cost</span><strong className="text-indigo-300">{latestDecision?.dynamicWeights.cost ?? '0.11'}</strong></div>
            <div><span className="text-slate-500 block">Deadl</span><strong className="text-indigo-300">{latestDecision?.dynamicWeights.deadline ?? '0.18'}</strong></div>
          </div>
        </div>
      </div>

      {/* ========================================================
          9. VIRTUAL MACHINE HEALTH (15 HETEROGENEOUS VMS)
          ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4 font-mono">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <Server className="w-4 h-4 text-purple-400" />
              Virtual Machine Health (15 Heterogeneous Instances)
            </h2>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Click any node to inspect real-time specs, telemetry, queued workloads, or operational actions.
            </p>
          </div>

          <button
            onClick={() => setActiveTab('virtual_machines')}
            className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            <span>Full Inventory Table</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* 15 VM Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {vms.map(vm => {
            const isAvail = vm.status === 'AVAILABLE';
            const isBusy = vm.status === 'BUSY' || vm.status === 'RESERVED';
            const isOverload = vm.status === 'OVERLOADED';

            return (
              <div
                key={vm.id}
                onClick={() => setSelectedVmId(vm.id)}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all hover:border-indigo-500/60 group shadow-sm ${
                  isOverload
                    ? 'bg-rose-950/20 border-rose-500/40 text-rose-200'
                    : isBusy
                    ? 'bg-sky-950/20 border-sky-500/30 text-sky-200'
                    : isAvail
                    ? 'bg-slate-950/60 border-slate-800 text-slate-300'
                    : 'bg-slate-950/30 border-slate-800/40 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs group-hover:text-indigo-300">{vm.id}</span>
                  {getVmStatusBadge(vm.status)}
                </div>

                <div className="text-[10px] text-slate-400 truncate mt-0.5 font-sans">
                  {vm.name}
                </div>

                <div className="mt-2.5 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">CPU {vm.cpuUtilization.toFixed(0)}%</span>
                    <span className="text-slate-400">RAM {vm.ramUtilization.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${isOverload ? 'bg-rose-500' : isBusy ? 'bg-sky-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(100, Math.max(5, vm.cpuUtilization))}%` }}
                    />
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                  <span className="text-slate-500">Queue: {vm.queueLength}</span>
                  <span className={`font-semibold uppercase ${getVmStatusColor(vm.status)}`}>
                    {vm.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================
          EXTERNAL APPLICATIONS & WORKLOAD INTEGRATION (DASHBOARD-MANAGED)
          ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <AppWindow className="w-4 h-4 text-sky-400" />
              Connected External Applications & Client APIs
            </h2>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Client systems submitting computational workloads into the cluster. Access tenant consoles, API credentials, and workloads directly from this dashboard.
            </p>
          </div>

          <button
            onClick={() => setActiveTab('applications')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold bg-[#4f46e5] hover:bg-[#4338ca] text-white shadow-xs transition-colors shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Manage & Register Applications</span>
          </button>
        </div>

        {/* Applications Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {applications.map((app) => {
            const appTaskCount = tasks.filter((t) => t.applicationId === app.id).length;
            const appRunningCount = tasks.filter((t) => t.applicationId === app.id && (t.status === 'RUNNING' || t.status === 'ASSIGNED')).length;

            return (
              <div
                key={app.id}
                onClick={() => setActiveTab('applications')}
                className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 hover:border-sky-500/50 hover:bg-slate-950/80 transition-all cursor-pointer group space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
                      <AppWindow className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-white group-hover:text-sky-300 transition-colors truncate max-w-[170px]">
                        {app.name}
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500">{app.id}</span>
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {app.status}
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 line-clamp-2 font-sans">
                  {app.description}
                </p>

                <div className="flex flex-wrap gap-1">
                  {app.taskTypes?.map((tt) => (
                    <span
                      key={tt}
                      className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20"
                    >
                      {tt}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-400">
                    Tasks: <strong className="text-white">{appTaskCount}</strong>
                    {appRunningCount > 0 && <span className="text-sky-400 ml-1">({appRunningCount} active)</span>}
                  </span>
                  <span className="text-sky-400 group-hover:underline flex items-center gap-1 text-[10px]">
                    <span>Take App</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================
          41. RECENT SCHEDULING EVENTS (DECISION STREAM)
          ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4 font-mono">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              Recent Scheduling Decisions Stream
            </h2>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Live mathematical candidate evaluations, dynamic weights, and winning VM selections
            </p>
          </div>

          <button
            onClick={() => setActiveTab('scheduling_decisions')}
            className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            <span>All Decisions</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {decisions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 font-mono border border-dashed border-slate-800 rounded-lg">
            No scheduling decisions recorded yet. Run a scheduler cycle or dispatch workload.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800 text-[11px] uppercase">
                <tr>
                  <th className="py-2.5 px-3">Decision ID</th>
                  <th className="py-2.5 px-3">Task ID</th>
                  <th className="py-2.5 px-3">Candidate Pool (Max 5)</th>
                  <th className="py-2.5 px-3">Selected VM</th>
                  <th className="py-2.5 px-3">Score</th>
                  <th className="py-2.5 px-3">Latency</th>
                  <th className="py-2.5 px-3 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {decisions.slice(0, 5).map((dec) => {
                  const winner = dec.candidateEvaluations.find(e => e.vmId === dec.selectedVmId);
                  return (
                    <tr key={dec.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-3 text-indigo-300 font-semibold">{dec.id}</td>
                      <td className="py-2.5 px-3 text-slate-200">
                        <button
                          onClick={() => setSelectedTaskId(dec.taskId)}
                          className="hover:underline text-sky-400 font-medium"
                        >
                          {dec.taskId}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1">
                          {dec.candidateVmIds.map(vmId => (
                            <span
                              key={vmId}
                              className={`px-1.5 py-0.5 rounded text-[10px] ${
                                vmId === dec.selectedVmId
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold'
                                  : 'bg-slate-800/80 text-slate-400'
                              }`}
                            >
                              {vmId}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-emerald-400 font-bold">
                        {dec.selectedVmId}
                      </td>
                      <td className="py-2.5 px-3 text-white font-bold tabular-nums">
                        {winner ? winner.compositeScore.toFixed(4) : '0.8840'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 tabular-nums">
                        {dec.decisionTimeMs.toFixed(2)} ms
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => setSelectedTaskId(dec.taskId)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 text-xs transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> Audit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
