import React, { useState } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import { TaskType, PriorityTag } from '../../types';
import {
  PlusCircle,
  FileText,
  Image,
  Video,
  BarChart2,
  Cpu,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Flame,
  ArrowDown,
  Minus,
  Tag,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const TaskSubmissionPage: React.FC = () => {
  const { setActiveTab, refreshAll } = useScheduler();
  const { currentApplication, authMode } = useAuth();

  const [externalTaskId, setExternalTaskId] = useState(`EXT-${Date.now().toString().slice(-5)}`);
  const [taskType, setTaskType] = useState<TaskType>('IMAGE_PROCESSING');
  const [priorityTag, setPriorityTag] = useState<PriorityTag>('HIGH');
  const [priority, setPriority] = useState(8);
  const [deadlineSeconds, setDeadlineSeconds] = useState(60);
  const [cpuRequirement, setCpuRequirement] = useState(4);
  const [ramRequirement, setRamRequirement] = useState(8);
  const [storageRequirement, setStorageRequirement] = useState(15);
  const [bandwidthRequirement, setBandwidthRequirement] = useState(40);
  const [inputSizeMb, setInputSizeMb] = useState(240);
  const [estimatedOperations, setEstimatedOperations] = useState(160000000);
  const [executionMode, setExecutionMode] = useState<'SIMULATION' | 'REAL_VM'>('SIMULATION');

  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePriorityTagSelect = (tag: PriorityTag) => {
    setPriorityTag(tag);
    if (tag === 'HIGH') {
      if (priority < 8) setPriority(9);
    } else if (tag === 'MEDIUM') {
      if (priority < 4 || priority > 7) setPriority(5);
    } else {
      if (priority > 3) setPriority(2);
    }
  };

  const handleSliderPriorityChange = (val: number) => {
    setPriority(val);
    if (val >= 8) {
      setPriorityTag('HIGH');
    } else if (val >= 4) {
      setPriorityTag('MEDIUM');
    } else {
      setPriorityTag('LOW');
    }
  };

  // Auto preset adjustments when task type changes
  const handleTypeChange = (type: TaskType) => {
    setTaskType(type);
    switch (type) {
      case 'IMAGE_PROCESSING':
        setCpuRequirement(4);
        setRamRequirement(8);
        setInputSizeMb(250);
        setEstimatedOperations(160000000);
        break;
      case 'VIDEO_PROCESSING':
        setCpuRequirement(8);
        setRamRequirement(16);
        setInputSizeMb(650);
        setEstimatedOperations(480000000);
        break;
      case 'DATA_ANALYTICS':
        setCpuRequirement(4);
        setRamRequirement(32);
        setInputSizeMb(420);
        setEstimatedOperations(320000000);
        break;
      case 'DOCUMENT_ANALYSIS':
        setCpuRequirement(2);
        setRamRequirement(4);
        setInputSizeMb(45);
        setEstimatedOperations(70000000);
        break;
      case 'ML_INFERENCE':
        setCpuRequirement(4);
        setRamRequirement(16);
        setInputSizeMb(180);
        setEstimatedOperations(280000000);
        break;
      case 'SYNTHETIC_BENCHMARK':
        setCpuRequirement(6);
        setRamRequirement(12);
        setInputSizeMb(300);
        setEstimatedOperations(200000000);
        break;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSubmitResult(null);

    try {
      const deadline = new Date(Date.now() + deadlineSeconds * 1000).toISOString();
      const payload = {
        externalTaskId,
        applicationId: currentApplication ? currentApplication.id : 'app_image_proc',
        taskType,
        priority: Number(priority),
        priorityTag,
        deadline,
        cpuRequirement: Number(cpuRequirement),
        ramRequirement: Number(ramRequirement),
        storageRequirement: Number(storageRequirement),
        bandwidthRequirement: Number(bandwidthRequirement),
        inputSizeMb: Number(inputSizeMb),
        estimatedOperations: Number(estimatedOperations),
        executionMode,
        metadata: {
          submittedVia: 'Dashboard Web UI',
          clientTimestamp: new Date().toISOString(),
        },
      };

      const res = await ApiClient.submitTask(payload);
      setSubmitResult(res);
      await refreshAll();
    } catch (err: any) {
      setErrorMsg(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Preview derived cloudlet length
  const derivedCloudletLength = Math.max(50, Math.round(estimatedOperations / 1000000));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold font-mono text-white flex items-center gap-2">
          <PlusCircle className="w-5 h-5 text-indigo-400" />
          <span>Task Submission Gateway</span>
        </h2>
        <p className="text-xs text-slate-400">
          Simulate an external application submitting computational workloads via the REST API (`POST /api/v1/tasks`).
        </p>
      </div>

      {/* External Application Authentication Active Callout */}
      {authMode === 'EXTERNAL_APP' && currentApplication && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-400" />
            <span>
              Submitting as client application: <strong className="text-white">{currentApplication.name}</strong> (<span className="text-slate-400">{currentApplication.id}</span>)
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-500/30 font-bold">
            X-API-Key Active
          </span>
        </div>
      )}

      {submitResult && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Task Enqueued Successfully!</span>
          </div>
          <div className="text-slate-300">
            Task ID: <span className="font-bold text-white">{submitResult.taskId}</span> (External: {submitResult.externalTaskId})
          </div>
          <div className="text-slate-400">{submitResult.message}</div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setActiveTab('live_scheduler')}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
            >
              Watch in Live Scheduler
            </button>
            <button
              onClick={() => {
                setSubmitResult(null);
                setExternalTaskId(`EXT-${Date.now().toString().slice(-5)}`);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              Submit Another Task
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-6">
        {/* Task Type Selector */}
        <div className="space-y-2">
          <label className="text-xs font-mono font-semibold text-slate-300 uppercase">
            Workload Application Type
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { type: 'IMAGE_PROCESSING', label: 'Image Processing', icon: Image },
              { type: 'VIDEO_PROCESSING', label: 'Video Transcoding', icon: Video },
              { type: 'DATA_ANALYTICS', label: 'Data Analytics', icon: BarChart2 },
              { type: 'DOCUMENT_ANALYSIS', label: 'Document OCR', icon: FileText },
              { type: 'ML_INFERENCE', label: 'ML Inference', icon: Cpu },
              { type: 'SYNTHETIC_BENCHMARK', label: 'Synthetic Benchmark', icon: Layers },
            ].map(item => {
              const Icon = item.icon;
              const isSelected = taskType === item.type;
              return (
                <button
                  type="button"
                  key={item.type}
                  onClick={() => handleTypeChange(item.type as TaskType)}
                  className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-all ${
                    isSelected
                      ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm shadow-indigo-500/20'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Priority Categorization & SLA Tagging */}
        <div className="space-y-3 p-4 rounded-xl bg-slate-950/70 border border-slate-800">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase text-white flex items-center gap-2">
              <Tag className="w-3.5 h-3.5 text-indigo-400" />
              <span>Priority Categorization & Tagging</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400">Selected Tag:</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                priorityTag === 'HIGH'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  : priorityTag === 'MEDIUM'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              }`}>
                {priorityTag} PRIORITY (Score: {priority})
              </span>
            </div>
          </div>

          {/* 3 Priority Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'HIGH' as PriorityTag,
                label: 'High Priority',
                scoreRange: '8 - 10',
                desc: 'Expedited SLA, preemptive queue priority, mission-critical jobs',
                icon: Flame,
                activeClass: 'bg-rose-500/10 border-rose-500/80 text-rose-200 ring-1 ring-rose-500/50 shadow-sm shadow-rose-500/20',
                inactiveClass: 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700',
                iconColor: 'text-rose-400',
                badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
              },
              {
                id: 'MEDIUM' as PriorityTag,
                label: 'Medium Priority',
                scoreRange: '4 - 7',
                desc: 'Standard production batch processing with balanced multi-objective trade-offs',
                icon: Minus,
                activeClass: 'bg-amber-500/10 border-amber-500/80 text-amber-200 ring-1 ring-amber-500/50 shadow-sm shadow-amber-500/20',
                inactiveClass: 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700',
                iconColor: 'text-amber-400',
                badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
              },
              {
                id: 'LOW' as PriorityTag,
                label: 'Low Priority',
                scoreRange: '1 - 3',
                desc: 'Deferred or background queue, optimized for energy & cost efficiency',
                icon: ArrowDown,
                activeClass: 'bg-emerald-500/10 border-emerald-500/80 text-emerald-200 ring-1 ring-emerald-500/50 shadow-sm shadow-emerald-500/20',
                inactiveClass: 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700',
                iconColor: 'text-emerald-400',
                badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
              },
            ].map(cat => {
              const Icon = cat.icon;
              const isSelected = priorityTag === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => handlePriorityTagSelect(cat.id)}
                  className={`p-3 rounded-lg border text-left transition-all relative ${
                    isSelected ? cat.activeClass : cat.inactiveClass
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${cat.iconColor}`} />
                      <span className="font-bold text-xs">{cat.label}</span>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${cat.badgeClass}`}>
                      {cat.scoreRange}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-sans leading-tight">
                    {cat.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Fine Tuning Slider & Identifiers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-900">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-400">External Task ID</label>
              <input
                type="text"
                value={externalTaskId}
                onChange={e => setExternalTaskId(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-400 flex justify-between">
                <span>Fine-Tuned Priority (1 to 10)</span>
                <span className={`font-bold ${priorityTag === 'HIGH' ? 'text-rose-400' : priorityTag === 'MEDIUM' ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {priority} / 10
                </span>
              </label>
              <input
                type="range"
                min={1}
                max={10}
                value={priority}
                onChange={e => handleSliderPriorityChange(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>1 (Low)</span>
                <span>5 (Medium)</span>
                <span>10 (High)</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-400 flex justify-between">
                <span>Deadline Window</span>
                <span className="text-sky-400 font-bold">{deadlineSeconds}s from now</span>
              </label>
              <input
                type="range"
                min={15}
                max={300}
                step={5}
                value={deadlineSeconds}
                onChange={e => setDeadlineSeconds(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>15s (Urgent)</span>
                <span>60s (Default)</span>
                <span>300s (Relaxed)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Computational & Hardware Constraints */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-800">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400">CPU Cores Req.</label>
            <input
              type="number"
              min={1}
              max={32}
              value={cpuRequirement}
              onChange={e => setCpuRequirement(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400">RAM Req. (GB)</label>
            <input
              type="number"
              min={1}
              max={128}
              value={ramRequirement}
              onChange={e => setRamRequirement(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400">Storage Req. (GB)</label>
            <input
              type="number"
              min={1}
              max={500}
              value={storageRequirement}
              onChange={e => setStorageRequirement(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400">Bandwidth (Mbps)</label>
            <input
              type="number"
              min={10}
              max={5000}
              value={bandwidthRequirement}
              onChange={e => setBandwidthRequirement(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Workload Profile Signals */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400">Input Data Size (MB)</label>
            <input
              type="number"
              min={1}
              max={5000}
              value={inputSizeMb}
              onChange={e => setInputSizeMb(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400">Estimated CPU Operations</label>
            <input
              type="number"
              min={1000000}
              max={2000000000}
              step={10000000}
              value={estimatedOperations}
              onChange={e => setEstimatedOperations(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Derived CloudSim Profile Preview Box */}
        <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 font-mono text-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="font-semibold text-slate-300">Derived Computational Profile Preview:</span>
            <span className="text-indigo-400">Target: CloudSim Plus Cloudlet</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-slate-400 text-[11px]">
            <div>Cloudlet Length: <span className="text-white font-bold">{derivedCloudletLength} MI</span></div>
            <div>Data Intensity: <span className="text-white font-bold">{Number((inputSizeMb / (inputSizeMb + 150)).toFixed(2))}</span></div>
            <div>Compute Intensity: <span className="text-white font-bold">{Number((estimatedOperations / (estimatedOperations + 120000000)).toFixed(2))}</span></div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50 font-mono"
          >
            <Sparkles className="w-4 h-4" />
            <span>{submitting ? 'Submitting to Queue...' : 'Submit to Scheduler Queue'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
