import React, { useEffect, useState } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import {
  Task,
  TaskProfile,
  TaskStatusHistory,
  SchedulerDecision,
  ExecutionRecord
} from '../../types';
import {
  X,
  Clock,
  Cpu,
  Server,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Zap,
  DollarSign,
  Layers,
  ArrowRight
} from 'lucide-react';

interface TaskDetailsModalProps {
  taskId: string;
  onClose: () => void;
}

export const TaskDetailsModal: React.FC<TaskDetailsModalProps> = ({ taskId, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    task: Task;
    profile?: TaskProfile;
    history: TaskStatusHistory[];
    decision?: SchedulerDecision;
    executionRecord?: ExecutionRecord;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;
    ApiClient.getTaskDetails(taskId)
      .then(res => {
        if (isMounted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch(err => {
        console.error('Failed to load task details:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [taskId]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-400">
          Loading task lifecycle details for {taskId}...
        </div>
      </div>
    );
  }

  if (!data || !data.task) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-400 space-y-4">
          <div>Task {taskId} not found.</div>
          <button onClick={onClose} className="px-3 py-1 bg-slate-800 text-white rounded">Close</button>
        </div>
      </div>
    );
  }

  const { task, profile, history, decision, executionRecord } = data;

  const steps = [
    'SUBMITTED',
    'QUEUED',
    'PROFILING',
    'PREDICTING',
    'SCHEDULING',
    'ASSIGNED',
    'RUNNING',
    'COMPLETED',
  ];

  const currentStepIdx = steps.indexOf(task.status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden font-mono">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-indigo-500 animate-pulse" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">{task.id}</h3>
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {task.taskType}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold">
                  Status: {task.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                External ID: {task.externalTaskId || 'N/A'} | App: {task.applicationId}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 overflow-y-auto text-xs">
          {/* 1. Complete Lifecycle Timeline Progress */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Task State Machine Progression
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 text-center text-[10px]">
              {steps.map((st, idx) => {
                const isPassed = currentStepIdx >= idx || task.status === 'COMPLETED';
                const isCurrent = task.status === st;
                return (
                  <div
                    key={st}
                    className={`p-2 rounded-lg border transition-all ${
                      isCurrent
                        ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200 font-bold shadow-sm shadow-indigo-500/20'
                        : isPassed
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 font-medium'
                        : 'bg-slate-950/40 border-slate-800 text-slate-600'
                    }`}
                  >
                    <div>{st}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Computational Workload Profile & Physical Specs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-slate-300">
                <Cpu className="w-4 h-4 text-indigo-400" />
                <span>Computational Workload Profile</span>
              </div>
              <div className="space-y-1.5 text-slate-300 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Cloudlet Length:</span>
                  <span className="text-white font-bold">{profile?.derivedCloudletLength ?? Math.round(task.estimatedOperations / 1000000)} MI</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Complexity Class:</span>
                  <span className="text-indigo-400 font-bold">{profile?.complexityClass ?? 'O(N)'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Data Intensity:</span>
                  <span className="text-white">{profile?.dataIntensity ?? 0.62}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Compute Intensity:</span>
                  <span className="text-white">{profile?.computeIntensity ?? 0.75}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Est. Operations:</span>
                  <span className="text-white">{task.estimatedOperations.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-slate-300">
                <Server className="w-4 h-4 text-purple-400" />
                <span>Resource Requirements</span>
              </div>
              <div className="space-y-1.5 text-slate-300 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">CPU Requirement:</span>
                  <span className="text-white font-bold">{task.cpuRequirement} Cores</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">RAM Requirement:</span>
                  <span className="text-white font-bold">{task.ramRequirement} GB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Storage / Bandwidth:</span>
                  <span className="text-white">{task.storageRequirement} GB / {task.bandwidthRequirement} Mbps</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Input Data Size:</span>
                  <span className="text-white">{task.inputSizeMb} MB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Assigned VM:</span>
                  <span className="text-emerald-400 font-bold">{task.assignedVmId || 'Pending Assignment'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Multi-Objective Decision Record */}
          {decision && (
            <div className="p-4 rounded-xl bg-slate-950/70 border border-indigo-500/20 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-indigo-300">
                  <Activity className="w-4 h-4 text-indigo-400" />
                  <span>Scheduling Decision Matrix (ID: {decision.id})</span>
                </div>
                <span className="text-[10px] text-slate-400">Time: {decision.decisionTimeMs} ms</span>
              </div>

              {/* Dynamic Weights used */}
              <div className="grid grid-cols-6 gap-2 text-center text-[10px]">
                <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Time</div>
                  <div className="text-indigo-300 font-bold">{decision.dynamicWeights.time}</div>
                </div>
                <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Util.</div>
                  <div className="text-indigo-300 font-bold">{decision.dynamicWeights.utilization}</div>
                </div>
                <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Load Bal.</div>
                  <div className="text-indigo-300 font-bold">{decision.dynamicWeights.loadBalance}</div>
                </div>
                <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Energy</div>
                  <div className="text-indigo-300 font-bold">{decision.dynamicWeights.energy}</div>
                </div>
                <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Cost</div>
                  <div className="text-indigo-300 font-bold">{decision.dynamicWeights.cost}</div>
                </div>
                <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Deadline</div>
                  <div className="text-indigo-300 font-bold">{decision.dynamicWeights.deadline}</div>
                </div>
              </div>

              {/* Candidate Scoring */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-900 text-slate-400">
                    <tr>
                      <th className="py-1.5 px-2">Candidate VM</th>
                      <th className="py-1.5 px-2">Pred Time</th>
                      <th className="py-1.5 px-2">Energy</th>
                      <th className="py-1.5 px-2">Cost</th>
                      <th className="py-1.5 px-2 font-bold text-indigo-300">Composite Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {decision.candidateEvaluations.map((ev) => (
                      <tr
                        key={ev.vmId}
                        className={ev.vmId === decision.selectedVmId ? 'bg-emerald-500/10 text-emerald-200 font-bold' : 'text-slate-400'}
                      >
                        <td className="py-1.5 px-2">{ev.vmName} ({ev.vmId})</td>
                        <td className="py-1.5 px-2">{ev.predictedExecutionTime}s</td>
                        <td className="py-1.5 px-2">{ev.energyJoules} J</td>
                        <td className="py-1.5 px-2">${ev.costUsd}</td>
                        <td className="py-1.5 px-2 font-mono text-indigo-300">{ev.compositeScore.toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-2.5 rounded bg-slate-900/60 text-[11px] text-slate-300 border border-slate-800">
                <span className="font-bold text-indigo-400">Reason: </span>
                {decision.selectionReason}
              </div>
            </div>
          )}

          {/* 4. Execution Record (CloudSim Plus Simulation Output) */}
          {executionRecord && (
            <div className="p-4 rounded-xl bg-slate-950/70 border border-emerald-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>CloudSim Plus Simulation Execution Record</span>
                </div>
                <span className="text-[10px] text-emerald-400 font-bold">
                  {executionRecord.deadlineMet ? 'DEADLINE SATISFIED' : 'DEADLINE VIOLATED'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-[11px]">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Execution Time</div>
                  <div className="text-white font-bold text-sm">{executionRecord.executionTime}s</div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Queue Wait</div>
                  <div className="text-white font-bold text-sm">{executionRecord.waitingTime}s</div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Energy Consumed</div>
                  <div className="text-emerald-400 font-bold text-sm">{executionRecord.energyConsumedJoules} J</div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-slate-500">Monetary Cost</div>
                  <div className="text-sky-400 font-bold text-sm">${executionRecord.costUsd}</div>
                </div>
              </div>
            </div>
          )}

          {/* 5. Complete Status Transition Audit Trail */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Transition History Audit Trail
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="p-2 rounded bg-slate-950/50 border border-slate-800 text-[11px] flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">{new Date(h.timestamp).toLocaleTimeString()}</span>
                    <span className="text-slate-400">{h.previousStatus || 'INIT'}</span>
                    <ArrowRight className="w-3 h-3 text-slate-600" />
                    <span className="font-bold text-indigo-300">{h.newStatus}</span>
                  </div>
                  <span className="text-slate-400 italic text-[10px]">{h.reason || 'State transition'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {task.assignedVmId && (
              <button
                onClick={() => {
                  useScheduler().setSelectedVmId(task.assignedVmId!);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-sky-500/10 text-sky-300 border border-sky-500/30 hover:bg-sky-500/20 text-xs font-mono transition-colors flex items-center gap-1.5"
              >
                <Server className="w-3.5 h-3.5" />
                Inspect {task.assignedVmId}
              </button>
            )}
            {decision && (
              <button
                onClick={() => {
                  useScheduler().setActiveTab('scheduling_decisions');
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/20 text-xs font-mono transition-colors flex items-center gap-1.5"
              >
                <Activity className="w-3.5 h-3.5" />
                View Decision Matrix
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(task.status === 'QUEUED' || task.status === 'WAITING_FOR_RESOURCE') && (
              <button
                onClick={async () => {
                  await ApiClient.cancelTask(task.id);
                  await useScheduler().refreshAll();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 text-xs font-mono font-medium transition-colors"
              >
                Cancel Task
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold font-mono"
            >
              Close Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
