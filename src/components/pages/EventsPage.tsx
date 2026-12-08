import React, { useState, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Bell,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Server,
  Layers,
  ArrowRight,
  Clock,
  RotateCw
} from 'lucide-react';

export const EventsPage: React.FC = () => {
  const { logs, tasks, setSelectedTaskId, setSelectedVmId, refreshAll } = useScheduler();

  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [componentFilter, setComponentFilter] = useState('ALL');

  // Map system logs & task transitions into a structured event stream
  const events = useMemo(() => {
    return logs.map(l => {
      let severity: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR' = 'INFO';
      if (l.level === 'ERROR') severity = 'ERROR';
      else if (l.level === 'WARN') severity = 'WARNING';
      else if (l.message.includes('completed') || l.message.includes('finished') || l.message.includes('success')) severity = 'SUCCESS';

      // Parse task or VM if in message
      const taskMatch = l.message.match(/TASK-[A-Z0-9]+/);
      const vmMatch = l.message.match(/VM-[0-9]+/);

      return {
        id: l.id,
        timestamp: l.createdAt,
        level: l.level,
        severity,
        component: l.category,
        message: l.message,
        taskId: taskMatch ? taskMatch[0] : undefined,
        vmId: vmMatch ? vmMatch[0] : undefined,
      };
    });
  }, [logs]);

  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      const matchSearch =
        e.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.taskId && e.taskId.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (e.vmId && e.vmId.toLowerCase().includes(searchTerm.toLowerCase())) ||
        e.component.toLowerCase().includes(searchTerm.toLowerCase());

      const matchSeverity = severityFilter === 'ALL' || e.severity === severityFilter;
      const matchComponent = componentFilter === 'ALL' || e.component === componentFilter;

      return matchSearch && matchSeverity && matchComponent;
    });
  }, [events, searchTerm, severityFilter, componentFilter]);

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> SUCCESS
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3 h-3" /> WARNING
          </span>
        );
      case 'ERROR':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <AlertCircle className="w-3 h-3" /> ERROR
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <Info className="w-3 h-3" /> INFO
          </span>
        );
    }
  };

  const components = Array.from(new Set(events.map(e => e.component)));

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight font-mono flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-indigo-400" />
            Cluster Events Timeline
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Real-time audit stream of scheduling events, task lifecycle steps, and resource state changes
          </p>
        </div>

        <button
          onClick={() => refreshAll()}
          className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5"
        >
          <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
          Refresh Events
        </button>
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
              placeholder="Search event message, Task ID, VM, or component..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500 placeholder:text-slate-600"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Severities</option>
            <option value="INFO">Info</option>
            <option value="SUCCESS">Success</option>
            <option value="WARNING">Warning</option>
            <option value="ERROR">Error</option>
          </select>

          <select
            value={componentFilter}
            onChange={(e) => setComponentFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Components</option>
            {components.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Component</th>
                <th className="px-4 py-3">Target Resource</th>
                <th className="px-4 py-3">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-500 font-mono">
                    No cluster events matching current filters found.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-4 py-3">{getSeverityBadge(evt.severity)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-mono">
                        {evt.component}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {evt.taskId && (
                          <button
                            onClick={() => setSelectedTaskId(evt.taskId!)}
                            className="text-indigo-400 hover:underline flex items-center gap-0.5"
                          >
                            <Layers className="w-3 h-3" /> {evt.taskId}
                          </button>
                        )}
                        {evt.vmId && (
                          <button
                            onClick={() => setSelectedVmId(evt.vmId!)}
                            className="text-sky-400 hover:underline flex items-center gap-0.5"
                          >
                            <Server className="w-3 h-3" /> {evt.vmId}
                          </button>
                        )}
                        {!evt.taskId && !evt.vmId && (
                          <span className="text-slate-600">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      {evt.message}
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
