import React, { useState } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import { TaskType, PriorityTag } from '../../types';
import {
  PlusCircle,
  X,
  Cpu,
  Database,
  HardDrive,
  Radio,
  Clock,
  Sparkles,
  Layers,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const SubmitTaskModal: React.FC = () => {
  const { isSubmitModalOpen, setIsSubmitModalOpen, refreshAll, setActiveTab, setSelectedTaskId } = useScheduler();

  const [taskType, setTaskType] = useState<TaskType>('IMAGE_PROCESSING');
  const [priority, setPriority] = useState<number>(8);
  const [priorityTag, setPriorityTag] = useState<PriorityTag>('HIGH');
  const [cpuReq, setCpuReq] = useState<number>(4);
  const [ramReq, setRamReq] = useState<number>(8);
  const [storageReq, setStorageReq] = useState<number>(20);
  const [bandwidthReq, setBandwidthReq] = useState<number>(50);
  const [inputSizeMb, setInputSizeMb] = useState<number>(250);
  const [estimatedOps, setEstimatedOps] = useState<number>(150000000);
  const [deadlineSeconds, setDeadlineSeconds] = useState<number>(60);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isSubmitModalOpen) return null;

  const handlePriorityTagChange = (tag: PriorityTag) => {
    setPriorityTag(tag);
    if (tag === 'HIGH' && priority < 8) setPriority(9);
    if (tag === 'MEDIUM' && (priority < 4 || priority > 7)) setPriority(6);
    if (tag === 'LOW' && priority > 3) setPriority(2);
  };

  const handleSliderChange = (val: number) => {
    setPriority(val);
    if (val >= 8) setPriorityTag('HIGH');
    else if (val >= 4) setPriorityTag('MEDIUM');
    else setPriorityTag('LOW');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const deadline = new Date(Date.now() + deadlineSeconds * 1000).toISOString();
      const payload = {
        externalTaskId: `EXT-${taskType.slice(0, 3)}-${Date.now().toString().slice(-5)}`,
        taskType,
        priority,
        priorityTag,
        deadline,
        cpuRequirement: Number(cpuReq),
        ramRequirement: Number(ramReq),
        storageRequirement: Number(storageReq),
        bandwidthRequirement: Number(bandwidthReq),
        inputSizeMb: Number(inputSizeMb),
        estimatedOperations: Number(estimatedOps),
        executionMode: 'SIMULATION',
      };

      const res = await ApiClient.submitTask(payload);
      await refreshAll();
      setIsSubmitModalOpen(false);
      setSelectedTaskId(res.taskId);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit computational task');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl shadow-slate-950/90 overflow-hidden flex flex-col max-h-[90vh] antialiased">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white font-mono">Submit Computational Task</h2>
              <p className="text-xs text-slate-400 font-mono">Ingest new workload into AdaptiveAI scheduling queue</p>
            </div>
          </div>
          <button
            onClick={() => setIsSubmitModalOpen(false)}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-xs text-rose-300 font-mono flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          {/* Workload Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase font-mono mb-2">
              Computational Workload Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { type: 'IMAGE_PROCESSING', label: 'Image Processing', icon: '🖼️' },
                { type: 'VIDEO_PROCESSING', label: 'Video Encoding', icon: '🎥' },
                { type: 'DATA_ANALYTICS', label: 'Data Analytics', icon: '📊' },
                { type: 'DOCUMENT_ANALYSIS', label: 'Document NLP', icon: '📄' },
                { type: 'ML_INFERENCE', label: 'Deep Learning', icon: '🧠' },
                { type: 'SYNTHETIC_BENCHMARK', label: 'Benchmark MI', icon: '⚡' },
              ].map(w => (
                <button
                  type="button"
                  key={w.type}
                  onClick={() => setTaskType(w.type as TaskType)}
                  className={`p-2.5 rounded-lg border text-left font-mono text-xs transition-colors flex items-center gap-2 ${
                    taskType === w.type
                      ? 'bg-indigo-600/20 text-white border-indigo-500 font-semibold'
                      : 'bg-slate-950/50 text-slate-400 border-slate-800 hover:bg-slate-800/40'
                  }`}
                >
                  <span>{w.icon}</span>
                  <span className="truncate">{w.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Priority Categorization */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300 uppercase font-mono">
                Task Priority Classification
              </label>
              <span className="text-xs font-mono text-indigo-400 font-bold">Numeric Level: {priority} / 10</span>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-3">
              {[
                { tag: 'HIGH', label: 'High (8-10)', desc: 'Strict SLA / Urgent', color: 'border-rose-500/50 bg-rose-500/10 text-rose-300' },
                { tag: 'MEDIUM', label: 'Medium (4-7)', desc: 'Standard Queue', color: 'border-amber-500/50 bg-amber-500/10 text-amber-300' },
                { tag: 'LOW', label: 'Low (1-3)', desc: 'Batch / Deferrable', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' },
              ].map(p => (
                <div
                  key={p.tag}
                  onClick={() => handlePriorityTagChange(p.tag as PriorityTag)}
                  className={`p-3 rounded-lg border cursor-pointer font-mono transition-all text-center ${
                    priorityTag === p.tag ? p.color : 'border-slate-800 bg-slate-950/40 text-slate-500 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="font-semibold text-xs">{p.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{p.desc}</div>
                </div>
              ))}
            </div>

            <input
              type="range"
              min="1"
              max="10"
              value={priority}
              onChange={(e) => handleSliderChange(parseInt(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
          </div>

          {/* Hard Resource Demands */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">CPU CORES</label>
              <input
                type="number"
                min="1"
                max="16"
                value={cpuReq}
                onChange={(e) => setCpuReq(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">RAM (GB)</label>
              <input
                type="number"
                min="1"
                max="64"
                value={ramReq}
                onChange={(e) => setRamReq(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">INPUT (MB)</label>
              <input
                type="number"
                min="1"
                max="2000"
                value={inputSizeMb}
                onChange={(e) => setInputSizeMb(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">DEADLINE (SEC)</label>
              <input
                type="number"
                min="5"
                max="300"
                value={deadlineSeconds}
                onChange={(e) => setDeadlineSeconds(parseInt(e.target.value) || 30)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Footer Submit Button */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsSubmitModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-mono text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg text-xs font-mono font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 ${submitting ? 'animate-spin' : ''}`} />
              {submitting ? 'Enqueuing...' : 'Submit & Enqueue Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
