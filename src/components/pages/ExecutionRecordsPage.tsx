import React, { useState, useMemo, useEffect } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  FileText,
  Search,
  Server,
  Zap,
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Filter,
  Download
} from 'lucide-react';

export const ExecutionRecordsPage: React.FC = () => {
  const { tasks, vms, setSelectedTaskId } = useScheduler();

  const [searchTerm, setSearchTerm] = useState('');
  const [vmFilter, setVmFilter] = useState('ALL');

  // Derive execution records from completed tasks
  const records = useMemo(() => {
    return tasks
      .filter(t => t.status === 'COMPLETED' && t.actualExecutionTime !== undefined)
      .map(t => {
        const vm = vms.find(v => v.id === t.assignedVmId);
        const duration = t.actualExecutionTime || 0.1;
        const waiting = t.waitingTime || 0;
        const watts = vm ? vm.energyRateWatts : 120;
        const energyJoules = Number((watts * duration).toFixed(1));
        const costUsd = Number(((vm ? vm.costPerSecond : 0.05) * duration).toFixed(4));
        const deadlineMet = t.deadline ? new Date(t.completionTime || t.updatedAt).getTime() <= new Date(t.deadline).getTime() : true;

        return {
          id: `exec_${t.id.replace('TASK-', '').toLowerCase()}`,
          taskId: t.id,
          externalTaskId: t.externalTaskId,
          vmId: t.assignedVmId || 'VM-01',
          executionTarget: 'CLOUDSIM_PLUS' as const,
          startTime: t.startTime || t.arrivalTime,
          finishTime: t.completionTime || t.updatedAt,
          executionTime: duration,
          waitingTime: waiting,
          energyJoules,
          costUsd,
          deadlineMet,
          peakCpu: Math.min(98, Math.round(50 + (t.cpuRequirement / (vm?.cpuCores || 4)) * 40)),
          peakRam: Math.min(95, Math.round(40 + (t.ramRequirement / (vm?.ramGb || 8)) * 40)),
        };
      });
  }, [tasks, vms]);

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const matchSearch =
        r.taskId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.externalTaskId && r.externalTaskId.toLowerCase().includes(searchTerm.toLowerCase())) ||
        r.vmId.toLowerCase().includes(searchTerm.toLowerCase());

      const matchVm = vmFilter === 'ALL' || r.vmId === vmFilter;

      return matchSearch && matchVm;
    });
  }, [records, searchTerm, vmFilter]);

  const totalJoules = records.reduce((acc, r) => acc + r.energyJoules, 0);
  const totalCost = records.reduce((acc, r) => acc + r.costUsd, 0);

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight font-mono flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-indigo-400" />
            Simulation Execution Records
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Discrete-event execution telemetry, energy integration, and cost accounting logs
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            Total Records: <span className="font-bold text-white">{records.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            Total Energy: <span className="font-bold">{(totalJoules / 1000).toFixed(2)} kJ</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
            Total Cost: <span className="font-bold">${totalCost.toFixed(3)}</span>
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
              placeholder="Search execution record by Task ID or VM..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500 placeholder:text-slate-600"
            />
          </div>

          <select
            value={vmFilter}
            onChange={(e) => setVmFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Virtual Machines</option>
            {vms.map(v => (
              <option key={v.id} value={v.id}>{v.name} ({v.id})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Exec ID</th>
                <th className="px-4 py-3">Task ID</th>
                <th className="px-4 py-3">Target VM</th>
                <th className="px-4 py-3">Duration (s)</th>
                <th className="px-4 py-3">Waiting (s)</th>
                <th className="px-4 py-3">Energy (J)</th>
                <th className="px-4 py-3">Cost (USD)</th>
                <th className="px-4 py-3">Peak Load</th>
                <th className="px-4 py-3">SLA Met</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-slate-500 font-mono">
                    No execution records matching query found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-indigo-400 font-semibold">{rec.id}</td>
                    <td className="px-4 py-3 text-slate-200">
                      <div>{rec.taskId}</div>
                      {rec.externalTaskId && (
                        <div className="text-[10px] text-slate-500">{rec.externalTaskId}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                        <Server className="w-3 h-3 text-sky-400" />
                        {rec.vmId}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-200">{rec.executionTime.toFixed(2)}s</td>
                    <td className="px-4 py-3 text-slate-400">{rec.waitingTime.toFixed(1)}s</td>
                    <td className="px-4 py-3 text-emerald-400 font-medium">{rec.energyJoules.toFixed(1)} J</td>
                    <td className="px-4 py-3 text-sky-400 font-medium">${rec.costUsd.toFixed(4)}</td>
                    <td className="px-4 py-3 text-slate-400 text-[11px]">
                      CPU: {rec.peakCpu}% • RAM: {rec.peakRam}%
                    </td>
                    <td className="px-4 py-3">
                      {rec.deadlineMet ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px]">
                          <CheckCircle2 className="w-3 h-3" /> Met
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400 text-[11px]">
                          <XCircle className="w-3 h-3" /> Missed
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedTaskId(rec.taskId)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 text-xs transition-colors inline-flex items-center gap-1"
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
