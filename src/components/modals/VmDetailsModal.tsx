import React, { useState } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import {
  Server,
  X,
  Cpu,
  Database,
  HardDrive,
  Activity,
  Zap,
  DollarSign,
  Layers,
  Clock,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  Flame,
  Radio,
  ExternalLink,
  RotateCw
} from 'lucide-react';

interface VmDetailsModalProps {
  vmId: string;
  onClose: () => void;
}

export const VmDetailsModal: React.FC<VmDetailsModalProps> = ({ vmId, onClose }) => {
  const { vms, tasks, refreshAll, setSelectedTaskId } = useScheduler();
  const [updating, setUpdating] = useState(false);

  const vm = vms.find(v => v.id === vmId);

  if (!vm) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center max-w-sm">
          <div className="text-rose-400 font-semibold mb-2">VM Not Found</div>
          <p className="text-slate-400 text-xs mb-4">The instance {vmId} could not be retrieved from cluster registry.</p>
          <button onClick={onClose} className="px-4 py-1.5 bg-slate-800 text-slate-200 rounded-lg text-xs font-mono">
            Close
          </button>
        </div>
      </div>
    );
  }

  // Find currently running tasks and assigned queue on this VM
  const runningTask = tasks.find(t => t.assignedVmId === vm.id && t.status === 'RUNNING');
  const queuedTasks = tasks.filter(t => t.assignedVmId === vm.id && (t.status === 'QUEUED' || t.status === 'ASSIGNED' || t.status === 'WAITING_FOR_RESOURCE'));
  const completedCount = tasks.filter(t => t.assignedVmId === vm.id && t.status === 'COMPLETED').length;

  const handleStatusChange = async (newStatus: 'AVAILABLE' | 'MAINTENANCE' | 'OFFLINE') => {
    setUpdating(true);
    try {
      await ApiClient.updateVm(vm.id, {
        status: newStatus,
        available: newStatus === 'AVAILABLE',
      });
      await refreshAll();
    } catch (err) {
      console.error('Failed to update VM status:', err);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">AVAILABLE</span>;
      case 'BUSY':
        return <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30">BUSY</span>;
      case 'RESERVED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">RESERVED</span>;
      case 'OVERLOADED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">OVERLOADED</span>;
      case 'MAINTENANCE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">MAINTENANCE</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-slate-700/50 text-slate-300 border border-slate-600">OFFLINE</span>;
    }
  };

  const hourlyCost = (vm.costPerSecond * 3600).toFixed(3);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl shadow-slate-950/90 overflow-hidden flex flex-col max-h-[90vh] antialiased">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white font-mono">{vm.name}</h2>
                <span className="text-xs text-slate-400 font-mono">({vm.id})</span>
                {getStatusBadge(vm.status)}
              </div>
              <div className="text-xs text-slate-400 font-mono mt-0.5">
                Host: <span className="text-slate-300 font-medium">{vm.hostId}</span> • Zone: <span className="text-indigo-400">{vm.dataCenterId}</span> • Class: <span className="text-slate-300">{vm.vmType.replace(/_/g, ' ')}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Realtime Resource Utilization Bars */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3 text-xs font-mono text-slate-400">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200 uppercase">
                <Activity className="w-4 h-4 text-indigo-400" />
                Live Utilization & Load Telemetry
              </div>
              <span className="text-[10px] text-emerald-400">● 2000ms scan cycle</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* CPU utilization bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5 text-sky-400" /> CPU Allocation:
                  </span>
                  <span className={`font-semibold ${vm.cpuUtilization > 85 ? 'text-rose-400 font-bold' : 'text-slate-200'}`}>
                    {vm.cpuUtilization.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      vm.cpuUtilization > 85 ? 'bg-rose-500' : vm.cpuUtilization > 60 ? 'bg-amber-500' : 'bg-sky-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(4, vm.cpuUtilization))}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {((vm.cpuUtilization / 100) * vm.cpuCores).toFixed(1)} / {vm.cpuCores} cores active
                </div>
              </div>

              {/* RAM utilization bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Database className="w-3.5 h-3.5 text-purple-400" /> RAM Commitment:
                  </span>
                  <span className={`font-semibold ${vm.ramUtilization > 85 ? 'text-rose-400' : 'text-slate-200'}`}>
                    {vm.ramUtilization.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      vm.ramUtilization > 85 ? 'bg-rose-500' : vm.ramUtilization > 60 ? 'bg-amber-500' : 'bg-purple-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(4, vm.ramUtilization))}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {((vm.ramUtilization / 100) * vm.ramGb).toFixed(1)} / {vm.ramGb} GB allocated
                </div>
              </div>
            </div>

            {/* Queue & Power Mini Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-800/80 text-center">
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-mono">Active Tasks</div>
                <div className="text-base font-bold text-white font-mono">{vm.activeTaskCount}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-mono">Queue Depth</div>
                <div className="text-base font-bold text-amber-300 font-mono">{vm.queueLength}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-mono">Power Dissipation</div>
                <div className="text-base font-bold text-emerald-400 font-mono">{vm.energyRateWatts}W</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-mono">Completed Jobs</div>
                <div className="text-base font-bold text-indigo-300 font-mono">{completedCount}</div>
              </div>
            </div>
          </div>

          {/* Hardware & CloudSim Specifications Grid */}
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono mb-3 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              Instance Hardware & Hypervisor Profile
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg">
                <div className="text-slate-500 text-[10px]">CPU CORES</div>
                <div className="text-slate-100 font-bold mt-0.5">{vm.cpuCores} vCPU Cores</div>
              </div>
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg">
                <div className="text-slate-500 text-[10px]">RAM CAPACITY</div>
                <div className="text-slate-100 font-bold mt-0.5">{vm.ramGb} GB DDR4</div>
              </div>
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg">
                <div className="text-slate-500 text-[10px]">LOCAL STORAGE</div>
                <div className="text-slate-100 font-bold mt-0.5">{vm.storageGb} GB NVMe</div>
              </div>
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg">
                <div className="text-slate-500 text-[10px]">NETWORK BANDWIDTH</div>
                <div className="text-slate-100 font-bold mt-0.5">{vm.bandwidthMbps} Mbps</div>
              </div>
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg">
                <div className="text-slate-500 text-[10px]">COMPUTE MIPS</div>
                <div className="text-sky-300 font-bold mt-0.5">{vm.mips} MIPS / Core</div>
              </div>
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg">
                <div className="text-slate-500 text-[10px]">IDLE ENERGY</div>
                <div className="text-slate-100 font-bold mt-0.5">{vm.idleEnergyRateWatts} W (Base)</div>
              </div>
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg">
                <div className="text-slate-500 text-[10px]">MAX POWER</div>
                <div className="text-slate-100 font-bold mt-0.5">{vm.energyRateWatts} W (Peak)</div>
              </div>
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-lg">
                <div className="text-slate-500 text-[10px]">COST RATE</div>
                <div className="text-emerald-400 font-bold mt-0.5">${hourlyCost}/hr (${vm.costPerSecond}/s)</div>
              </div>
            </div>
          </div>

          {/* Currently Running Task & Queued Workloads */}
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono mb-3 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-purple-400" />
              Workload Allocation State
            </h3>

            {runningTask ? (
              <div className="p-3 bg-sky-950/20 border border-sky-800/40 rounded-xl mb-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-ping" />
                  <div>
                    <div className="text-xs font-semibold text-sky-200 font-mono">
                      Running: {runningTask.id} ({runningTask.taskType})
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      Started: {runningTask.startTime ? new Date(runningTask.startTime).toLocaleTimeString() : 'Recently'} • CPU: {runningTask.cpuRequirement}c • RAM: {runningTask.ramRequirement}GB
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedTaskId(runningTask.id);
                    onClose();
                  }}
                  className="px-2.5 py-1 text-xs font-mono rounded bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 flex items-center gap-1"
                >
                  Inspect <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl mb-3 text-xs text-slate-500 font-mono text-center">
                No active task executing on this instance core.
              </div>
            )}

            {queuedTasks.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-slate-400">Assigned In-Queue ({queuedTasks.length}):</div>
                {queuedTasks.slice(0, 3).map(qt => (
                  <div key={qt.id} className="p-2 bg-slate-950/30 border border-slate-800/60 rounded flex justify-between text-xs font-mono">
                    <span className="text-slate-300">{qt.id} ({qt.taskType})</span>
                    <span className="text-amber-400">Waiting ({qt.status})</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Operational State Actions */}
          <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500 font-mono">Operational Override:</div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleStatusChange('AVAILABLE')}
                disabled={updating || vm.status === 'AVAILABLE'}
                className="px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 disabled:opacity-40"
              >
                Set Available
              </button>
              <button
                onClick={() => handleStatusChange('MAINTENANCE')}
                disabled={updating || vm.status === 'MAINTENANCE'}
                className="px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-yellow-500/10 text-yellow-300 border border-yellow-500/30 hover:bg-yellow-500/20 disabled:opacity-40"
              >
                Set Maintenance
              </button>
              <button
                onClick={() => handleStatusChange('OFFLINE')}
                disabled={updating || vm.status === 'OFFLINE'}
                className="px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 disabled:opacity-40"
              >
                Set Offline
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
