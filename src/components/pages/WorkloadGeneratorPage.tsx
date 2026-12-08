import React, { useState } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import {
  Zap,
  Play,
  Layers,
  Image,
  Video,
  BarChart2,
  FileText,
  Cpu,
  Sparkles,
  CheckCircle2,
  Flame,
  ArrowRight
} from 'lucide-react';

export const WorkloadGeneratorPage: React.FC = () => {
  const { refreshAll, setActiveTab } = useScheduler();
  const [submitting, setSubmitting] = useState(false);
  const [logMessages, setLogMessages] = useState<string[]>([]);
  const [burstCount, setBurstCount] = useState(5);

  const addLog = (msg: string) => {
    setLogMessages(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 15)]);
  };

  const handleSingleSubmission = async (type: string) => {
    setSubmitting(true);
    addLog(`Initiating single task dispatch: ${type}...`);
    try {
      let cpu = 4, ram = 8, input = 250, ops = 150000000;
      if (type === 'VIDEO_PROCESSING') { cpu = 8; ram = 16; input = 600; ops = 450000000; }
      else if (type === 'DATA_ANALYTICS') { cpu = 4; ram = 32; input = 400; ops = 280000000; }
      else if (type === 'DOCUMENT_ANALYSIS') { cpu = 2; ram = 4; input = 50; ops = 70000000; }

      const res = await ApiClient.submitTask({
        externalTaskId: `GEN-${type.slice(0, 3)}-${Date.now().toString().slice(-4)}`,
        taskType: type,
        priority: Math.floor(Math.random() * 5) + 5,
        deadline: new Date(Date.now() + 60000).toISOString(),
        cpuRequirement: cpu,
        ramRequirement: ram,
        inputSizeMb: input,
        estimatedOperations: ops,
      });

      addLog(`✓ Task ${res.taskId} accepted! Status: ${res.status}`);
      await refreshAll();
    } catch (err: any) {
      addLog(`✗ Error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatchSubmission = async (count: number) => {
    setSubmitting(true);
    addLog(`Submitting batch of ${count} tasks to REST API...`);
    try {
      const types = ['IMAGE_PROCESSING', 'VIDEO_PROCESSING', 'DATA_ANALYTICS', 'DOCUMENT_ANALYSIS', 'ML_INFERENCE'];
      const batchTasks = [];

      for (let i = 0; i < count; i++) {
        const t = types[i % types.length];
        batchTasks.push({
          externalTaskId: `BATCH-${Date.now().toString().slice(-4)}-${i + 1}`,
          taskType: t,
          priority: Math.floor(Math.random() * 8) + 2,
          deadline: new Date(Date.now() + (45 + Math.random() * 60) * 1000).toISOString(),
          cpuRequirement: t === 'VIDEO_PROCESSING' ? 8 : 4,
          ramRequirement: t === 'DATA_ANALYTICS' ? 32 : 8,
          inputSizeMb: 100 + Math.floor(Math.random() * 400),
          estimatedOperations: 100000000 + Math.floor(Math.random() * 300000000),
        });
      }

      const res = await ApiClient.submitBatchTasks(batchTasks);
      addLog(`✓ Batch completed: ${res.message}`);
      await refreshAll();
    } catch (err: any) {
      addLog(`✗ Batch error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBurstSubmission = async () => {
    setSubmitting(true);
    addLog(`🔥 Generating flash-crowd BURST of ${burstCount} simultaneous arrivals...`);
    try {
      const promises = [];
      for (let i = 0; i < burstCount; i++) {
        promises.push(
          ApiClient.submitTask({
            externalTaskId: `BURST-${Date.now().toString().slice(-4)}-${i + 1}`,
            taskType: i % 2 === 0 ? 'IMAGE_PROCESSING' : 'VIDEO_PROCESSING',
            priority: 9,
            deadline: new Date(Date.now() + 35000).toISOString(),
            cpuRequirement: 4,
            ramRequirement: 8,
            inputSizeMb: 280,
            estimatedOperations: 180000000,
          })
        );
      }
      const results = await Promise.all(promises);
      addLog(`✓ All ${results.length} burst tasks accepted into queue!`);
      await refreshAll();
    } catch (err: any) {
      addLog(`✗ Burst error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-mono text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <span>Autonomous Workload Influx Engine (Traffic & Influx Orchestrator)</span>
          </h2>
          <p className="text-xs text-slate-400">
            Orchestrates production client traffic patterns, heterogeneous computing tasks, and multi-tenant batch workloads via REST API.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('live_scheduler')}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono"
        >
          <span>Watch Live Scheduler</span>
          <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
        </button>
      </div>

      {/* Action Panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Panel 1: Single Task Dispatchers */}
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4 font-mono">
          <div className="flex items-center gap-2 text-white font-bold text-xs uppercase border-b border-slate-800 pb-2">
            <Play className="w-4 h-4 text-sky-400" />
            <span>Single Workload Dispatch</span>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => handleSingleSubmission('IMAGE_PROCESSING')}
              disabled={submitting}
              className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-indigo-500/50 text-slate-300 text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <Image className="w-4 h-4 text-indigo-400" />
                <span>Image Processing</span>
              </div>
              <span className="text-[10px] text-slate-500">4c / 8GB / 250MB</span>
            </button>

            <button
              onClick={() => handleSingleSubmission('VIDEO_PROCESSING')}
              disabled={submitting}
              className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-sky-500/50 text-slate-300 text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-sky-400" />
                <span>Video Transcode</span>
              </div>
              <span className="text-[10px] text-slate-500">8c / 16GB / 600MB</span>
            </button>

            <button
              onClick={() => handleSingleSubmission('DATA_ANALYTICS')}
              disabled={submitting}
              className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-purple-500/50 text-slate-300 text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-purple-400" />
                <span>Data Analytics</span>
              </div>
              <span className="text-[10px] text-slate-500">4c / 32GB / 400MB</span>
            </button>

            <button
              onClick={() => handleSingleSubmission('DOCUMENT_ANALYSIS')}
              disabled={submitting}
              className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-emerald-500/50 text-slate-300 text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Document OCR</span>
              </div>
              <span className="text-[10px] text-slate-500">2c / 4GB / 50MB</span>
            </button>
          </div>
        </div>

        {/* Panel 2: Batch Task Dispatch */}
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4 font-mono">
          <div className="flex items-center gap-2 text-white font-bold text-xs uppercase border-b border-slate-800 pb-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>Synthetic Batch Dispatch</span>
          </div>

          <p className="text-[11px] text-slate-400">
            Submit multiple heterogeneous tasks concurrently to test persistent queue throughput.
          </p>

          <div className="space-y-2 pt-2">
            <button
              onClick={() => handleBatchSubmission(5)}
              disabled={submitting}
              className="w-full py-2.5 px-3 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition-colors"
            >
              Submit Batch of 5 Tasks
            </button>

            <button
              onClick={() => handleBatchSubmission(10)}
              disabled={submitting}
              className="w-full py-2.5 px-3 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition-colors"
            >
              Submit Batch of 10 Tasks
            </button>

            <button
              onClick={() => handleBatchSubmission(20)}
              disabled={submitting}
              className="w-full py-2.5 px-3 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-500/40 text-xs font-semibold transition-colors"
            >
              Submit Batch of 20 Tasks
            </button>
          </div>
        </div>

        {/* Panel 3: Flash-Crowd Burst Arrival */}
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4 font-mono">
          <div className="flex items-center gap-2 text-white font-bold text-xs uppercase border-b border-slate-800 pb-2">
            <Flame className="w-4 h-4 text-rose-400" />
            <span>Burst / Stress Generator</span>
          </div>

          <p className="text-[11px] text-slate-400">
            Simulate unpredictable cloudlet bursts to test dynamic weight adaptation under queue pressure.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Burst Size:</span>
              <span className="font-bold text-rose-400">{burstCount} Tasks</span>
            </div>
            <input
              type="range"
              min={3}
              max={15}
              value={burstCount}
              onChange={e => setBurstCount(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />

            <button
              onClick={handleBurstSubmission}
              disabled={submitting}
              className="w-full py-2.5 px-3 rounded-lg bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white text-xs font-bold shadow-md shadow-rose-600/30 transition-all"
            >
              Fire Flash Crowd Burst
            </button>
          </div>
        </div>
      </div>

      {/* Live Client Event Console */}
      <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3 font-mono">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-300 uppercase">External Client Ingestion Log</span>
          <span className="text-[11px] text-slate-500">Live HTTP Transmission Feedback</span>
        </div>

        <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-[11px] space-y-1 max-h-48 overflow-y-auto">
          {logMessages.length === 0 ? (
            <div className="text-slate-600">No client calls dispatched yet. Click any button above to generate traffic.</div>
          ) : (
            logMessages.map((msg, i) => (
              <div key={i} className="text-slate-300">{msg}</div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
