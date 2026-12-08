import React, { useState, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import { resolvePriorityTag, PriorityTag } from '../../types';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  ListOrdered,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Activity,
  AlertCircle,
  XCircle,
  ArrowRight,
  Eye,
  Flame,
  Minus,
  ArrowDown,
  Tag,
  Server
} from 'lucide-react';

export const TaskQueuePage: React.FC = () => {
  const { tasks, vms, setSelectedTaskId, refreshAll } = useScheduler();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [vmFilter, setVmFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const highCount = tasks.filter(t => resolvePriorityTag(t.priority, t.priorityTag) === 'HIGH').length;
  const medCount = tasks.filter(t => resolvePriorityTag(t.priority, t.priorityTag) === 'MEDIUM').length;
  const lowCount = tasks.filter(t => resolvePriorityTag(t.priority, t.priorityTag) === 'LOW').length;

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      if (statusFilter !== 'ALL' && task.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && task.taskType !== typeFilter) return false;
      if (vmFilter !== 'ALL' && task.assignedVmId !== vmFilter) return false;
      if (priorityFilter !== 'ALL') {
        const tag = resolvePriorityTag(task.priority, task.priorityTag);
        if (tag !== priorityFilter) return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchId = task.id.toLowerCase().includes(q);
        const matchExt = (task.externalTaskId || '').toLowerCase().includes(q);
        const matchApp = task.applicationId.toLowerCase().includes(q);
        const matchVm = (task.assignedVmId || '').toLowerCase().includes(q);
        return matchId || matchExt || matchApp || matchVm;
      }
      return true;
    });
  }, [tasks, statusFilter, typeFilter, vmFilter, priorityFilter, searchQuery]);

  const handleCancel = async (taskId: string) => {
    try {
      await ApiClient.cancelTask(taskId);
      await refreshAll();
    } catch (err) {
      console.error('Cancel failed', err);
    }
  };

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-mono text-white flex items-center gap-2">
            <ListOrdered className="w-5 h-5 text-indigo-400" />
            <span>Task Queue & Lifecycle Management</span>
          </h2>
          <p className="text-xs text-slate-400">
            Persistent task registry ordered by Priority + Deadline + Aging policy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
          <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setPriorityFilter(priorityFilter === 'HIGH' ? 'ALL' : 'HIGH')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                priorityFilter === 'HIGH'
                  ? 'bg-rose-500/25 text-rose-300 border-rose-500/50 shadow-sm'
                  : 'bg-transparent text-slate-400 border-transparent hover:text-white'
              }`}
              title="Filter High Priority"
            >
              <Flame className="w-3 h-3 text-rose-400" />
              <span>HIGH: {highCount}</span>
            </button>

            <button
              onClick={() => setPriorityFilter(priorityFilter === 'MEDIUM' ? 'ALL' : 'MEDIUM')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                priorityFilter === 'MEDIUM'
                  ? 'bg-amber-500/25 text-amber-300 border-amber-500/50 shadow-sm'
                  : 'bg-transparent text-slate-400 border-transparent hover:text-white'
              }`}
              title="Filter Medium Priority"
            >
              <Minus className="w-3 h-3 text-amber-400" />
              <span>MED: {medCount}</span>
            </button>

            <button
              onClick={() => setPriorityFilter(priorityFilter === 'LOW' ? 'ALL' : 'LOW')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                priorityFilter === 'LOW'
                  ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/50 shadow-sm'
                  : 'bg-transparent text-slate-400 border-transparent hover:text-white'
              }`}
              title="Filter Low Priority"
            >
              <ArrowDown className="w-3 h-3 text-emerald-400" />
              <span>LOW: {lowCount}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Filtered:</span>
            <span className="font-bold text-white bg-slate-800 px-2 py-1 rounded">
              {filteredTasks.length} / {tasks.length}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center gap-3 text-xs font-mono">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search by Task ID, External ID, or Application..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">Priority:</span>
          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High (8 - 10)</option>
            <option value="MEDIUM">Medium (4 - 7)</option>
            <option value="LOW">Low (1 - 3)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">Status:</span>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="QUEUED">QUEUED</option>
            <option value="PROFILING">PROFILING</option>
            <option value="PREDICTING">PREDICTING</option>
            <option value="SCHEDULING">SCHEDULING</option>
            <option value="RUNNING">RUNNING</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="WAITING_FOR_RESOURCE">WAITING_FOR_RESOURCE</option>
            <option value="FAILED">FAILED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">Workload:</span>
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Workload Types</option>
            <option value="IMAGE_PROCESSING">Image Processing</option>
            <option value="VIDEO_PROCESSING">Video Transcoding</option>
            <option value="DATA_ANALYTICS">Data Analytics</option>
            <option value="DOCUMENT_ANALYSIS">Document OCR</option>
            <option value="ML_INFERENCE">ML Inference</option>
            <option value="SYNTHETIC_BENCHMARK">Synthetic Benchmark</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">VM:</span>
          <select
            value={vmFilter}
            onChange={e => setVmFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Assigned VMs</option>
            {vms.map(v => (
              <option key={v.id} value={v.id}>{v.name} ({v.id})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-3">Task ID</th>
                <th className="py-3 px-3">External ID</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Waiting Time</th>
                <th className="py-3 px-3">Assigned VM</th>
                <th className="py-3 px-3">Duration</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No tasks match the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTasks.map(task => {
                  let statusBadge = 'bg-slate-800 text-slate-400 border-slate-700';
                  if (task.status === 'COMPLETED') statusBadge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
                  else if (task.status === 'RUNNING' || task.status === 'ASSIGNED') statusBadge = 'bg-sky-500/20 text-sky-300 border-sky-500/30';
                  else if (task.status === 'QUEUED') statusBadge = 'bg-amber-500/20 text-amber-300 border-amber-500/30';
                  else if (task.status === 'PROFILING') statusBadge = 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30 animate-pulse';
                  else if (task.status === 'PREDICTING') statusBadge = 'bg-sky-500/20 text-sky-300 border-sky-500/30 animate-pulse';
                  else if (task.status === 'SCHEDULING') statusBadge = 'bg-purple-500/20 text-purple-300 border-purple-500/30 animate-pulse';
                  else if (task.status === 'FAILED') statusBadge = 'bg-rose-500/20 text-rose-300 border-rose-500/30';

                  return (
                    <tr key={task.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-2.5 px-3">
                        <button
                          onClick={() => setSelectedTaskId(task.id)}
                          className="font-bold text-sky-400 hover:underline"
                        >
                          {task.id}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">{task.externalTaskId || '-'}</td>
                      <td className="py-2.5 px-3 text-slate-300">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800">
                          {task.taskType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        {(() => {
                          const pTag = resolvePriorityTag(task.priority, task.priorityTag);
                          if (pTag === 'HIGH') {
                            return (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                                <Flame className="w-3 h-3 text-rose-400" />
                                <span>HIGH</span>
                                <span className="text-[9px] text-rose-400/80 font-normal">({task.priority})</span>
                              </span>
                            );
                          }
                          if (pTag === 'MEDIUM') {
                            return (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                <Minus className="w-3 h-3 text-amber-400" />
                                <span>MED</span>
                                <span className="text-[9px] text-amber-400/80 font-normal">({task.priority})</span>
                              </span>
                            );
                          }
                          return (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              <ArrowDown className="w-3 h-3 text-emerald-400" />
                              <span>LOW</span>
                              <span className="text-[9px] text-emerald-400/80 font-normal">({task.priority})</span>
                            </span>
                          );
                        })()}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${statusBadge}`}>
                          {task.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">
                        {task.waitingTime ? `${task.waitingTime}s` : '0s'}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-emerald-400">
                        {task.assignedVmId || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {task.actualExecutionTime ? `${task.actualExecutionTime}s` : task.predictedExecutionTime ? `~${task.predictedExecutionTime}s` : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1.5">
                        <button
                          onClick={() => setSelectedTaskId(task.id)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3 text-sky-400" />
                          <span>Inspect</span>
                        </button>
                        {(task.status === 'QUEUED' || task.status === 'WAITING_FOR_RESOURCE') && (
                          <button
                            onClick={() => handleCancel(task.id)}
                            className="px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px]"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
