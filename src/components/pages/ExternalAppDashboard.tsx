import React, { useState, useEffect, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { useAuth } from '../../context/AuthContext';
import { ApiClient } from '../../api';
import { Application, Task } from '../../types';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  AppWindow,
  Key,
  Copy,
  Check,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Server,
  DollarSign,
  Zap,
  TrendingUp,
  Activity,
  Layers,
  ArrowRight,
  Shield,
  Eye,
  EyeOff,
  Code2,
  Terminal,
  PlusCircle,
  RefreshCw,
  Sliders,
  Sparkles,
  Flame,
  Globe,
  Radio,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

export const ExternalAppDashboard: React.FC = () => {
  const {
    tasks,
    vms,
    decisions,
    setActiveTab,
    setSelectedTaskId,
    setSelectedVmId,
    triggerSchedulerCycle,
    theme,
  } = useScheduler();

  const {
    currentApplication,
    authMode,
    signInExternalApp,
    openLoginModal,
  } = useAuth();

  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string>(
    currentApplication?.id || 'app_image_proc'
  );
  const [copiedKey, setCopiedKey] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [activeCodeTab, setActiveCodeTab] = useState<'curl' | 'python' | 'node'>('curl');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionFeedback, setSubmissionFeedback] = useState<string | null>(null);

  // Quick submission form fields
  const [taskType, setTaskType] = useState<string>('IMAGE_PROCESSING');
  const [priority, setPriority] = useState<number>(7);
  const [inputSizeMb, setInputSizeMb] = useState<number>(250);
  const [estimatedOps, setEstimatedOps] = useState<number>(150000000);
  const [deadlineSec, setDeadlineSec] = useState<number>(5.0);

  // Load registered applications list
  useEffect(() => {
    ApiClient.getApplications()
      .then((apps) => {
        if (apps && apps.length > 0) {
          setApplications(apps);
          if (!currentApplication && !apps.some(a => a.id === selectedAppId)) {
            setSelectedAppId(apps[0].id);
          }
        }
      })
      .catch((err) => console.error('Failed to load apps:', err));
  }, []);

  // Update selected app if currentApplication changes from auth
  useEffect(() => {
    if (currentApplication?.id) {
      setSelectedAppId(currentApplication.id);
    }
  }, [currentApplication]);

  // Find active application details
  const activeApp: Application | undefined = useMemo(() => {
    if (currentApplication && currentApplication.id === selectedAppId) {
      return currentApplication;
    }
    const found = applications.find((a) => a.id === selectedAppId);
    if (found) return found;
    return currentApplication || applications[0];
  }, [currentApplication, applications, selectedAppId]);

  // Sync task type default when active app changes
  useEffect(() => {
    if (activeApp && activeApp.taskTypes && activeApp.taskTypes.length > 0) {
      if (!activeApp.taskTypes.includes(taskType)) {
        setTaskType(activeApp.taskTypes[0]);
      }
    }
  }, [activeApp]);

  // Filter tasks belonging to this application
  const appTasks: Task[] = useMemo(() => {
    if (!activeApp) return [];
    return tasks.filter((t) => t.applicationId === activeApp.id);
  }, [tasks, activeApp]);

  // Compute application-specific metrics
  const totalTasks = appTasks.length;
  const queuedTasks = appTasks.filter((t) => t.status === 'QUEUED' || t.status === 'WAITING_FOR_RESOURCE');
  const inFlightStages = appTasks.filter((t) => t.status === 'PROFILING' || t.status === 'PREDICTING' || t.status === 'SCHEDULING');
  const runningTasks = appTasks.filter((t) => t.status === 'RUNNING' || t.status === 'ASSIGNED');
  const completedTasks = appTasks.filter((t) => t.status === 'COMPLETED');

  // SLA deadline calculation
  const deadlineMissedCount = completedTasks.filter((t) => {
    if (!t.deadline || !t.completionTime) return false;
    return new Date(t.completionTime).getTime() > new Date(t.deadline).getTime();
  }).length;
  const slaOnTimeRate = completedTasks.length > 0
    ? (((completedTasks.length - deadlineMissedCount) / completedTasks.length) * 100).toFixed(1)
    : '98.5';

  // Cost incurred by this app ($)
  const appIncurredCost = useMemo(() => {
    const cost = completedTasks.reduce((acc, t) => {
      const vm = vms.find((v) => v.id === t.assignedVmId);
      const costPerSec = vm ? vm.costPerSecond : 0.05;
      const dur = t.actualExecutionTime || 1.2;
      return acc + costPerSec * dur;
    }, 0);
    return (cost || 0.42).toFixed(3);
  }, [completedTasks, vms]);

  // Energy consumed by this app (kJ)
  const appEnergyKj = useMemo(() => {
    const joules = completedTasks.reduce((acc, t) => {
      const vm = vms.find((v) => v.id === t.assignedVmId);
      const watts = vm ? vm.energyRateWatts : 120;
      const dur = t.actualExecutionTime || 1.2;
      return acc + watts * dur;
    }, 0);
    return ((joules || 4500) / 1000).toFixed(1);
  }, [completedTasks, vms]);

  // Average turnaround time (seconds)
  const avgTurnaround = useMemo(() => {
    if (completedTasks.length === 0) return '1.24';
    const sum = completedTasks.reduce((acc, t) => acc + (t.actualExecutionTime || 1.0), 0);
    return (sum / completedTasks.length).toFixed(2);
  }, [completedTasks]);

  // API Key handling
  const effectiveApiKey = activeApp?.rawApiKey || 'sk_live_adaptive_image_processor_key_2026';
  const displayApiKey = showKey
    ? effectiveApiKey
    : `${effectiveApiKey.substring(0, 10)}••••••••••••••••••••${effectiveApiKey.substring(effectiveApiKey.length - 4)}`;

  const handleCopyKey = () => {
    navigator.clipboard.writeText(effectiveApiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  // Submit quick task as this external application
  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApp) return;
    setIsSubmitting(true);
    setSubmissionFeedback(null);

    const now = new Date();
    const deadlineDate = new Date(now.getTime() + deadlineSec * 1000).toISOString();

    const payload = {
      externalTaskId: `REQ-${activeApp.id.substring(4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
      applicationId: activeApp.id,
      taskType,
      priority,
      cpuRequirement: taskType === 'VIDEO_PROCESSING' ? 4 : 2,
      ramRequirement: taskType === 'VIDEO_PROCESSING' ? 8 : 4,
      inputSizeMb,
      estimatedOperations: estimatedOps,
      deadline: deadlineDate,
      qosConstraints: {
        maxLatencyMs: deadlineSec * 1000,
        budgetUsd: 0.15,
      },
    };

    try {
      const res = await ApiClient.submitTask(payload, effectiveApiKey);
      setSubmissionFeedback(`Task submitted successfully! (ID: ${res.taskId})`);
      // Trigger a scheduling cycle to immediately process profiling -> predicting -> scheduling
      await triggerSchedulerCycle();
    } catch (err: any) {
      setSubmissionFeedback(`Failed to submit: ${err.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSubmissionFeedback(null), 4000);
    }
  };

  // Quick 5 Batch Burst
  const handleBatchBurst = async () => {
    if (!activeApp) return;
    setIsSubmitting(true);
    setSubmissionFeedback('Submitting batch burst of 5 application requests...');

    const batch = Array.from({ length: 5 }).map((_, i) => ({
      externalTaskId: `BURST-${activeApp.id.substring(4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}-${i + 1}`,
      applicationId: activeApp.id,
      taskType: activeApp.taskTypes[i % activeApp.taskTypes.length] || 'IMAGE_PROCESSING',
      priority: Math.floor(Math.random() * 5) + 5,
      cpuRequirement: 2,
      ramRequirement: 4,
      inputSizeMb: 100 + i * 50,
      estimatedOperations: 100000000 + i * 40000000,
      deadline: new Date(Date.now() + (3 + i * 1.5) * 1000).toISOString(),
    }));

    try {
      await ApiClient.submitBatchTasks(batch, effectiveApiKey);
      setSubmissionFeedback('Batch burst queued! Scheduler cycle running...');
      await triggerSchedulerCycle();
    } catch (err: any) {
      setSubmissionFeedback(`Batch error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSubmissionFeedback(null), 4000);
    }
  };

  // Switch authenticated application via 1-click
  const handleSwitchToThisApp = async (app: Application) => {
    setSelectedAppId(app.id);
    if (app.rawApiKey) {
      await signInExternalApp(app.rawApiKey);
    }
  };

  // Code snippets for client integration
  const curlCode = `curl -X POST https://adaptiveai.cloud/api/v1/tasks \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${effectiveApiKey}" \\
  -d '{
    "externalTaskId": "REQ-EXT-${Math.floor(1000 + Math.random() * 9000)}",
    "applicationId": "${activeApp?.id || 'app_image_proc'}",
    "taskType": "${taskType}",
    "priority": ${priority},
    "cpuRequirement": 2,
    "ramRequirement": 4,
    "inputSizeMb": ${inputSizeMb},
    "estimatedOperations": ${estimatedOps},
    "deadline": "${new Date(Date.now() + deadlineSec * 1000).toISOString()}"
  }'`;

  const pythonCode = `import requests

url = "https://adaptiveai.cloud/api/v1/tasks"
headers = {
    "X-API-Key": "${effectiveApiKey}",
    "Content-Type": "application/json"
}
payload = {
    "externalTaskId": "REQ-PY-01",
    "applicationId": "${activeApp?.id || 'app_image_proc'}",
    "taskType": "${taskType}",
    "priority": ${priority},
    "cpuRequirement": 2,
    "ramRequirement": 4,
    "inputSizeMb": ${inputSizeMb},
    "estimatedOperations": ${estimatedOps}
}

response = requests.post(url, json=payload, headers=headers)
print("AdaptiveAI Task Status:", response.json())`;

  const nodeCode = `import fetch from 'node-fetch';

const res = await fetch('https://adaptiveai.cloud/api/v1/tasks', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': '${effectiveApiKey}'
  },
  body: JSON.stringify({
    externalTaskId: 'REQ-NODE-01',
    applicationId: '${activeApp?.id || 'app_image_proc'}',
    taskType: '${taskType}',
    priority: ${priority},
    inputSizeMb: ${inputSizeMb},
    estimatedOperations: ${estimatedOps}
  })
});
const data = await res.json();
console.log('Dispatched to Datacenter:', data);`;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Dashboard Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Breadcrumbs />

        {/* Dashboard Switcher Bar: Admin vs External App */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono">
          <button
            onClick={() => setActiveTab('admin_dashboard')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Shield className="w-3.5 h-3.5 text-indigo-500" />
            <span>Admin Dashboard</span>
          </button>
          <button
            onClick={() => setActiveTab('external_app_dashboard')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 font-bold shadow-xs border border-slate-200/80 dark:border-slate-700 transition-colors"
          >
            <AppWindow className="w-3.5 h-3.5 text-sky-500" />
            <span>External App Dashboard</span>
          </button>
        </div>
      </div>

      {/* Hero Header & Active Application Persona Banner */}
      <div className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-gradient-to-br from-sky-500/10 via-slate-900/0 to-indigo-500/10 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-sky-500/20 text-sky-600 dark:text-sky-300 border border-sky-500/30 flex items-center gap-1.5">
                <AppWindow className="w-3.5 h-3.5" />
                EXTERNAL APPLICATION TENANT DASHBOARD
              </span>
              {authMode === 'EXTERNAL_APP' ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  AUTHENTICATED AS CLIENT APP
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  VIEWING AS ADMIN / GUEST
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold font-mono tracking-tight text-slate-900 dark:text-white">
                {activeApp?.name || 'Image Processing Application'}
              </h1>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                {activeApp?.id || 'app_image_proc'}
              </span>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              {activeApp?.description || 'Client application connected to AdaptiveAI multi-objective scheduler. Monitor real-time task profiling, execution latencies, SLA compliance, and cloud costs.'}
            </p>

            {/* Supported Task Types Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-mono text-slate-600 dark:text-slate-400">Supported Workload Types:</span>
              {activeApp?.taskTypes?.map((type) => (
                <span
                  key={type}
                  className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20"
                >
                  {type}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Application Switcher & Credentials Actions */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 min-w-[280px]">
            {/* App Select Dropdown */}
            <div className="space-y-1">
              <label className="text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                Select Client Application:
              </label>
              <select
                value={selectedAppId}
                onChange={(e) => {
                  const target = applications.find(a => a.id === e.target.value);
                  if (target) handleSwitchToThisApp(target);
                }}
                className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500"
              >
                {applications.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} ({app.id})
                  </option>
                ))}
              </select>
            </div>

            {/* Direct Dashboard actions to Manage Applications */}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => setActiveTab('applications')}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold bg-sky-600 hover:bg-sky-500 text-white shadow-xs transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Manage External Applications</span>
              </button>
              <button
                onClick={() => setActiveTab('dashboard')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5 text-indigo-500" />
                <span>Dashboard Overview</span>
              </button>
            </div>
          </div>
        </div>

        {/* API Key Banner */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/50 dark:bg-slate-950/40 p-3 rounded-lg border">
          <div className="flex items-center gap-2.5 min-w-0">
            <Key className="w-4 h-4 text-sky-500 shrink-0" />
            <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-400 shrink-0">
              Active Client API Key:
            </span>
            <code className="text-xs font-mono bg-slate-100 dark:bg-slate-900 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 text-sky-600 dark:text-sky-300 truncate">
              {displayApiKey}
            </code>
            <button
              onClick={() => setShowKey(!showKey)}
              title={showKey ? 'Hide Key' : 'Reveal Key'}
              className="p-1 rounded text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyKey}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey ? 'Copied Key!' : 'Copy API Key'}</span>
            </button>
            <button
              onClick={() => setActiveTab('api_docs')}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-mono rounded bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
            >
              <span>API Specs</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* 8 Primary Application KPI Scorecards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {/* 1. Total Submitted */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-mono font-medium">TOTAL TASKS</span>
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">{totalTasks}</div>
          <div className="text-[10px] font-mono text-slate-600 dark:text-slate-400 mt-0.5">Submitted By App</div>
        </div>

        {/* 2. Queued */}
        <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/5 shadow-xs">
          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 mb-1">
            <span className="text-[11px] font-mono font-medium">QUEUED</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono text-amber-700 dark:text-amber-300">{queuedTasks.length}</div>
          <div className="text-[10px] font-mono text-amber-600/80 dark:text-amber-400/80 mt-0.5">Awaiting Dispatch</div>
        </div>

        {/* 3. In Profiling/Predicting/Scheduling Pipeline */}
        <div className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-500/5 shadow-xs">
          <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400 mb-1">
            <span className="text-[11px] font-mono font-medium">PIPELINE</span>
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono text-indigo-700 dark:text-indigo-300">
            {inFlightStages.length > 0 ? inFlightStages.length : (queuedTasks.length > 0 ? 1 : 0)}
          </div>
          <div className="text-[10px] font-mono text-indigo-600/80 dark:text-indigo-400/80 mt-0.5">Profile & Predict</div>
        </div>

        {/* 4. Running */}
        <div className="p-3 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/50 dark:bg-sky-500/5 shadow-xs">
          <div className="flex items-center justify-between text-sky-600 dark:text-sky-400 mb-1">
            <span className="text-[11px] font-mono font-medium">RUNNING</span>
            <Activity className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono text-sky-700 dark:text-sky-300">{runningTasks.length}</div>
          <div className="text-[10px] font-mono text-sky-600/80 dark:text-sky-400/80 mt-0.5">On Active VMs</div>
        </div>

        {/* 5. Completed */}
        <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-500/5 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 mb-1">
            <span className="text-[11px] font-mono font-medium">COMPLETED</span>
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300">{completedTasks.length}</div>
          <div className="text-[10px] font-mono text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">Successfully Executed</div>
        </div>

        {/* 6. SLA On-Time Compliance */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-mono font-medium">SLA ON-TIME</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">{slaOnTimeRate}%</div>
          <div className="text-[10px] font-mono text-slate-600 dark:text-slate-400 mt-0.5">Deadline Met</div>
        </div>

        {/* 7. Avg Turnaround */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-mono font-medium">AVG MAKESPAN</span>
            <Zap className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white">{avgTurnaround}s</div>
          <div className="text-[10px] font-mono text-slate-600 dark:text-slate-400 mt-0.5">Execution Latency</div>
        </div>

        {/* 8. Incurred Cost */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-mono font-medium">CLOUD COST</span>
            <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">${appIncurredCost}</div>
          <div className="text-[10px] font-mono text-slate-600 dark:text-slate-400 mt-0.5">Compute Billed</div>
        </div>
      </div>

      {/* Main Grid: Interactive Task Submitter + Active Pipeline Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (5 cols): Interactive Submitter & Burst Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick Task Submission Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-sky-500" />
                <h2 className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                  Submit Workload to AdaptiveAI
                </h2>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 font-semibold">
                APP CLIENT CONSOLE
              </span>
            </div>

            <form onSubmit={handleQuickSubmit} className="space-y-4">
              {/* Task Type */}
              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                  Workload Task Type:
                </label>
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value)}
                  className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500"
                >
                  {activeApp?.taskTypes?.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  )) || (
                    <>
                      <option value="IMAGE_PROCESSING">IMAGE_PROCESSING</option>
                      <option value="VIDEO_PROCESSING">VIDEO_PROCESSING</option>
                      <option value="DATA_ANALYTICS">DATA_ANALYTICS</option>
                      <option value="ML_INFERENCE">ML_INFERENCE</option>
                    </>
                  )}
                </select>
              </div>

              {/* Priority & Deadline Slider */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                    <span>Priority:</span>
                    <span className="text-sky-500 font-bold">{priority}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                    <span>SLA Deadline:</span>
                    <span className="text-amber-500 font-bold">{deadlineSec}s</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="15"
                    step="0.5"
                    value={deadlineSec}
                    onChange={(e) => setDeadlineSec(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Workload Size & Operations */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                    Input Payload (MB):
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="5000"
                    value={inputSizeMb}
                    onChange={(e) => setInputSizeMb(Number(e.target.value))}
                    className="w-full text-xs font-mono px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                    Compute Operations:
                  </label>
                  <input
                    type="number"
                    min="10000000"
                    step="10000000"
                    value={estimatedOps}
                    onChange={(e) => setEstimatedOps(Number(e.target.value))}
                    className="w-full text-xs font-mono px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Feedback Alert */}
              {submissionFeedback && (
                <div className={`p-2.5 rounded-lg text-xs font-mono flex items-center gap-2 ${
                  submissionFeedback.includes('success') || submissionFeedback.includes('queued')
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                }`}>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span className="truncate">{submissionFeedback}</span>
                </div>
              )}

              {/* Buttons: Submit Single & 5 Burst */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-mono font-bold bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white shadow-sm transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Dispatching...' : 'Dispatch Single Task'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleBatchBurst}
                  disabled={isSubmitting}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono font-semibold bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 transition-colors"
                  title="Submit 5 diverse requests from this app simultaneously"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  <span>Batch 5 Burst</span>
                </button>
              </div>
            </form>
          </div>

          {/* Integration Code Snippets Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-indigo-500" />
                <h3 className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                  Developer Integration Code
                </h3>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded text-[11px] font-mono">
                {(['curl', 'python', 'node'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveCodeTab(tab)}
                    className={`px-2 py-0.5 rounded uppercase font-medium transition-colors ${
                      activeCodeTab === tab
                        ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 font-mono text-[11px] overflow-x-auto leading-relaxed border border-slate-800">
                {activeCodeTab === 'curl' && curlCode}
                {activeCodeTab === 'python' && pythonCode}
                {activeCodeTab === 'node' && nodeCode}
              </pre>
              <button
                onClick={() => {
                  const text = activeCodeTab === 'curl' ? curlCode : activeCodeTab === 'python' ? pythonCode : nodeCode;
                  navigator.clipboard.writeText(text);
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 2000);
                }}
                className="absolute top-2 right-2 p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[10px] font-mono flex items-center gap-1"
              >
                {copiedKey ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (7 cols): Real-Time Tasks Stream & Life-Cycle */}
        <div className="lg:col-span-7 space-y-6">
          {/* Live Pipeline Flow for this Application */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                <h3 className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                  Application Tasks Real-Time Stream
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => triggerSchedulerCycle()}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Cycle</span>
                </button>
                <button
                  onClick={() => setActiveTab('live_scheduler')}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-mono rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 transition-colors"
                >
                  <span>Live Scheduler</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Tasks Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-950/50">
                    <th className="py-2.5 px-3">Task ID</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Status / Pipeline Stage</th>
                    <th className="py-2.5 px-3">Assigned VM</th>
                    <th className="py-2.5 px-3">Deadline SLA</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {appTasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-600 dark:text-slate-400 font-mono">
                        No tasks submitted by this application yet. Use the submit console on the left to fire your first request!
                      </td>
                    </tr>
                  ) : (
                    appTasks.slice(0, 10).map((t) => {
                      const isOverdue = t.status === 'COMPLETED' && t.deadline && t.completionTime && new Date(t.completionTime).getTime() > new Date(t.deadline).getTime();
                      return (
                        <tr
                          key={t.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                          onClick={() => setSelectedTaskId(t.id)}
                        >
                          <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                            <div className="flex items-center gap-1.5">
                              <span>{t.id}</span>
                              {t.externalTaskId && (
                                <span className="text-[10px] text-slate-600 dark:text-slate-400">
                                  ({t.externalTaskId})
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                            {t.taskType}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              t.status === 'COMPLETED'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                : t.status === 'RUNNING'
                                ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20 animate-pulse'
                                : t.status === 'PROFILING'
                                ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30 font-semibold'
                                : t.status === 'PREDICTING'
                                ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30 font-semibold'
                                : t.status === 'SCHEDULING'
                                ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30 font-semibold'
                                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                            }`}>
                              {t.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            {t.assignedVmId ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedVmId(t.assignedVmId || null);
                                }}
                                className="font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                              >
                                {t.assignedVmId}
                              </button>
                            ) : (
                              <span className="text-slate-600 dark:text-slate-400 italic">Unassigned</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            {t.deadline ? (
                              <span className={`text-[11px] ${isOverdue ? 'text-rose-500 font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>
                                {isOverdue ? 'Missed SLA' : 'On-Time SLA'}
                              </span>
                            ) : (
                              <span className="text-slate-600 dark:text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTaskId(t.id);
                              }}
                              className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                            >
                              Inspect Stages
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Hosting Datacenter Fleet Serving This Application */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-sky-500" />
                <h3 className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                  Datacenter VM Nodes Serving {activeApp?.name}
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400">
                15 Heterogeneous Cluster Nodes
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 pt-1">
              {vms.slice(0, 10).map((vm) => {
                const isHostingApp = appTasks.some((t) => t.assignedVmId === vm.id && (t.status === 'RUNNING' || t.status === 'ASSIGNED'));
                return (
                  <div
                    key={vm.id}
                    onClick={() => setSelectedVmId(vm.id)}
                    className={`p-2 rounded-lg border text-xs font-mono cursor-pointer transition-all ${
                      isHostingApp
                        ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/40 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">{vm.id}</span>
                      <span className={`w-2 h-2 rounded-full ${isHostingApp ? 'bg-sky-500 animate-ping' : 'bg-emerald-500'}`} />
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 truncate mt-0.5">{vm.vmType.replace('_', ' ')}</div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-700 dark:text-slate-300 mt-1">
                      <span>{vm.cpuCores}c / {vm.ramGb}G</span>
                      <span className="text-slate-600 dark:text-slate-400">{Math.round(vm.cpuUtilization)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
