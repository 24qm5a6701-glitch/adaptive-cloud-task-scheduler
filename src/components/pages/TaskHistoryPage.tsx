import React, { useState, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Clock,
  Search,
  Filter,
  Layers,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  Server,
  Zap,
  DollarSign,
  ArrowUpDown
} from 'lucide-react';

export const TaskHistoryPage: React.FC = () => {
  const { tasks, setSelectedTaskId } = useScheduler();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Filter completed, failed, or cancelled historical tasks
  const historicalTasks = useMemo(() => {
    return tasks.filter(t => t.status === 'COMPLETED' || t.status === 'FAILED' || t.status === 'CANCELLED');
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return historicalTasks.filter(t => {
      const matchSearch =
        t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.externalTaskId && t.externalTaskId.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (t.assignedVmId && t.assignedVmId.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
      const matchType = typeFilter === 'ALL' || t.taskType === typeFilter;

      return matchSearch && matchStatus && matchType;
    });
  }, [historicalTasks, searchTerm, statusFilter, typeFilter]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> COMPLETED
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" /> FAILED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-slate-700/40 text-slate-400 border border-slate-600/40">
            <AlertCircle className="w-3 h-3" /> {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight font-mono flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-indigo-400" />
            Task Execution History
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Audit archive of completed, terminated, and failed computational workloads
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            Total Finished: <span className="font-bold text-white">{historicalTasks.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            Success Rate:{' '}
            <span className="font-bold">
              {historicalTasks.length > 0
                ? ((historicalTasks.filter(t => t.status === 'COMPLETED').length / historicalTasks.length) * 100).toFixed(1)
                : 100}%
            </span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
        <div className="flex items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search historical task ID, external job ID, or VM..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500 placeholder:text-slate-600"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Outcomes</option>
            <option value="COMPLETED">Completed Only</option>
            <option value="FAILED">Failed Only</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          {/* Workload Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Workload Types</option>
            <option value="IMAGE_PROCESSING">Image Processing</option>
            <option value="VIDEO_PROCESSING">Video Processing</option>
            <option value="DATA_ANALYTICS">Data Analytics</option>
            <option value="DOCUMENT_ANALYSIS">Document NLP</option>
            <option value="ML_INFERENCE">Deep Learning</option>
            <option value="SYNTHETIC_BENCHMARK">Benchmark MI</option>
          </select>
        </div>
      </div>

      {/* Historical Tasks Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Task ID / External</th>
                <th className="px-4 py-3">Workload Type</th>
                <th className="px-4 py-3">Assigned VM</th>
                <th className="px-4 py-3">Exec Time</th>
                <th className="px-4 py-3">Wait Time</th>
                <th className="px-4 py-3">Demand</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Completed At</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-500 font-mono">
                    No historical tasks matching current filters found.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-200">
                      <div>{task.id}</div>
                      {task.externalTaskId && (
                        <div className="text-[10px] text-slate-500">{task.externalTaskId}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      <span className="capitalize">{task.taskType.toLowerCase().replace(/_/g, ' ')}</span>
                    </td>
                    <td className="px-4 py-3">
                      {task.assignedVmId ? (
                        <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                          <Server className="w-3 h-3 text-sky-400" />
                          {task.assignedVmId}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      {task.actualExecutionTime ? `${task.actualExecutionTime.toFixed(2)}s` : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {task.waitingTime ? `${task.waitingTime.toFixed(1)}s` : '0.0s'}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-[11px]">
                      {task.cpuRequirement}c • {task.ramRequirement}GB • {task.inputSizeMb}MB
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(task.status)}</td>
                    <td className="px-4 py-3 text-slate-500 text-[11px]">
                      {task.completionTime ? new Date(task.completionTime).toLocaleTimeString() : new Date(task.updatedAt).toLocaleTimeString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedTaskId(task.id)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 text-xs transition-colors inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
